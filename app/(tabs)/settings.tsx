import React from 'react';
import { Pressable, ScrollView, StyleSheet, Switch, Text, View } from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import { Ionicons } from '@expo/vector-icons';
import Colors from '@/constants/Colors';
import { t } from '@/i18n';
import { useSettings } from '@/contexts/SettingsContext';
import { ScreenBackground } from '@/components/ScreenBackground';
import type { AppLanguage } from '@/types';

function OptionRow({
  label,
  selected,
  onPress,
}: {
  label: string;
  selected: boolean;
  onPress: () => void;
}) {
  return (
    <Pressable style={styles.optionRow} onPress={onPress} accessibilityRole="button" accessibilityState={{ selected }}>
      <Text style={styles.optionLabel}>{label}</Text>
      {selected ? <Ionicons name="checkmark" size={20} color={Colors.dark.accent} /> : null}
    </Pressable>
  );
}

export default function SettingsScreen() {
  const { language, setLanguage, theme, setBackgroundPhoto, setBlurEnabled } = useSettings();

  const pickPhoto = async () => {
    const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!perm.granted) return;
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsEditing: true,
      quality: 0.9,
    });
    if (!result.canceled && result.assets?.[0]?.uri) {
      setBackgroundPhoto(result.assets[0].uri);
    }
  };

  const languages: { key: AppLanguage; label: string }[] = [
    { key: 'en', label: t('settings.languageEn') },
    { key: 'id', label: t('settings.languageId') },
  ];

  return (
    <ScreenBackground>
      <ScrollView style={styles.container} contentContainerStyle={styles.content}>
        <Text style={styles.sectionTitle}>{t('settings.language')}</Text>
        <View style={styles.card}>
          {languages.map((l, i) => (
            <View key={l.key}>
              <OptionRow label={l.label} selected={language === l.key} onPress={() => setLanguage(l.key)} />
              {i < languages.length - 1 ? <View style={styles.divider} /> : null}
            </View>
          ))}
        </View>

        <Text style={styles.sectionTitle}>{t('settings.theme')}</Text>
        <View style={styles.card}>
          <View style={styles.rowBetween}>
            <View style={{ flex: 1 }}>
              <Text style={styles.rowLabel}>{t('settings.themePhoto')}</Text>
              <Text style={styles.rowHint} numberOfLines={1}>
                {theme.backgroundPhotoUri ? (language === 'id' ? 'Foto dipilih' : 'Photo selected') : (language === 'id' ? 'Belum ada foto' : 'No photo selected')}
              </Text>
            </View>
          </View>
          <View style={styles.buttonRow}>
            <Pressable style={styles.smallBtn} onPress={() => void pickPhoto()} accessibilityRole="button">
              <Ionicons name="image-outline" size={16} color={Colors.dark.text} />
              <Text style={styles.smallBtnText}>{t('settings.choosePhoto')}</Text>
            </Pressable>
            {theme.backgroundPhotoUri ? (
              <Pressable style={styles.smallBtn} onPress={() => setBackgroundPhoto(null)} accessibilityRole="button">
                <Ionicons name="trash-outline" size={16} color={Colors.dark.textSecondary} />
                <Text style={[styles.smallBtnText, { color: Colors.dark.textSecondary }]}>{t('settings.removePhoto')}</Text>
              </Pressable>
            ) : null}
          </View>
          <View style={styles.divider} />
          <View style={styles.rowBetween}>
            <View>
              <Text style={styles.rowLabel}>{t('settings.blur')}</Text>
              <Text style={styles.rowHint}>{theme.blurEnabled ? t('settings.blurOn') : t('settings.blurOff')}</Text>
            </View>
            <Switch
              value={theme.blurEnabled}
              onValueChange={setBlurEnabled}
              trackColor={{ false: Colors.dark.border, true: '#52525B' }}
              thumbColor={theme.blurEnabled ? Colors.dark.accent : '#D4D4D8'}
              disabled={!theme.backgroundPhotoUri}
            />
          </View>
        </View>

        <Text style={styles.sectionTitle}>{t('settings.about')}</Text>
        <View style={styles.card}>
          <Text style={styles.aboutText}>{t('settings.aboutBody')}</Text>
        </View>

        <View style={{ height: 120 }} />
      </ScrollView>
    </ScreenBackground>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  content: { padding: 16 },
  sectionTitle: {
    color: Colors.dark.textSecondary,
    fontSize: 13,
    fontWeight: '600',
    textTransform: 'uppercase',
    letterSpacing: 0.6,
    marginTop: 8,
    marginBottom: 8,
    marginLeft: 4,
  },
  card: {
    backgroundColor: 'rgba(20,20,24,0.85)',
    borderWidth: 1,
    borderColor: Colors.dark.border,
    borderRadius: 12,
    padding: 14,
    marginBottom: 8,
  },
  optionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 10,
  },
  optionLabel: { color: Colors.dark.text, fontSize: 15 },
  divider: { height: StyleSheet.hairlineWidth, backgroundColor: Colors.dark.border, marginVertical: 4 },
  rowBetween: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingVertical: 6 },
  rowLabel: { color: Colors.dark.text, fontSize: 15, fontWeight: '500' },
  rowHint: { color: Colors.dark.textSecondary, fontSize: 13, marginTop: 2 },
  buttonRow: { flexDirection: 'row', gap: 10, marginTop: 10, marginBottom: 6, flexWrap: 'wrap' },
  smallBtn: {
    flexDirection: 'row', alignItems: 'center', gap: 6,
    paddingHorizontal: 12, paddingVertical: 8, borderRadius: 8,
    backgroundColor: Colors.dark.surfaceElevated, borderWidth: 1, borderColor: Colors.dark.border,
  },
  smallBtnText: { color: Colors.dark.text, fontSize: 13, fontWeight: '500' },
  aboutText: { color: Colors.dark.textSecondary, fontSize: 14, lineHeight: 20 },
});
