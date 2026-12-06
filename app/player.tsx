import React, { useEffect, useState } from 'react';
import { Alert, Pressable, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import Slider from '@react-native-community/slider';
import * as FileSystem from 'expo-file-system/legacy';
import * as DocumentPicker from 'expo-document-picker';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Colors from '@/constants/Colors';
import { usePlayer } from '@/contexts/PlayerContext';
import { LyricsView } from '@/components/player/LyricsView';
import { ScreenBackground } from '@/components/ScreenBackground';
import { parseLrc } from '@/lib/lrc';
import type { LrcLine } from '@/types';
import { t } from '@/i18n';
import { useSettings } from '@/contexts/SettingsContext';
import { getLyricsForTrack, saveLyricsForTrack } from '@/lib/storage';

function formatTime(ms: number) {
  const total = Math.max(0, Math.floor(ms / 1000));
  const m = Math.floor(total / 60);
  const s = total % 60;
  return `${m}:${s.toString().padStart(2, '0')}`;
}

function trackKey(track: { id: string; uri: string }) {
  return track.id || track.uri;
}

export default function PlayerScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { language } = useSettings();
  const {
    currentTrack,
    isPlaying,
    positionMillis,
    durationMillis,
    shuffle,
    repeatMode,
    togglePlayPause,
    seekTo,
    playNext,
    playPrevious,
    toggleShuffle,
    cycleRepeatMode,
  } = usePlayer();
  const [showLyrics, setShowLyrics] = useState(true);
  const [lyrics, setLyrics] = useState<LrcLine[]>([]);

  useEffect(() => {
    let cancelled = false;
    async function loadLyrics() {
      if (!currentTrack) {
        if (!cancelled) setLyrics([]);
        return;
      }
      try {
        // 1) saved manual association
        const saved = await getLyricsForTrack(trackKey(currentTrack));
        if (saved) {
          if (!cancelled) setLyrics(parseLrc(saved));
          return;
        }
        // 2) sidecar .lrc for file:// uris
        const uri = currentTrack.uri;
        if (uri.startsWith('file://')) {
          const lrcUri = uri.replace(/\.[^/.]+$/, '.lrc');
          const info = await FileSystem.getInfoAsync(lrcUri);
          if (info.exists) {
            const content = await FileSystem.readAsStringAsync(lrcUri);
            if (!cancelled) setLyrics(parseLrc(content));
            return;
          }
        }
      } catch {
        // ignore
      }
      if (!cancelled) setLyrics([]);
    }
    void loadLyrics();
    return () => {
      cancelled = true;
    };
  }, [currentTrack]);

  const pickLyricsFile = async () => {
    if (!currentTrack) return;
    try {
      const result = await DocumentPicker.getDocumentAsync({
        type: ['text/plain', '*/*'],
        copyToCacheDirectory: true,
        multiple: false,
      });
      if (result.canceled || !result.assets?.[0]) return;
      const content = await FileSystem.readAsStringAsync(result.assets[0].uri);
      const parsed = parseLrc(content);
      setLyrics(parsed);
      await saveLyricsForTrack(trackKey(currentTrack), content);
      Alert.alert(t('player.pickLyrics'), t('player.lyricsLoaded'));
    } catch {
      Alert.alert(t('common.error'), '');
    }
  };

  const progress = durationMillis > 0 ? positionMillis / durationMillis : 0;

  const repeatIcon = repeatMode === 'one' ? 'repeat' : 'repeat';
  const repeatLabel =
    repeatMode === 'off' ? t('player.repeatOff') : repeatMode === 'all' ? t('player.repeatAll') : t('player.repeatOne');

  if (!currentTrack) {
    return (
      <ScreenBackground>
        <View style={[styles.container, { paddingTop: insets.top + 8 }]}>
          <Pressable onPress={() => router.back()} style={styles.closeButton} accessibilityLabel="Close">
            <Ionicons name="chevron-down" size={28} color={Colors.dark.text} />
          </Pressable>
          <View style={styles.empty}>
            <Text style={styles.emptyText}>{t('player.emptyQueue')}</Text>
          </View>
        </View>
      </ScreenBackground>
    );
  }

  return (
    <ScreenBackground>
      <View style={[styles.container, { paddingTop: insets.top + 8, paddingBottom: insets.bottom + 16 }]}>
        <View style={styles.header}>
          <Pressable onPress={() => router.back()} style={styles.iconBtnSmall} accessibilityRole="button" accessibilityLabel="Close">
            <Ionicons name="chevron-down" size={28} color={Colors.dark.text} />
          </Pressable>
          <View style={styles.headerCenter}>
            <Text style={styles.headerLabel}>{t('player.nowPlaying')}</Text>
          </View>
          <View style={styles.headerRight}>
            <Pressable
              onPress={() => void pickLyricsFile()}
              style={styles.iconBtnSmall}
              accessibilityRole="button"
              accessibilityLabel={t('player.pickLyrics')}>
              <Ionicons name="document-text-outline" size={20} color={Colors.dark.text} />
            </Pressable>
            <Pressable
              onPress={() => setShowLyrics((v) => !v)}
              style={styles.iconBtnSmall}
              accessibilityRole="button"
              accessibilityLabel={t('player.lyrics')}>
              <Ionicons name={showLyrics ? 'musical-notes' : 'musical-notes-outline'} size={22} color={Colors.dark.text} />
            </Pressable>
          </View>
        </View>

        <View style={styles.trackInfo}>
          <Text style={styles.title} numberOfLines={2}>
            {currentTrack.title}
          </Text>
          <Text style={styles.artist} numberOfLines={1}>
            {currentTrack.artist}
          </Text>
        </View>

        <View style={styles.lyricsArea}>
          {showLyrics ? (
            <LyricsView key={`${currentTrack.id}-${language}-${lyrics.length}`} lines={lyrics} positionMillis={positionMillis} />
          ) : (
            <View style={styles.artPlaceholder}>
              <View style={styles.artCircle}>
                <Ionicons name="musical-note" size={48} color={Colors.dark.textSecondary} />
              </View>
            </View>
          )}
        </View>

        <View style={styles.controlsWrap}>
          <Slider
            style={styles.slider}
            minimumValue={0}
            maximumValue={1}
            value={Number.isFinite(progress) ? progress : 0}
            minimumTrackTintColor={Colors.dark.accent}
            maximumTrackTintColor={Colors.dark.border}
            thumbTintColor={Colors.dark.accent}
            onSlidingComplete={(v) => {
              if (durationMillis > 0) void seekTo(v * durationMillis);
            }}
          />
          <View style={styles.timeRow}>
            <Text style={styles.time}>{formatTime(positionMillis)}</Text>
            <Text style={styles.time}>{formatTime(durationMillis)}</Text>
          </View>

          <View style={styles.modeRow}>
            <Pressable
              onPress={toggleShuffle}
              style={styles.modeBtn}
              accessibilityRole="button"
              accessibilityLabel={t('player.shuffle')}
              accessibilityState={{ selected: shuffle }}>
              <Ionicons name="shuffle" size={22} color={shuffle ? Colors.dark.accent : Colors.dark.textSecondary} />
            </Pressable>
            <View style={{ flex: 1 }} />
            <Pressable
              onPress={cycleRepeatMode}
              style={styles.modeBtn}
              accessibilityRole="button"
              accessibilityLabel={repeatLabel}>
              <View>
                <Ionicons
                  name={repeatIcon}
                  size={22}
                  color={repeatMode === 'off' ? Colors.dark.textSecondary : Colors.dark.accent}
                />
                {repeatMode === 'one' ? <Text style={styles.repeatOneBadge}>1</Text> : null}
              </View>
            </Pressable>
          </View>

          <View style={styles.buttons}>
            <Pressable onPress={() => void playPrevious()} style={styles.iconBtn} accessibilityRole="button" accessibilityLabel="Previous">
              <Ionicons name="play-skip-back" size={28} color={Colors.dark.text} />
            </Pressable>
            <Pressable
              onPress={() => void togglePlayPause()}
              style={styles.playBtn}
              accessibilityRole="button"
              accessibilityLabel={isPlaying ? 'Pause' : 'Play'}>
              <Ionicons name={isPlaying ? 'pause' : 'play'} size={32} color={Colors.dark.background} />
            </Pressable>
            <Pressable onPress={() => void playNext()} style={styles.iconBtn} accessibilityRole="button" accessibilityLabel="Next">
              <Ionicons name="play-skip-forward" size={28} color={Colors.dark.text} />
            </Pressable>
          </View>
        </View>
      </View>
    </ScreenBackground>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    paddingHorizontal: 20,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  headerCenter: {
    flex: 1,
    alignItems: 'center',
  },
  headerRight: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  headerLabel: {
    color: Colors.dark.textSecondary,
    fontSize: 13,
    letterSpacing: 0.3,
  },
  closeButton: {
    width: 40,
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconBtnSmall: {
    width: 40,
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
  },
  trackInfo: {
    marginTop: 8,
    marginBottom: 12,
  },
  title: {
    color: Colors.dark.text,
    fontSize: 24,
    fontWeight: '700',
  },
  artist: {
    color: Colors.dark.textSecondary,
    fontSize: 16,
    marginTop: 4,
  },
  lyricsArea: {
    flex: 1,
    marginVertical: 8,
  },
  artPlaceholder: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  artCircle: {
    width: 180,
    height: 180,
    borderRadius: 90,
    backgroundColor: Colors.dark.surfaceElevated,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: Colors.dark.border,
  },
  controlsWrap: {
    paddingTop: 8,
  },
  slider: {
    width: '100%',
    height: 40,
  },
  timeRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: -6,
    marginBottom: 4,
  },
  time: {
    color: Colors.dark.textSecondary,
    fontSize: 12,
  },
  modeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
    paddingHorizontal: 8,
  },
  modeBtn: {
    width: 40,
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
  },
  repeatOneBadge: {
    position: 'absolute',
    right: -4,
    top: -2,
    fontSize: 9,
    fontWeight: '700',
    color: Colors.dark.accent,
  },
  buttons: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 28,
  },
  iconBtn: {
    width: 48,
    height: 48,
    alignItems: 'center',
    justifyContent: 'center',
  },
  playBtn: {
    width: 68,
    height: 68,
    borderRadius: 34,
    backgroundColor: Colors.dark.accent,
    alignItems: 'center',
    justifyContent: 'center',
  },
  empty: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyText: {
    color: Colors.dark.textSecondary,
    fontSize: 16,
  },
});
