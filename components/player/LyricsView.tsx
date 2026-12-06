import React, { useEffect, useMemo, useRef } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import Animated, { useAnimatedStyle, withTiming } from 'react-native-reanimated';
import Colors from '@/constants/Colors';
import type { LrcLine } from '@/types';
import { getActiveLyricIndex } from '@/lib/lrc';
import { t } from '@/i18n';

type Props = {
  lines: LrcLine[];
  positionMillis: number;
};

function LyricLine({ line, active, passed }: { line: LrcLine; active: boolean; passed: boolean }) {
  const style = useAnimatedStyle(() => {
    return {
      opacity: withTiming(active ? 1 : passed ? 0.45 : 0.35, { duration: 280 }),
      transform: [{ scale: withTiming(active ? 1.02 : 1, { duration: 280 }) }],
    };
  }, [active, passed]);

  return (
    <Animated.Text
      style={[
        styles.line,
        active ? styles.lineActive : null,
        style,
      ]}>
      {line.text || '♪'}
    </Animated.Text>
  );
}

export function LyricsView({ lines, positionMillis }: Props) {
  const scrollRef = useRef<ScrollView>(null);
  const activeIndex = useMemo(
    () => getActiveLyricIndex(lines, positionMillis / 1000),
    [lines, positionMillis]
  );

  useEffect(() => {
    if (activeIndex >= 0 && scrollRef.current) {
      const y = Math.max(0, activeIndex * 44 - 120);
      (scrollRef.current as any).scrollTo({ y, animated: true });
    }
  }, [activeIndex]);

  if (lines.length === 0) {
    return (
      <View style={styles.empty}>
        <Text style={styles.emptyTitle}>{t('player.noLyricsTitle')}</Text>
        <Text style={styles.emptyBody}>{t('player.noLyricsBody')}</Text>
      </View>
    );
  }

  return (
    <ScrollView
      ref={scrollRef as any}
      style={styles.scroll}
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}>
      {lines.map((line, i) => (
        <LyricLine
          key={`${line.time}-${i}`}
          line={line}
          active={i === activeIndex}
          passed={i < activeIndex}
        />
      ))}
      <View style={{ height: 160 }} />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  scroll: {
    flex: 1,
  },
  content: {
    paddingHorizontal: 24,
    paddingTop: 24,
  },
  line: {
    fontSize: 18,
    lineHeight: 28,
    color: Colors.dark.textSecondary,
    marginBottom: 16,
  },
  lineActive: {
    color: Colors.dark.text,
    fontWeight: '600',
  },
  empty: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 32,
  },
  emptyTitle: {
    color: Colors.dark.text,
    fontSize: 16,
    fontWeight: '600',
    textAlign: 'center',
    marginBottom: 8,
  },
  emptyBody: {
    color: Colors.dark.textSecondary,
    fontSize: 14,
    lineHeight: 20,
    textAlign: 'center',
  },
});
