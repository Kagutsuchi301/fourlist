import React, { useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, Alert, FlatList, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { Stack, useLocalSearchParams, useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import * as MediaLibrary from 'expo-media-library';
import Colors from '@/constants/Colors';
import { t } from '@/i18n';
import { useSettings } from '@/contexts/SettingsContext';
import { ScreenBackground } from '@/components/ScreenBackground';
import { fetchDeviceTracks } from '@/lib/library';
import { loadPlaylists, savePlaylists } from '@/lib/storage';
import type { Track } from '@/types';

export default function PlaylistAddTracksScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { language } = useSettings();
  const [permission, requestPermission] = MediaLibrary.usePermissions();
  const [tracks, setTracks] = useState<Track[]>([]);
  const [loading, setLoading] = useState(false);
  const [query, setQuery] = useState('');
  const [selected, setSelected] = useState<Record<string, Track>>({});

  useEffect(() => {
    let cancelled = false;
    async function load() {
      if (!permission?.granted) return;
      setLoading(true);
      try {
        const data = await fetchDeviceTracks();
        if (!cancelled) setTracks(data);
      } catch {
        if (!cancelled) setTracks([]);
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    void load();
    void language;
    return () => {
      cancelled = true;
    };
  }, [permission?.granted, language]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return tracks;
    return tracks.filter((tr) => tr.title.toLowerCase().includes(q) || tr.artist.toLowerCase().includes(q));
  }, [tracks, query]);

  const toggle = (track: Track) => {
    setSelected((prev) => {
      const key = track.id + '|' + track.uri;
      const next = { ...prev };
      if (next[key]) delete next[key];
      else next[key] = track;
      return next;
    });
  };

  const addSelected = async () => {
    const toAdd = Object.values(selected);
    if (toAdd.length === 0 || !id) {
      router.back();
      return;
    }
    try {
      const all = await loadPlaylists();
      const idx = all.findIndex((p) => p.id === id);
      if (idx === -1) {
        router.back();
        return;
      }
      const playlist = all[idx];
      const existing = new Set(playlist.tracks.map((t) => t.id + '|' + t.uri));
      const mergedTracks = [...playlist.tracks];
      for (const tr of toAdd) {
        const key = tr.id + '|' + tr.uri;
        if (!existing.has(key)) {
          existing.add(key);
          mergedTracks.push(tr);
        }
      }
      const updated = { ...playlist, tracks: mergedTracks, trackUris: mergedTracks.map((t) => t.uri) };
      all[idx] = updated;
      await savePlaylists(all);
      Alert.alert(t('playlistDetail.addSongs'), t('playlistDetail.added'));
      router.back();
    } catch {
      Alert.alert(t('common.error'), '');
    }
  };

  const selectedCount = Object.keys(selected).length;

  return (
    <ScreenBackground>
      <Stack.Screen
        options={{
          title: t('playlistDetail.selectSongs'),
          headerStyle: { backgroundColor: Colors.dark.background },
          headerTintColor: Colors.dark.text,
          headerShadowVisible: false,
          headerRight: () => (
            <Pressable onPress={() => void addSelected()} accessibilityRole="button">
              <Text style={{ color: Colors.dark.accent, fontWeight: '600' }}>{t('playlistDetail.done')}</Text>
            </Pressable>
          ),
        }}
      />
      <View style={[styles.container, { paddingBottom: insets.bottom + 8 }]}>
        {!permission ? (
          <View style={styles.center}><ActivityIndicator color={Colors.dark.accent} /></View>
        ) : !permission.granted ? (
          <View style={styles.centerPad}>
            <Text style={styles.emptyTitle}>{t('library.emptyTitle')}</Text>
            <Pressable style={styles.primaryButton} onPress={() => void requestPermission()}>
              <Text style={styles.primaryButtonText}>{t('library.grantAccess')}</Text>
            </Pressable>
          </View>
        ) : (
          <>
            <View style={styles.searchWrap}>
              <Ionicons name="search" size={18} color={Colors.dark.textSecondary} />
              <TextInput
                value={query}
                onChangeText={setQuery}
                placeholder={t('playlistDetail.searchSongs')}
                placeholderTextColor={Colors.dark.tabIconDefault}
                style={styles.searchInput}
              />
            </View>
            <Text style={styles.countText}>{t('playlistDetail.selectedCount', { count: selectedCount })}</Text>
            {loading ? (
              <View style={styles.center}><ActivityIndicator color={Colors.dark.accent} /></View>
            ) : filtered.length === 0 ? (
              <View style={styles.centerPad}><Text style={styles.emptyBody}>{t('playlistDetail.noSongs')}</Text></View>
            ) : (
              <FlatList
                data={filtered}
                keyExtractor={(item) => item.id + '|' + item.uri}
                contentContainerStyle={styles.list}
                renderItem={({ item }) => {
                  const key = item.id + '|' + item.uri;
                  const isSel = Boolean(selected[key]);
                  return (
                    <Pressable style={styles.row} onPress={() => toggle(item)} accessibilityRole="button">
                      <View style={[styles.check, isSel && styles.checkSel]}>
                        {isSel ? <Ionicons name="checkmark" size={14} color={Colors.dark.background} /> : null}
                      </View>
                      <View style={styles.rowText}>
                        <Text style={styles.rowTitle} numberOfLines={1}>{item.title}</Text>
                        <Text style={styles.rowArtist} numberOfLines={1}>{item.artist}</Text>
                      </View>
                    </Pressable>
                  );
                }}
              />
            )}
          </>
        )}
      </View>
    </ScreenBackground>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  centerPad: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 32 },
  searchWrap: {
    flexDirection: 'row', alignItems: 'center', margin: 16, marginBottom: 6,
    paddingHorizontal: 12, height: 44, borderRadius: 12,
    backgroundColor: 'rgba(20,20,24,0.85)', borderWidth: 1, borderColor: Colors.dark.border, gap: 8,
  },
  searchInput: { flex: 1, color: Colors.dark.text, fontSize: 15 },
  countText: { color: Colors.dark.textSecondary, fontSize: 13, marginHorizontal: 16, marginBottom: 8 },
  list: { paddingHorizontal: 16, paddingBottom: 40 },
  row: { flexDirection: 'row', alignItems: 'center', paddingVertical: 10, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: Colors.dark.border },
  check: { width: 22, height: 22, borderRadius: 6, borderWidth: 1.5, borderColor: Colors.dark.textSecondary, alignItems: 'center', justifyContent: 'center', marginRight: 12 },
  checkSel: { backgroundColor: Colors.dark.accent, borderColor: Colors.dark.accent },
  rowText: { flex: 1 },
  rowTitle: { color: Colors.dark.text, fontSize: 15, fontWeight: '500' },
  rowArtist: { color: Colors.dark.textSecondary, fontSize: 13, marginTop: 2 },
  emptyTitle: { color: Colors.dark.text, fontSize: 18, fontWeight: '600', textAlign: 'center' },
  emptyBody: { color: Colors.dark.textSecondary, fontSize: 14, textAlign: 'center' },
  primaryButton: { marginTop: 20, backgroundColor: Colors.dark.accent, paddingHorizontal: 18, paddingVertical: 12, borderRadius: 10 },
  primaryButtonText: { color: Colors.dark.background, fontSize: 15, fontWeight: '600' },
});
