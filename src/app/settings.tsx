import { router, Stack } from 'expo-router';
import { ActivityIndicator, Alert, Platform, Pressable, ScrollView, StyleSheet, Switch, Text, View } from 'react-native';

import AppIcon from '@/components/AppIcon';
import { Colors, ui } from '@/constants/styles';
import { usePreferences } from '@/context/preferences';
import type { ReportPeriod } from '@/models/Preferences';

const reportPeriods: { value: ReportPeriod; label: string }[] = [
  { value: 'month', label: 'This month' },
  { value: 'all', label: 'All time' },
];

function SwitchRow({ label, description, value, disabled, onChange, divider }: {
  label: string;
  description: string;
  value: boolean;
  disabled: boolean;
  onChange: (value: boolean) => void;
  divider?: boolean;
}) {
  return (
    <View style={[styles.row, divider && styles.divider]}>
      <View style={styles.rowText}>
        <Text style={styles.value}>{label}</Text>
        <Text style={styles.description}>{description}</Text>
      </View>
      <Switch
        accessibilityLabel={label}
        value={value}
        disabled={disabled}
        onValueChange={onChange}
        trackColor={{ false: Colors.border, true: Colors.accent }}
        thumbColor={Colors.surface}
        ios_backgroundColor={Colors.border}
      />
    </View>
  );
}

export default function SettingsScreen() {
  const { preferences, isLoading, isSaving, error, updatePreference, resetPreferences, reloadPreferences } = usePreferences();
  const disabled = isLoading;

  function confirmReset() {
    if (Platform.OS === 'web') {
      if (window.confirm('Reset preferences? Your preferences will go back to their default values.')) void resetPreferences();
      return;
    }
    Alert.alert('Reset preferences?', 'Your preferences will go back to their default values.', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Reset', style: 'destructive', onPress: () => { void resetPreferences(); } },
    ]);
  }

  return (
    <>
      <Stack.Screen options={{ headerShown: true, title: 'Settings' }} />
      <ScrollView style={ui.container} contentContainerStyle={[ui.content, styles.content]}>
        <Text style={ui.title}>Settings</Text>
        <Text style={ui.subtitle}>Manage your app preferences. They are saved on this device.</Text>

        {isLoading ? (
          <View style={[ui.iconRow, styles.status]}>
            <ActivityIndicator color={Colors.accent} />
            <Text style={ui.subtitle}>Loading your preferences…</Text>
          </View>
        ) : null}
        {error ? (
          <View style={[ui.card, styles.errorCard]}>
            <Text style={ui.error}>{error}</Text>
            <Pressable accessibilityRole="button" onPress={reloadPreferences} style={ui.linkButton}>
              <Text style={ui.link}>Try again</Text>
            </Pressable>
          </View>
        ) : null}

        <View style={[ui.iconRow, styles.heading]}><AppIcon name="settings" size={18} /><Text style={ui.sectionTitle}>Preferences</Text></View>
        <View style={[ui.card, styles.group]}>
          <SwitchRow
            label="Budget alerts"
            description="Show a warning when spending goes over a budget."
            value={preferences.budgetAlerts}
            disabled={disabled}
            onChange={(value) => { void updatePreference('budgetAlerts', value); }}
          />
          <SwitchRow
            label="Show decimals"
            description="Show amounts with piastres, for example 1,250.50 EGP."
            value={preferences.showDecimals}
            disabled={disabled}
            onChange={(value) => { void updatePreference('showDecimals', value); }}
            divider
          />
          <View style={[styles.settingRow, styles.divider]}>
            <Text style={styles.value}>Default report period</Text>
            <Text style={styles.description}>The period Reports shows when you open it.</Text>
            <View accessibilityRole="radiogroup" style={styles.segment}>
              {reportPeriods.map((period) => {
                const selected = preferences.defaultReportPeriod === period.value;
                return (
                  <Pressable
                    key={period.value}
                    accessibilityRole="radio"
                    accessibilityState={{ selected, disabled }}
                    disabled={disabled}
                    onPress={() => { void updatePreference('defaultReportPeriod', period.value); }}
                    style={({ pressed }) => [styles.segmentButton, selected && styles.segmentSelected, pressed && ui.pressed]}>
                    <Text style={[styles.segmentText, selected && styles.segmentTextSelected]}>{period.label}</Text>
                  </Pressable>
                );
              })}
            </View>
          </View>
          <View style={[styles.settingRow, styles.divider]}>
            <Text style={styles.value}>Currency</Text>
            <Text style={styles.description}>EGP - Egyptian Pound</Text>
          </View>
          <View style={[styles.settingRow, styles.divider]}>
            <Text style={styles.value}>Language</Text>
            <Text style={styles.description}>English</Text>
          </View>
        </View>
        <Text accessibilityLiveRegion="polite" style={ui.hint}>{isSaving ? 'Saving…' : 'Changes are saved automatically.'}</Text>
        <Pressable accessibilityRole="button" disabled={disabled || isSaving} onPress={confirmReset} style={({ pressed }) => [ui.secondaryButton, (pressed || disabled || isSaving) && ui.pressed]}>
          <Text style={ui.link}>Reset to defaults</Text>
        </Pressable>

        <View style={[ui.iconRow, styles.heading]}><AppIcon name="appearance" size={18} /><Text style={ui.sectionTitle}>Appearance</Text></View>
        <View style={[ui.card, styles.settingRow]}>
          <Text style={styles.value}>Theme</Text>
          <Text style={styles.description}>Light</Text>
        </View>
        <View style={[ui.iconRow, styles.heading]}><AppIcon name="help" size={18} /><Text style={ui.sectionTitle}>Help</Text></View>
        <Pressable accessibilityRole="button" onPress={() => router.push('/financial-tips')} style={({ pressed }) => [ui.card, styles.row, pressed && ui.pressed]}>
          <View style={styles.rowText}>
            <Text style={styles.value}>Financial Tips</Text>
            <Text style={styles.description}>Learn about budgeting, saving and everyday spending.</Text>
          </View>
          <AppIcon name="forward" size={18} />
        </Pressable>
        <Pressable accessibilityRole="button" onPress={() => router.push('/help')} style={({ pressed }) => [ui.card, styles.row, pressed && ui.pressed]}>
          <View style={styles.rowText}>
            <Text style={styles.value}>Help & Support</Text>
            <Text style={styles.description}>Learn how to use the app and find quick answers.</Text>
          </View>
          <AppIcon name="forward" size={18} />
        </Pressable>
        <View style={[ui.iconRow, styles.heading]}><AppIcon name="info" size={18} /><Text style={ui.sectionTitle}>About</Text></View>
        <Pressable accessibilityRole="button" onPress={() => router.push('/about')} style={({ pressed }) => [ui.card, styles.row, pressed && ui.pressed]}>
          <View style={styles.rowText}>
            <Text style={styles.value}>About SmartExpenseTracker</Text>
            <Text style={styles.description}>App information, features and project details.</Text>
          </View>
          <AppIcon name="forward" size={18} />
        </Pressable>
      </ScrollView>
    </>
  );
}

const styles = StyleSheet.create({
  content: { gap: 12 },
  heading: { marginTop: 12, marginBottom: 2 },
  status: { marginTop: 4 },
  errorCard: { gap: 4 },
  group: { paddingVertical: 4 },
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 16 },
  rowText: { flex: 1, paddingVertical: 16 },
  settingRow: { paddingVertical: 16, gap: 6 },
  divider: { borderTopWidth: 1, borderTopColor: Colors.border },
  description: { ...ui.subtitle, fontSize: 14, lineHeight: 21 },
  value: { fontSize: 16, fontWeight: '600', color: Colors.text },
  segment: { flexDirection: 'row', gap: 8, marginTop: 8 },
  segmentButton: { flex: 1, minHeight: 44, alignItems: 'center', justifyContent: 'center', borderRadius: 8, borderWidth: 1, borderColor: Colors.border, backgroundColor: Colors.surface },
  segmentSelected: { borderColor: Colors.accent, backgroundColor: Colors.accentLight },
  segmentText: { fontSize: 15, fontWeight: '600', color: Colors.secondary },
  segmentTextSelected: { color: Colors.accent },
});
