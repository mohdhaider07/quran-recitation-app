import React, { useCallback, useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Animated, Easing, StyleSheet } from 'react-native';
import * as SplashScreen from 'expo-splash-screen';

// Must match the expo-splash-screen plugin options in app.json. The native splash only hands
// over to this screen invisibly when the background, image and image width are identical.
export const SPLASH_BACKGROUND = '#f0fdfa';
export const SPLASH_IMAGE = require('../assets/splash.png');
const SPLASH_IMAGE_WIDTH = 200;

/** expo-splash-screen fades the native splash out over 400 ms on Android. */
const NATIVE_SPLASH_FADE_MS = 400;
/** Hand over even if the logo never reports that it has loaded. */
const HANDOVER_TIMEOUT_MS = 1000;
/** Only show a spinner when the website takes noticeably long to appear. */
const SPINNER_DELAY_MS = 900;
const EXIT_DURATION_MS = 450;

interface LaunchScreenProps {
  /** True once the website has painted; starts the fade-out. */
  ready: boolean;
  accentColor: string;
  /** Called when the fade-out has finished and the screen can be removed. */
  onHidden: () => void;
}

/**
 * A copy of the native splash screen drawn over the WebView while the website loads.
 *
 * On Android the native splash can only fade out once, as soon as it is hidden — long before the
 * website inside the WebView has loaded. This screen replaces it without any visible change, shows
 * a spinner if loading is slow, and fades into the website once it has actually painted.
 */
export function LaunchScreen({ ready, accentColor, onHidden }: LaunchScreenProps) {
  const [opacity] = useState(() => new Animated.Value(1));
  const [logoScale] = useState(() => new Animated.Value(1));
  const [spinnerOpacity] = useState(() => new Animated.Value(0));
  const nativeHiddenAtRef = useRef<number | null>(null);

  const hideNativeSplash = useCallback(() => {
    if (nativeHiddenAtRef.current !== null) return;
    nativeHiddenAtRef.current = Date.now();
    SplashScreen.hide();
  }, []);

  useEffect(() => {
    const timer = setTimeout(hideNativeSplash, HANDOVER_TIMEOUT_MS);
    return () => clearTimeout(timer);
  }, [hideNativeSplash]);

  useEffect(() => {
    const timer = setTimeout(() => {
      Animated.timing(spinnerOpacity, {
        toValue: 1,
        duration: 300,
        useNativeDriver: true,
      }).start();
    }, SPINNER_DELAY_MS);
    return () => clearTimeout(timer);
  }, [spinnerOpacity]);

  useEffect(() => {
    if (!ready) return;
    hideNativeSplash();
    // Start once the native splash has finished fading, so the two fades never overlap.
    const sinceHandover = Date.now() - (nativeHiddenAtRef.current ?? Date.now());
    const timer = setTimeout(
      () => {
        Animated.parallel([
          Animated.timing(opacity, {
            toValue: 0,
            duration: EXIT_DURATION_MS,
            easing: Easing.out(Easing.cubic),
            useNativeDriver: true,
          }),
          Animated.timing(logoScale, {
            toValue: 1.08,
            duration: EXIT_DURATION_MS,
            easing: Easing.out(Easing.cubic),
            useNativeDriver: true,
          }),
        ]).start(({ finished }) => {
          if (finished) onHidden();
        });
      },
      Math.max(0, NATIVE_SPLASH_FADE_MS - sinceHandover)
    );
    return () => clearTimeout(timer);
  }, [ready, hideNativeSplash, opacity, logoScale, onHidden]);

  return (
    <Animated.View
      style={[styles.container, { opacity, pointerEvents: ready ? 'none' : 'auto' }]}
      accessibilityLabel="Loading Peaceful Quran">
      <Animated.Image
        source={SPLASH_IMAGE}
        resizeMode="contain"
        // Android fades images in by default, which would flicker during the handover.
        fadeDuration={0}
        onLoadEnd={hideNativeSplash}
        style={[styles.logo, { transform: [{ scale: logoScale }] }]}
      />
      <Animated.View style={[styles.spinner, { opacity: spinnerOpacity }]}>
        <ActivityIndicator size="large" color={accentColor} />
      </Animated.View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  container: {
    ...StyleSheet.absoluteFill,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: SPLASH_BACKGROUND,
  },
  logo: {
    width: SPLASH_IMAGE_WIDTH,
    height: SPLASH_IMAGE_WIDTH,
  },
  spinner: {
    position: 'absolute',
    top: '50%',
    marginTop: SPLASH_IMAGE_WIDTH / 2 + 8,
  },
});
