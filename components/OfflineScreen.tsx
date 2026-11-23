import React, { useEffect, useState } from 'react';
import { ActivityIndicator, Animated, Image, Pressable, StyleSheet, Text } from 'react-native';
import { SPLASH_IMAGE } from './LaunchScreen';

interface OfflineScreenProps {
  visible: boolean;
  retrying: boolean;
  backgroundColor: string;
  accentColor: string;
  isDark: boolean;
  onRetry: () => void;
}

/** Shown over the WebView instead of its built-in error page when the website can't be reached. */
export function OfflineScreen({
  visible,
  retrying,
  backgroundColor,
  accentColor,
  isDark,
  onRetry,
}: OfflineScreenProps) {
  const [opacity] = useState(() => new Animated.Value(0));
  // Stays mounted while fading out after `visible` turns false.
  const [mounted, setMounted] = useState(visible);
  if (visible && !mounted) setMounted(true);

  useEffect(() => {
    const animation = Animated.timing(opacity, {
      toValue: visible ? 1 : 0,
      duration: 250,
      useNativeDriver: true,
    });
    animation.start(({ finished }) => {
      if (finished && !visible) setMounted(false);
    });
    return () => animation.stop();
  }, [visible, opacity]);

  if (!mounted) return null;

  return (
    <Animated.View
      style={[
        styles.container,
        { backgroundColor, opacity, pointerEvents: visible ? 'auto' : 'none' },
      ]}>
      <Image source={SPLASH_IMAGE} resizeMode="contain" fadeDuration={0} style={styles.logo} />
      <Text style={[styles.title, { color: isDark ? '#f8fafc' : '#0f172a' }]}>
        Couldn&apos;t connect
      </Text>
      <Text style={[styles.message, { color: isDark ? '#94a3b8' : '#64748b' }]}>
        Check your internet connection and try again.
      </Text>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Try again"
        onPress={onRetry}
        disabled={retrying}
        style={({ pressed }) => [
          styles.button,
          { backgroundColor: accentColor, opacity: pressed ? 0.85 : 1 },
        ]}>
        {retrying ? (
          <ActivityIndicator color="#ffffff" />
        ) : (
          <Text style={styles.buttonText}>Try again</Text>
        )}
      </Pressable>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  container: {
    ...StyleSheet.absoluteFill,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 32,
  },
  logo: {
    width: 120,
    height: 120,
    marginBottom: 8,
  },
  title: {
    fontSize: 20,
    fontWeight: '700',
    marginBottom: 8,
  },
  message: {
    fontSize: 15,
    lineHeight: 22,
    textAlign: 'center',
    marginBottom: 24,
  },
  button: {
    minWidth: 160,
    height: 48,
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 24,
  },
  buttonText: {
    color: '#ffffff',
    fontSize: 16,
    fontWeight: '600',
  },
});
