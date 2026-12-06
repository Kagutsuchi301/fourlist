import React, { useCallback, useState } from 'react';
import { FlatList, Pressable, StyleSheet, Text, View } from 'react-native';
import { Stack, useFocusEffect, useLocalSearchParams, useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Colors from '@/constants/Colors';
import { t } from '@/i18n';
import { useSettings } from '@/contexts/SettingsContext';
import { ScreenBackground } from '@/components/ScreenBackground';
import { loadPlaylists, savePlaylists } from '@/lib/storage';
import type { Playlist } from '@/types';
import { usePlayer } from '@/contexts/PlayerContext';

export default function PlaylistDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { language } = useSettings();
  const { playTrack } = usePlayer();
  const [playlist, setPlaylist] = useState<Playlist | null>(null);

  const load = useCallback(async () => {
    const all = await loadPlaylists();
    setPlaylist(all.find((p) => p.id === id) ?? null);
  }, [id]);

  useFocusEffect(
    useCallback(() => {
      void load();
      void language;
    }, [load, language])
  );

  const persist = async (updated: Playlist) => {
    const all = await loadPlaylists();
    const next = all.map((p) => (p.id === updated.id ? updated : p));
    await savePlaylists(next);
    setPlaylist(updated);
  };

  const removeTrack = (index: number) => {
    if (!playlist) return;
    const tracks = [...playlist.tracks];
    tracks.splice(index, 1);
    void persist({ ...playlist, tracks, trackUris: tracks.map((t) => t.uri) });
  };

  const moveTrack = (index: number, dir: -1 | 1) => {
    if (!playlist) return;
    const to = index + dir;
    if (to < 0 || to >= playlist.tracks.length) return;
    const tracks = [...playlist.tracks];
    const [item] = tracks.splice(index, 1);
    tracks.splice(to, 0, item);
    void persist({ ...playlist, tracks, trackUris: tracks.map((t) => t.uri) });
  };

  const playAll = () => {
    if (!playlist || playlist.tracks.length === 0) return;
    void playTrack(playlist.tracks[0], playlist.tracks);
  };

  const playFrom = (index: number) => {
    if (!playlist || !playlist.tracks[index]) return;
    void playTrack(playlist.tracks[index], playlist.tracks);
  };

  if (!playlist) {
    return (
      <ScreenBackground>
        <Stack.Screen options={{ title: t('playlistDetail.title'), headerShown: true }} />
        <View style={styles.empty}>
          <Text style={styles.emptyText}>{t('playlists.emptyTitle')}</Text>
        </View>
      </ScreenBackground>
    );
  }

  return (
    <ScreenBackground>
      <Stack.Screen
        options={{
          title: playlist.name,
          headerStyle: { backgroundColor: Colors.dark.background },
          headerTintColor: Colors.dark.text,
          headerShadowVisible: false,
        }}
      />
      <View style={[styles.container, { paddingBottom: insets.bottom + 16 }]}>
        <View style={styles.actions}>
          <Pressable style={styles.primaryBtn} onPress={playAll} accessibilityRole="button">
            <Ionicons name="play" size={16} color={Colors.dark.background} />
            <Text style={styles.primaryBtnText}>{t('playlistDetail.playAll')}</Text>
          </Pressable>
          <Pressable
            style={styles.secondaryBtn}
            onPress={() => router.push({ pathname: '/playlist-add', params: { id: playlist.id } })}
            accessibilityRole="button">
            <Ionicons name="add" size={18} color={Colors.dark.text} />
            <Text style={styles.secondaryBtnText}>{t('playlistDetail.addSongs')}</Text>
          </Pressable>
        </View>

        {playlist.tracks.length === 0 ? (
          <View style={styles.empty}>
            <Ionicons name="musical-notes-outline" size={36} color={Colors.dark.textSecondary} />
            <Text style={styles.emptyText}>{t('playlistDetail.empty')}</Text>
          </View>
        ) : (
          <FlatList
            data={playlist.tracks}
            keyExtractor={(item, idx) => `${item.id}-${idx}`}
            contentContainerStyle={styles.list}
            renderItem={({ item, index }) => (
              <View style={styles.row}>
                <Pressable style={styles.rowMain} onPress={() => playFrom(index)} accessibilityRole="button">
                  <View style={styles.rowText}>
                    <Text style={styles.rowTitle} numberOfLines={1}>{item.title}</Text>
                    <Text style={styles.rowArtist} numberOfLines={1}>{item.artist}</Text>
                  </View>
                </Pressable>
                <View style={styles.rowActions}>
                  <Pressable onPress={() => moveTrack(index, -1)} style={styles.iconBtn} accessibilityLabel={t('playlistDetail.moveUp')} disabled={index === 0}>
                    <Ionicons name="chevron-up" size={18} color={index === 0 ? Colors.dark.border : Colors.dark.textSecondary} />
                  </Pressable>
                  <Pressable onPress={() => moveTrack(index, 1)} style={styles.iconBtn} accessibilityLabel={t('playlistDetail.moveDown')} disabled={index === playlist.tracks.length - 1}>
                    <Ionicons name="chevron-down" size={18} color={index === playlist.tracks.length - 1 ? Colors.dark.border : Colors.dark.textSecondary} />
                  </Pressable>
                  <Pressable onPress={() => removeTrack(index)} style={styles.iconBtn} accessibilityLabel={t('playlistDetail.remove')}>
                    <Ionicons name="trash-outline" size={18} color={Colors.dark.textSecondary} />
                  </Pressable>
                </View>
              </View>
            )}
          />
        )}
      </View>
    </ScreenBackground>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  actions: { flexDirection: 'row', gap: 10, padding: 16 },
  primaryBtn: {
    flexDirection: 'row', alignItems: 'center', gap: 6,
    backgroundColor: Colors.dark.accent, paddingHorizontal: 14, paddingVertical: 10, borderRadius: 10,
  },
  primaryBtnText: { color: Colors.dark.background, fontWeight: '600', fontSize: 14 },
  secondaryBtn: {
    flexDirection: 'row', alignItems: 'center', gap: 6,
    backgroundColor: Colors.dark.surfaceElevated, borderWidth: 1, borderColor: Colors.dark.border,
    paddingHorizontal: 14, paddingVertical: 10, borderRadius: 10,
  },
  secondaryBtnText: { color: Colors.dark.text, fontWeight: '500', fontSize: 14 },
  list: { paddingHorizontal: 16, paddingBottom: 40 },
  row: {
    flexDirection: 'row', alignItems: 'center',
    paddingVertical: 8, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: Colors.dark.border,
  },
  rowMain: { flex: 1 },
  rowText: { flex: 1, paddingRight: 8 },
  rowTitle: { color: Colors.dark.text, fontSize: 15, fontWeight: '500' },
  rowArtist: { color: Colors.dark.textSecondary, fontSize: 13, marginTop: 2 },
  rowActions: { flexDirection: 'row', alignItems: 'center' },
  iconBtn: { width: 34, height: 34, alignItems: 'center', justifyContent: 'center' },
  empty: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 32 },
  emptyText: { color: Colors.dark.textSecondary, fontSize: 15, textAlign: 'center', marginTop: 10 },
});
