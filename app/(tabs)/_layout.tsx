import React from 'react';
import { Tabs } from 'expo-router';
import { View, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import Colors from '@/constants/Colors';
import { t } from '@/i18n';
import { useSettings } from '@/contexts/SettingsContext';
import { MiniPlayer } from '@/components/player/MiniPlayer';

export default function TabLayout() {
  useSettings(); // subscribe so tab labels update when language changes

  return (
    <View style={styles.container}>
      <Tabs
        screenOptions={{
          headerStyle: { backgroundColor: Colors.dark.background },
          headerTitleStyle: { color: Colors.dark.text, fontWeight: '600' },
          headerShadowVisible: false,
          tabBarStyle: {
            backgroundColor: Colors.dark.surface,
            borderTopColor: Colors.dark.border,
            height: 58,
            paddingBottom: 6,
            paddingTop: 6,
          },
          tabBarActiveTintColor: Colors.dark.tint,
          tabBarInactiveTintColor: Colors.dark.tabIconDefault,
          tabBarLabelStyle: { fontSize: 11 },
        }}>
        <Tabs.Screen
          name="index"
          options={{
            title: t('tabs.library'),
            tabBarIcon: ({ color, size }) => (
              <Ionicons name="musical-notes-outline" size={size} color={color as string} />
            ),
          }}
        />
        <Tabs.Screen
          name="playlists"
          options={{
            title: t('tabs.playlists'),
            tabBarIcon: ({ color, size }) => <Ionicons name="list-outline" size={size} color={color as string} />,
          }}
        />
        <Tabs.Screen
          name="stats"
          options={{
            title: t('tabs.stats'),
            tabBarIcon: ({ color, size }) => <Ionicons name="bar-chart-outline" size={size} color={color as string} />,
          }}
        />
        <Tabs.Screen
          name="settings"
          options={{
            title: t('tabs.settings'),
            tabBarIcon: ({ color, size }) => <Ionicons name="settings-outline" size={size} color={color as string} />,
          }}
        />
      </Tabs>
      <MiniPlayer />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.dark.background,
  },
});
