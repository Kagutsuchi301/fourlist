import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, FlatList, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import * as MediaLibrary from 'expo-media-library';
import { Ionicons } from '@expo/vector-icons';
import Colors from '@/constants/Colors';
import { t } from '@/i18n';
import { useSettings } from '@/contexts/SettingsContext';
import { usePlayer } from '@/contexts/PlayerContext';
import { ScreenBackground } from '@/components/ScreenBackground';
import type { Track } from '@/types';
import { assetToTrack } from '@/lib/library';

export default function LibraryScreen() {
  const { language } = useSettings();
  const { playTrack, currentTrack } = usePlayer();
  const [permission, requestPermission] = MediaLibrary.usePermissions();
  const [tracks, setTracks] = useState<Track[]>([]);
  const [loading, setLoading] = useState(false);
  const [query, setQuery] = useState('');

  const loadTracks = useCallback(async () => {
    if (!permission?.granted) return;
    setLoading(true);
    try {
      const mediaType = (MediaLibrary as any).MediaType?.audio ?? (MediaLibrary as any).MediaType?.AUDIO ?? 'audio';
      const sortBy = (MediaLibrary as any).SortBy?.creationTime ?? (MediaLibrary as any).SortBy?.CREATION_TIME ?? 'creationTime';
      const media = await (MediaLibrary as any).getAssetsAsync({
        mediaType: mediaType as any,
        first: 500,
        sortBy: [[sortBy as any, false]],
      } as any);
      setTracks((media.assets ?? []).map(assetToTrack));
    } catch {
      setTracks([]);
    } finally {
      setLoading(false);
    }
  }, [permission?.granted]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void loadTracks();
  }, [loadTracks, language]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return tracks;
    return tracks.filter((tr) => tr.title.toLowerCase().includes(q) || tr.artist.toLowerCase().includes(q));
  }, [tracks, query]);

  if (!permission) {
    return (
      <ScreenBackground>
        <View style={styles.center}>
          <ActivityIndicator color={Colors.dark.accent} />
        </View>
      </ScreenBackground>
    );
  }

  if (!permission.granted) {
    return (
      <ScreenBackground>
        <View style={styles.centerPad}>
          <Ionicons name="musical-notes-outline" size={40} color={Colors.dark.textSecondary} />
          <Text style={styles.emptyTitle}>{t('library.emptyTitle')}</Text>
          <Text style={styles.emptyBody}>{t('library.emptyBody')}</Text>
          <Pressable style={styles.primaryButton} onPress={() => void requestPermission()} accessibilityRole="button">
            <Text style={styles.primaryButtonText}>{t('library.grantAccess')}</Text>
          </Pressable>
        </View>
      </ScreenBackground>
    );
  }

  return (
    <ScreenBackground>
      <View style={styles.container}>
        <View style={styles.searchWrap}>
          <Ionicons name="search" size={18} color={Colors.dark.textSecondary} />
          <TextInput
            value={query}
            onChangeText={setQuery}
            placeholder={t('library.searchPlaceholder')}
            placeholderTextColor={Colors.dark.tabIconDefault}
            style={styles.searchInput}
            accessibilityLabel={t('library.searchPlaceholder')}
          />
        </View>

        {loading ? (
          <View style={styles.center}>
            <ActivityIndicator color={Colors.dark.accent} />
          </View>
        ) : filtered.length === 0 ? (
          <View style={styles.centerPad}>
            <Text style={styles.emptyTitle}>{t('library.emptyTitle')}</Text>
            <Text style={styles.emptyBody}>{t('library.emptyBody')}</Text>
          </View>
        ) : (
          <FlatList
            data={filtered}
            keyExtractor={(item) => item.id}
            contentContainerStyle={styles.listContent}
            renderItem={({ item }) => {
              const active = currentTrack?.id === item.id && currentTrack?.uri === item.uri;
              return (
                <Pressable
                  style={[styles.row, active && styles.rowActive]}
                  onPress={() => void playTrack(item, filtered)}
                  accessibilityRole="button"
                  accessibilityLabel={`Play ${item.title}`}>
                  <View style={styles.rowIcon}>
                    <Ionicons name={active ? 'volume-medium' : 'musical-note'} size={18} color={active ? Colors.dark.accent : Colors.dark.textSecondary} />
                  </View>
                  <View style={styles.rowText}>
                    <Text style={[styles.rowTitle, active && styles.rowTitleActive]} numberOfLines={1}>
                      {item.title}
                    </Text>
                    <Text style={styles.rowArtist} numberOfLines={1}>
                      {item.artist}
                    </Text>
                  </View>
                </Pressable>
              );
            }}
          />
        )}
      </View>
    </ScreenBackground>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  centerPad: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 32,
  },
  searchWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    margin: 16,
    marginBottom: 8,
    paddingHorizontal: 12,
    height: 44,
    borderRadius: 12,
    backgroundColor: 'rgba(20,20,24,0.85)',
    borderWidth: 1,
    borderColor: Colors.dark.border,
    gap: 8,
  },
  searchInput: {
    flex: 1,
    color: Colors.dark.text,
    fontSize: 15,
  },
  listContent: {
    paddingHorizontal: 12,
    paddingBottom: 100,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 10,
    paddingHorizontal: 8,
    borderRadius: 10,
  },
  rowActive: {
    backgroundColor: 'rgba(231,229,228,0.08)',
  },
  rowIcon: {
    width: 36,
    height: 36,
    borderRadius: 8,
    backgroundColor: Colors.dark.surfaceElevated,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  rowText: {
    flex: 1,
  },
  rowTitle: {
    color: Colors.dark.text,
    fontSize: 15,
    fontWeight: '500',
  },
  rowTitleActive: {
    color: Colors.dark.accent,
  },
  rowArtist: {
    color: Colors.dark.textSecondary,
    fontSize: 13,
    marginTop: 2,
  },
  emptyTitle: {
    color: Colors.dark.text,
    fontSize: 18,
    fontWeight: '600',
    textAlign: 'center',
    marginTop: 12,
  },
  emptyBody: {
    color: Colors.dark.textSecondary,
    fontSize: 14,
    textAlign: 'center',
    marginTop: 8,
    lineHeight: 20,
  },
  primaryButton: {
    marginTop: 20,
    backgroundColor: Colors.dark.accent,
    paddingHorizontal: 18,
    paddingVertical: 12,
    borderRadius: 10,
  },
  primaryButtonText: {
    color: Colors.dark.background,
    fontSize: 15,
    fontWeight: '600',
  },
});
