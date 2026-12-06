import React, { useCallback, useState } from 'react';
import { FlatList, Pressable, StyleSheet, Text, View } from 'react-native';
import { useFocusEffect } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import Colors from '@/constants/Colors';
import { t } from '@/i18n';
import { useSettings } from '@/contexts/SettingsContext';
import { ScreenBackground } from '@/components/ScreenBackground';
import { getTopTracks, type TopTrack } from '@/lib/stats';
import { usePlayer } from '@/contexts/PlayerContext';
import type { Track } from '@/types';

type Period = '7d' | '30d' | '1y';

export default function StatsScreen() {
  const { language } = useSettings();
  const { playTrack } = usePlayer();
  const [period, setPeriod] = useState<Period>('7d');
  const [items, setItems] = useState<TopTrack[]>([]);

  const load = useCallback(async () => {
    const data = await getTopTracks(period, 30);
    setItems(data);
  }, [period]);

  useFocusEffect(
    useCallback(() => {
      void load();
      void language;
    }, [load, language])
  );

  const periods: { key: Period; label: string }[] = [
    { key: '7d', label: t('stats.period7d') },
    { key: '30d', label: t('stats.period30d') },
    { key: '1y', label: t('stats.period1y') },
  ];

  const playTop = (item: TopTrack) => {
    const track: Track = {
      id: item.trackId,
      uri: item.uri,
      title: item.trackTitle,
      artist: item.artist,
      duration: 0,
    };
    void playTrack(track, [track]);
  };

  return (
    <ScreenBackground>
      <View style={styles.container}>
        <View style={styles.segment}>
          {periods.map((p) => {
            const active = p.key === period;
            return (
              <Pressable
                key={p.key}
                onPress={() => setPeriod(p.key)}
                style={[styles.segmentBtn, active && styles.segmentBtnActive]}
                accessibilityRole="button"
                accessibilityState={{ selected: active }}>
                <Text style={[styles.segmentText, active && styles.segmentTextActive]}>{p.label}</Text>
              </Pressable>
            );
          })}
        </View>

        {items.length === 0 ? (
          <View style={styles.empty}>
            <Ionicons name="bar-chart-outline" size={40} color={Colors.dark.textSecondary} />
            <Text style={styles.emptyTitle}>{t('stats.emptyTitle')}</Text>
            <Text style={styles.emptyBody}>{t('stats.emptyBody')}</Text>
          </View>
        ) : (
          <FlatList
            data={items}
            keyExtractor={(item, idx) => `${item.trackId}-${idx}`}
            contentContainerStyle={styles.list}
            renderItem={({ item, index }) => (
              <Pressable style={styles.row} onPress={() => playTop(item)} accessibilityRole="button">
                <View style={styles.rank}>
                  <Text style={styles.rankText}>{index + 1}</Text>
                </View>
                <View style={styles.rowText}>
                  <Text style={styles.title} numberOfLines={1}>{item.trackTitle}</Text>
                  <Text style={styles.artist} numberOfLines={1}>{item.artist}</Text>
                </View>
                <Text style={styles.count}>{t('stats.plays', { count: item.count })}</Text>
              </Pressable>
            )}
          />
        )}
      </View>
    </ScreenBackground>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  segment: {
    flexDirection: 'row',
    margin: 16,
    backgroundColor: 'rgba(20,20,24,0.85)',
    borderRadius: 10,
    padding: 4,
    borderWidth: 1,
    borderColor: Colors.dark.border,
  },
  segmentBtn: { flex: 1, paddingVertical: 8, borderRadius: 8, alignItems: 'center' },
  segmentBtnActive: { backgroundColor: Colors.dark.surfaceElevated },
  segmentText: { color: Colors.dark.textSecondary, fontSize: 13, fontWeight: '500' },
  segmentTextActive: { color: Colors.dark.text },
  list: { paddingHorizontal: 16, paddingBottom: 100 },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: Colors.dark.border,
  },
  rank: {
    width: 28, height: 28, borderRadius: 14, backgroundColor: Colors.dark.surfaceElevated,
    alignItems: 'center', justifyContent: 'center', marginRight: 12,
  },
  rankText: { color: Colors.dark.text, fontSize: 13, fontWeight: '600' },
  rowText: { flex: 1, marginRight: 8 },
  title: { color: Colors.dark.text, fontSize: 15, fontWeight: '500' },
  artist: { color: Colors.dark.textSecondary, fontSize: 13, marginTop: 2 },
  count: { color: Colors.dark.textSecondary, fontSize: 12 },
  empty: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 32 },
  emptyTitle: { color: Colors.dark.text, fontSize: 18, fontWeight: '600', marginTop: 12, textAlign: 'center' },
  emptyBody: { color: Colors.dark.textSecondary, fontSize: 14, marginTop: 8, textAlign: 'center', lineHeight: 20 },
});
