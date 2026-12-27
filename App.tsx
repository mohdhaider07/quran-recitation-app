import './global.css';
import React, { useRef, useState, useCallback } from 'react';
import { View, Platform, BackHandler, StyleSheet } from 'react-native';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { WebView, type WebViewMessageEvent, type WebViewNavigation } from 'react-native-webview';
import type { WebViewErrorEvent } from 'react-native-webview/lib/WebViewTypes';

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

  // ─── Messages from WEB_SHELL_SCRIPT ────────────────────────────────────────
  // All audio plays inside the WebView; the page only reports readiness and its theme.
  const handleMessage = (event: WebViewMessageEvent) => {
    try {
      const data = JSON.parse(event.nativeEvent.data);
      if (data.type === 'PAGE_READY') {
        handlePageReady();
      } else if (data.type === 'THEME_CHANGE') {
        // Find matching theme configuration, fallback to dark/mint if unknown
        const key = data.theme || 'mint';
        setThemeKey(THEME_MAP[key] ? key : data.isDark ? 'dark' : 'mint');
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
