import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { usePlayer } from '@/contexts/PlayerContext';
import Colors from '@/constants/Colors';

export function MiniPlayer() {
  const { currentTrack, isPlaying, togglePlayPause } = usePlayer();
  const router = useRouter();

  if (!currentTrack) return null;

  return (
    <Pressable
      style={styles.container}
      onPress={() => router.push('/player')}
      accessibilityRole="button"
      accessibilityLabel="Open now playing">
      <View style={styles.info}>
        <Text style={styles.title} numberOfLines={1}>
          {currentTrack.title}
        </Text>
        <Text style={styles.artist} numberOfLines={1}>
          {currentTrack.artist}
        </Text>
      </View>
      <Pressable
        onPress={(e) => {
          e.stopPropagation?.();
          void togglePlayPause();
        }}
        style={styles.control}
        accessibilityRole="button"
        accessibilityLabel={isPlaying ? 'Pause' : 'Play'}>
        <Ionicons name={isPlaying ? 'pause' : 'play'} size={22} color={Colors.dark.text} />
      </Pressable>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 10,
    backgroundColor: Colors.dark.surfaceElevated,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: Colors.dark.border,
  },
  info: {
    flex: 1,
    marginRight: 12,
  },
  title: {
    color: Colors.dark.text,
    fontSize: 14,
    fontWeight: '600',
  },
  artist: {
    color: Colors.dark.textSecondary,
    fontSize: 12,
    marginTop: 2,
  },
  control: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
