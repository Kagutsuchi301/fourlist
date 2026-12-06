import React from 'react';
import { ImageBackground, StyleSheet, View } from 'react-native';
import { BlurView } from 'expo-blur';
import { useSettings } from '@/contexts/SettingsContext';
import Colors from '@/constants/Colors';

export function ScreenBackground({ children }: { children: React.ReactNode }) {
  const { theme } = useSettings();
  const base = (
    <View style={[styles.base, { backgroundColor: Colors.dark.background }]}>{children}</View>
  );

  if (!theme.backgroundPhotoUri) {
    return base;
  }

  return (
    <ImageBackground source={{ uri: theme.backgroundPhotoUri }} style={styles.image} resizeMode="cover">
      {theme.blurEnabled ? (
        <BlurView intensity={45} tint="dark" style={styles.blur}>
          <View style={styles.overlay}>{children}</View>
        </BlurView>
      ) : (
        <View style={styles.overlay}>{children}</View>
      )}
    </ImageBackground>
  );
}

const styles = StyleSheet.create({
  base: {
    flex: 1,
  },
  image: {
    flex: 1,
  },
  blur: {
    flex: 1,
  },
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(10,10,12,0.35)',
  },
});
