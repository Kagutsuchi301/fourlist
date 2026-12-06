import React, { useCallback, useState } from 'react';
import { Alert, FlatList, Modal, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import * as DocumentPicker from 'expo-document-picker';
import * as FileSystem from 'expo-file-system/legacy';
import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect, useRouter } from 'expo-router';
import Colors from '@/constants/Colors';
import { t } from '@/i18n';
import { useSettings } from '@/contexts/SettingsContext';
import { ScreenBackground } from '@/components/ScreenBackground';
import { loadPlaylists, savePlaylists } from '@/lib/storage';
import { parseM3U } from '@/lib/playlist';
import type { Playlist } from '@/types';

export default function PlaylistsScreen() {
  const { language } = useSettings();
  const router = useRouter();
  const [playlists, setPlaylists] = useState<Playlist[]>([]);
  const [modalVisible, setModalVisible] = useState(false);
  const [name, setName] = useState('');

  const refresh = useCallback(async () => {
    const data = await loadPlaylists();
    setPlaylists(data);
  }, []);

  useFocusEffect(
    useCallback(() => {
      void refresh();
      void language;
    }, [refresh, language])
  );

  const createPlaylist = async () => {
    const trimmed = name.trim() || (language === 'id' ? 'Playlist baru' : 'New playlist');
    const playlist: Playlist = {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
      name: trimmed,
      createdAt: Date.now(),
      trackUris: [],
      tracks: [],
      source: 'local',
    };
    const next = [playlist, ...playlists];
    setPlaylists(next);
    await savePlaylists(next);
    setName('');
    setModalVisible(false);
  };

  const importM3U = async () => {
    try {
      const result = await DocumentPicker.getDocumentAsync({
        type: ['audio/x-mpegurl', 'application/vnd.apple.mpegurl', 'text/plain', '*/*'],
        copyToCacheDirectory: true,
        multiple: false,
      });
      if (result.canceled || !result.assets?.[0]) return;
      const asset = result.assets[0];
      const content = await FileSystem.readAsStringAsync(asset.uri);
      const baseName = asset.name?.replace(/\.(m3u8?|txt)$/i, '') || (language === 'id' ? 'Playlist impor' : 'Imported playlist');
      const playlist = parseM3U(content, baseName);
      const next = [playlist, ...playlists];
      setPlaylists(next);
      await savePlaylists(next);
      Alert.alert(t('playlists.import'), t('playlists.imported'));
    } catch {
      Alert.alert(t('common.error'), '');
    }
  };

  const openPlaylist = (playlist: Playlist) => {
    router.push({ pathname: '/playlist/[id]', params: { id: playlist.id } });
  };

  const deletePlaylist = (id: string) => {
    Alert.alert(
      t('playlists.title'),
      language === 'id' ? 'Hapus playlist ini?' : 'Delete this playlist?',
      [
        { text: t('playlists.cancel'), style: 'cancel' },
        {
          text: 'OK',
          style: 'destructive',
          onPress: async () => {
            const next = playlists.filter((p) => p.id !== id);
            setPlaylists(next);
            await savePlaylists(next);
          },
        },
      ]
    );
  };

  return (
    <ScreenBackground>
      <View style={styles.container}>
        <View style={styles.actions}>
          <Pressable style={styles.actionButton} onPress={() => setModalVisible(true)} accessibilityRole="button">
            <Ionicons name="add" size={18} color={Colors.dark.background} />
            <Text style={styles.actionText}>{t('playlists.create')}</Text>
          </Pressable>
          <Pressable style={styles.actionButtonSecondary} onPress={() => void importM3U()} accessibilityRole="button">
            <Ionicons name="download-outline" size={18} color={Colors.dark.text} />
            <Text style={styles.actionTextSecondary}>{t('playlists.import')}</Text>
          </Pressable>
        </View>

        {playlists.length === 0 ? (
          <View style={styles.empty}>
            <Ionicons name="list-outline" size={40} color={Colors.dark.textSecondary} />
            <Text style={styles.emptyTitle}>{t('playlists.emptyTitle')}</Text>
            <Text style={styles.emptyBody}>{t('playlists.emptyBody')}</Text>
          </View>
        ) : (
          <FlatList
            data={playlists}
            keyExtractor={(item) => item.id}
            contentContainerStyle={styles.list}
            renderItem={({ item }) => (
              <Pressable style={styles.card} onPress={() => openPlaylist(item)} onLongPress={() => deletePlaylist(item.id)} accessibilityRole="button">
                <View style={styles.cardIcon}>
                  <Ionicons name="musical-notes" size={20} color={Colors.dark.textSecondary} />
                </View>
                <View style={styles.cardText}>
                  <Text style={styles.cardTitle} numberOfLines={1}>{item.name}</Text>
                  <Text style={styles.cardMeta}>{t('playlists.tracksCount', { count: item.tracks.length })}</Text>
                </View>
                <Ionicons name="chevron-forward" size={18} color={Colors.dark.tabIconDefault} />
              </Pressable>
            )}
          />
        )}

        <Modal visible={modalVisible} transparent animationType="fade" onRequestClose={() => setModalVisible(false)}>
          <View style={styles.modalBackdrop}>
            <View style={styles.modalCard}>
              <Text style={styles.modalTitle}>{t('playlists.createPromptTitle')}</Text>
              <TextInput
                value={name}
                onChangeText={setName}
                placeholder={t('playlists.createPromptPlaceholder')}
                placeholderTextColor={Colors.dark.tabIconDefault}
                style={styles.input}
                autoFocus
              />
              <View style={styles.modalActions}>
                <Pressable style={styles.modalBtn} onPress={() => setModalVisible(false)}>
                  <Text style={styles.modalBtnText}>{t('playlists.cancel')}</Text>
                </Pressable>
                <Pressable style={[styles.modalBtn, styles.modalBtnPrimary]} onPress={() => void createPlaylist()}>
                  <Text style={styles.modalBtnTextPrimary}>{t('playlists.createAction')}</Text>
                </Pressable>
              </View>
            </View>
          </View>
        </Modal>
      </View>
    </ScreenBackground>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  actions: {
    flexDirection: 'row',
    gap: 10,
    padding: 16,
  },
  actionButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: Colors.dark.accent,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 10,
  },
  actionText: { color: Colors.dark.background, fontWeight: '600', fontSize: 14 },
  actionButtonSecondary: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: Colors.dark.surfaceElevated,
    borderWidth: 1,
    borderColor: Colors.dark.border,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 10,
  },
  actionTextSecondary: { color: Colors.dark.text, fontWeight: '500', fontSize: 14 },
  list: { paddingHorizontal: 16, paddingBottom: 100 },
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(20,20,24,0.85)',
    borderWidth: 1,
    borderColor: Colors.dark.border,
    borderRadius: 12,
    padding: 14,
    marginBottom: 10,
  },
  cardIcon: {
    width: 40, height: 40, borderRadius: 10, backgroundColor: Colors.dark.surfaceElevated,
    alignItems: 'center', justifyContent: 'center', marginRight: 12,
  },
  cardText: { flex: 1 },
  cardTitle: { color: Colors.dark.text, fontSize: 15, fontWeight: '600' },
  cardMeta: { color: Colors.dark.textSecondary, fontSize: 13, marginTop: 2 },
  empty: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 32 },
  emptyTitle: { color: Colors.dark.text, fontSize: 18, fontWeight: '600', marginTop: 12, textAlign: 'center' },
  emptyBody: { color: Colors.dark.textSecondary, fontSize: 14, marginTop: 8, textAlign: 'center', lineHeight: 20 },
  modalBackdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.6)', alignItems: 'center', justifyContent: 'center', padding: 24 },
  modalCard: { width: '100%', backgroundColor: Colors.dark.surface, borderRadius: 14, padding: 18, borderWidth: 1, borderColor: Colors.dark.border },
  modalTitle: { color: Colors.dark.text, fontSize: 17, fontWeight: '600', marginBottom: 12 },
  input: { backgroundColor: Colors.dark.surfaceElevated, color: Colors.dark.text, borderRadius: 10, paddingHorizontal: 12, paddingVertical: 10, borderWidth: 1, borderColor: Colors.dark.border },
  modalActions: { flexDirection: 'row', justifyContent: 'flex-end', gap: 10, marginTop: 14 },
  modalBtn: { paddingHorizontal: 14, paddingVertical: 10, borderRadius: 8 },
  modalBtnPrimary: { backgroundColor: Colors.dark.accent },
  modalBtnText: { color: Colors.dark.textSecondary, fontWeight: '500' },
  modalBtnTextPrimary: { color: Colors.dark.background, fontWeight: '600' },
});
