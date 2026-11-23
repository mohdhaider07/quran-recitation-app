import './global.css';
import React, { useRef, useState, useCallback } from 'react';
import {
  View,
  Platform,
  BackHandler,
  StyleSheet,
  AppState,
  type AppStateStatus,
} from 'react-native';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { WebView, type WebViewMessageEvent, type WebViewNavigation } from 'react-native-webview';
import type { WebViewErrorEvent } from 'react-native-webview/lib/WebViewTypes';
import { Audio } from 'expo-av';

import { LaunchScreen, SPLASH_BACKGROUND } from './components/LaunchScreen';
import { OfflineScreen } from './components/OfflineScreen';
import { WEB_SHELL_SCRIPT } from './lib/webShellScript';

// Keep the native splash up until the identical JS launch screen is ready to take over.
SplashScreen.preventAutoHideAsync().catch(() => {});

const APP_URL = 'https://quran-ambience.vercel.app/';

/** Reveal the page this long after it finished loading if it never reports `PAGE_READY`. */
const READY_FALLBACK_MS = 2500;
/** Never keep the launch screen up longer than this. */
const LAUNCH_TIMEOUT_MS = 15000;

// Theme configuration mapping matching variables in globals.css
const THEME_MAP: Record<
  string,
  { bg: string; statusStyle: 'dark-content' | 'light-content'; accent: string }
> = {
  mint: { bg: '#f0fdfa', statusStyle: 'dark-content', accent: '#0d9488' },
  pearl: { bg: '#f8fafc', statusStyle: 'dark-content', accent: '#059669' },
  cream: { bg: '#fffbeb', statusStyle: 'dark-content', accent: '#d97706' },
  lavender: { bg: '#faf5ff', statusStyle: 'dark-content', accent: '#9333ea' },
  sand: { bg: '#fff7ed', statusStyle: 'dark-content', accent: '#ea580c' },
  rose: { bg: '#fff1f2', statusStyle: 'dark-content', accent: '#e11d48' },
  dark: { bg: '#020617', statusStyle: 'light-content', accent: '#10b981' },
};

export default function App() {
  const webViewRef = useRef<WebView>(null);
  // Whether the page has in-page history to go back to (updated from navigation events).
  const canGoBackRef = useRef(false);
  // Changing the key mounts a fresh WebView (retry after an error, or a crashed renderer).
  const [webViewKey, setWebViewKey] = useState(0);
  const [themeKey, setThemeKey] = useState('mint');
  const theme = THEME_MAP[themeKey] ?? THEME_MAP.mint;
  const isDarkTheme = theme.statusStyle === 'light-content';

  // ─── Launch screen ─────────────────────────────────────────────────────────
  // 'loading' until the website reports that it painted, 'ready' while the launch screen fades
  // out, then 'done'. Only page loads drive this: on Android, in-page history changes (opening a
  // drawer) also fire onLoadStart, so it must not be used to show a loading state.
  const [launchState, setLaunchState] = useState<'loading' | 'ready' | 'done'>('loading');
  const readyFallbackRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const markPageReady = useCallback(() => {
    setLaunchState((state) => (state === 'loading' ? 'ready' : state));
  }, []);

  const handleLaunchHidden = useCallback(() => setLaunchState('done'), []);

  React.useEffect(() => {
    const timer = setTimeout(markPageReady, LAUNCH_TIMEOUT_MS);
    return () => {
      clearTimeout(timer);
      if (readyFallbackRef.current) clearTimeout(readyFallbackRef.current);
    };
  }, [markPageReady]);

  const handleLoadEnd = useCallback(() => {
    if (readyFallbackRef.current) clearTimeout(readyFallbackRef.current);
    readyFallbackRef.current = setTimeout(markPageReady, READY_FALLBACK_MS);
  }, [markPageReady]);

  // ─── Connection errors ─────────────────────────────────────────────────────
  const [loadError, setLoadError] = useState(false);
  const [retrying, setRetrying] = useState(false);

  const handlePageReady = useCallback(() => {
    markPageReady();
    setLoadError(false);
    setRetrying(false);
  }, [markPageReady]);

  const handleLoadError = useCallback(
    (event: WebViewErrorEvent) => {
      event.preventDefault(); // Show OfflineScreen instead of the default error view.
      setLoadError(true);
      setRetrying(false);
      markPageReady();
    },
    [markPageReady]
  );

  const remountWebView = useCallback(() => {
    canGoBackRef.current = false;
    setWebViewKey((key) => key + 1);
  }, []);

  const retry = useCallback(() => {
    setRetrying(true);
    remountWebView();
  }, [remountWebView]);

  // ─── Android back button ───────────────────────────────────────────────────
  // Go back inside the page while it has history (an open drawer adds an entry); otherwise let
  // Android handle it, which moves the app to the background so audio keeps playing.
  const handleNavigationStateChange = useCallback((navState: WebViewNavigation) => {
    canGoBackRef.current = navState.canGoBack;
  }, []);

  React.useEffect(() => {
    if (Platform.OS !== 'android') return;
    const subscription = BackHandler.addEventListener('hardwareBackPress', () => {
      if (canGoBackRef.current && webViewRef.current) {
        webViewRef.current.goBack();
        return true;
      }
      return false;
    });
    return () => subscription.remove();
  }, []);

  // Native Audio player refs
  const soundRef = useRef<Audio.Sound | null>(null);
  const playlistRef = useRef<any[]>([]);
  const currentIndexRef = useRef<number>(0);
  const isPlayingRef = useRef<boolean>(false);
  const currentTimeRef = useRef<number>(0);
  const durationRef = useRef<number>(0);
  const isMutedRef = useRef<boolean>(false);
  const volumeRef = useRef<number>(0.8);

  // Configure audio mode on mount
  React.useEffect(() => {
    const setupAudio = async () => {
      try {
        await Audio.setAudioModeAsync({
          staysActiveInBackground: true,
          shouldDuckAndroid: true,
          playThroughEarpieceAndroid: false,
        });
      } catch (e) {
        console.warn('Failed to setup Audio mode:', e);
      }
    };
    setupAudio();
    return () => {
      if (soundRef.current) {
        soundRef.current.unloadAsync();
      }
    };
  }, []);

  const sendEventToWebView = useCallback((type: string, payload: any) => {
    if (webViewRef.current) {
      const jsStr = `
        if (window.onNativeAudioEvent) {
          window.onNativeAudioEvent(JSON.stringify({
            type: ${JSON.stringify(type)},
            payload: ${JSON.stringify(payload)}
          }));
        }
        true;
      `;
      webViewRef.current.injectJavaScript(jsStr);
    }
  }, []);

  const sendSyncState = useCallback(() => {
    sendEventToWebView('SYNC_STATE', {
      currentIndex: currentIndexRef.current,
      isPlaying: isPlayingRef.current,
      currentTime: currentTimeRef.current,
      duration: durationRef.current,
    });
  }, [sendEventToWebView]);

  const onPlaybackStatusUpdate = (status: any) => {
    if (!status.isLoaded) {
      if (status.error) {
        console.error(`Native playback error: ${status.error}`);
      }
      return;
    }

    currentTimeRef.current = status.positionMillis / 1000;
    durationRef.current = (status.durationMillis || 0) / 1000;
    isPlayingRef.current = status.isPlaying;

    sendEventToWebView('TIME_UPDATE', { currentTime: currentTimeRef.current });
    if (status.durationMillis) {
      sendEventToWebView('DURATION_CHANGE', { duration: durationRef.current });
    }

    if (status.didJustFinish) {
      handleTrackFinished();
    }
  };

  const handleTrackFinished = async () => {
    const nextIndex = currentIndexRef.current + 1;
    if (nextIndex < playlistRef.current.length) {
      currentIndexRef.current = nextIndex;
      sendEventToWebView('TRACK_CHANGE', { index: nextIndex });
      await playTrackAtIndex(nextIndex);
    } else {
      isPlayingRef.current = false;
      sendEventToWebView('PLAYBACK_STATUS', { isPlaying: false });
    }
  };

  const playTrackAtIndex = async (index: number) => {
    try {
      if (soundRef.current) {
        await soundRef.current.unloadAsync();
        soundRef.current = null;
      }

      const ayah = playlistRef.current[index];
      if (!ayah || !ayah.audio) {
        console.warn(`No audio URL for index ${index}`);
        return;
      }

      const { sound } = await Audio.Sound.createAsync(
        { uri: ayah.audio },
        {
          shouldPlay: isPlayingRef.current,
          volume: isMutedRef.current ? 0 : volumeRef.current,
        },
        onPlaybackStatusUpdate
      );

      soundRef.current = sound;
    } catch (error) {
      console.error('Failed to load/play native audio track:', error);
    }
  };

  // ─── AppState: sync state after screen unlock ───────────────────────────
  const appStateRef = React.useRef<AppStateStatus>(AppState.currentState);
  React.useEffect(() => {
    const subscription = AppState.addEventListener('change', (nextState: AppStateStatus) => {
      const wasBackground = appStateRef.current.match(/inactive|background/);
      const isNowActive = nextState === 'active';

      if (wasBackground && isNowActive && webViewRef.current) {
        sendSyncState();
      }

      appStateRef.current = nextState;
    });

    return () => subscription.remove();
  }, [sendSyncState]);
  // ─────────────────────────────────────────────────────────────────────────

  // Handle message from the WebView
  const handleMessage = async (event: WebViewMessageEvent) => {
    try {
      const data = JSON.parse(event.nativeEvent.data);
      if (data.type === 'PAGE_READY') {
        handlePageReady();
      } else if (data.type === 'THEME_CHANGE') {
        // Find matching theme configuration, fallback to dark/mint if unknown
        const key = data.theme || 'mint';
        setThemeKey(THEME_MAP[key] ? key : data.isDark ? 'dark' : 'mint');
      } else if (data.type === 'WEB_READY') {
        sendSyncState();
      } else if (data.type === 'SET_PLAYLIST') {
        const { ayahs, currentIndex, isPlaying, volume, isMuted } = data.payload;

        volumeRef.current = volume ?? volumeRef.current;
        isMutedRef.current = isMuted ?? isMutedRef.current;
        isPlayingRef.current = isPlaying ?? isPlayingRef.current;

        const isSamePlaylist =
          playlistRef.current.length === ayahs.length &&
          playlistRef.current[0]?.audio === ayahs[0]?.audio;

        playlistRef.current = ayahs;

        if (!isSamePlaylist || currentIndexRef.current !== currentIndex) {
          currentIndexRef.current = currentIndex;
          await playTrackAtIndex(currentIndex);
        } else {
          // Playlist and track are same, just sync play/pause status
          if (soundRef.current) {
            if (isPlayingRef.current) {
              await soundRef.current.playAsync();
            } else {
              await soundRef.current.pauseAsync();
            }
          }
        }
      } else if (data.type === 'PLAY') {
        isPlayingRef.current = true;
        sendEventToWebView('PLAYBACK_STATUS', { isPlaying: true });
        if (soundRef.current) {
          await soundRef.current.playAsync();
        } else {
          await playTrackAtIndex(currentIndexRef.current);
        }
      } else if (data.type === 'PAUSE') {
        isPlayingRef.current = false;
        sendEventToWebView('PLAYBACK_STATUS', { isPlaying: false });
        if (soundRef.current) {
          await soundRef.current.pauseAsync();
        }
      } else if (data.type === 'SEEK') {
        const { time } = data.payload;
        if (soundRef.current) {
          await soundRef.current.setPositionAsync(time * 1000);
        }
      } else if (data.type === 'SET_VOLUME') {
        const { volume, isMuted } = data.payload;
        volumeRef.current = volume;
        isMutedRef.current = isMuted;
        if (soundRef.current) {
          await soundRef.current.setVolumeAsync(isMuted ? 0 : volume);
        }
      }
    } catch (e) {
      console.warn('Failed to parse WebView message:', e);
    }
  };

  return (
    <SafeAreaProvider>
      <View style={[styles.root, { backgroundColor: theme.bg }]}>
        <StatusBar style={isDarkTheme ? 'light' : 'dark'} />
        <SafeAreaView style={styles.root}>
          <WebView
            key={webViewKey}
            ref={webViewRef}
            source={{ uri: APP_URL }}
            style={[styles.root, { backgroundColor: theme.bg }]}
            injectedJavaScript={WEB_SHELL_SCRIPT}
            onMessage={handleMessage}
            onLoadEnd={handleLoadEnd}
            onError={handleLoadError}
            onNavigationStateChange={handleNavigationStateChange}
            onRenderProcessGone={remountWebView}
            onContentProcessDidTerminate={remountWebView}
            javaScriptEnabled={true}
            domStorageEnabled={true}
            startInLoadingState={false}
            scalesPageToFit={true}
            allowsInlineMediaPlayback={true}
            mediaPlaybackRequiresUserAction={false}
            allowsFullscreenVideo={true}
            showsHorizontalScrollIndicator={false}
            showsVerticalScrollIndicator={false}
            bounces={false}
            overScrollMode="never"
            cacheEnabled={true}
            cacheMode="LOAD_DEFAULT"
            // Pull-to-refresh is provided by WEB_SHELL_SCRIPT on both platforms.
            pullToRefreshEnabled={false}
            accessibilityLabel="Peaceful Quran App"
          />

          <OfflineScreen
            visible={loadError}
            retrying={retrying}
            backgroundColor={theme.bg}
            accentColor={theme.accent}
            isDark={isDarkTheme}
            onRetry={retry}
          />
        </SafeAreaView>

        {/* Outside the safe area so it lines up exactly with the full-screen native splash. */}
        {launchState !== 'done' && (
          <LaunchScreen
            ready={launchState === 'ready'}
            accentColor={THEME_MAP.mint.accent}
            onHidden={handleLaunchHidden}
          />
        )}
      </View>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: SPLASH_BACKGROUND,
  },
});
