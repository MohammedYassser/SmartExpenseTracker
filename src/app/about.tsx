import Constants from 'expo-constants';
import { router, Stack } from 'expo-router';
import { Image, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import AppIcon from '@/components/AppIcon';
import { Colors, ui } from '@/constants/styles';
import { useDeviceInformationViewModel } from '@/features/about/viewmodels/useDeviceInformationViewModel';

const features = [
  { title: 'Secure account', description: 'Sign up, log in and stay signed in securely. Your data is linked to your account only.', icon: 'profile' },
  { title: 'Dashboard', description: 'Your balance, income, expenses and latest transactions at a glance.', icon: 'wallet' },
  { title: 'Transaction management', description: 'Add, edit, search and delete income and expenses, saved to your account.', icon: 'transactions' },
  { title: 'Categories and budgets', description: 'Use predefined or custom categories and set a monthly budget for each one.', icon: 'wallet' },
  { title: 'Financial reports', description: 'Totals, spending by category and budget progress for this month or all time.', icon: 'transactions' },
  { title: 'Monthly summaries', description: 'Income, spending, top category and largest transactions for any month.', icon: 'wallet' },
  { title: 'Transaction statistics', description: 'Averages, counts and highest amounts across all your transactions.', icon: 'info' },
  { title: 'Profile and settings', description: 'Edit your name and keep your preferences saved on this device.', icon: 'settings' },
] as const;

const dataStorage = [
  { title: 'Cloud database', description: 'Your profile, transactions, categories and budgets are stored in a Supabase database. Each user can only read and change their own records.' },
  { title: 'On this device', description: 'Your sign-in session is kept in encrypted secure storage, and your app preferences are saved with AsyncStorage.' },
  { title: 'Currency', description: 'All amounts are shown in Egyptian Pounds (EGP).' },
] as const;

const technologies = ['React Native', 'Expo', 'Expo Router', 'TypeScript', 'Supabase', 'AsyncStorage', 'Jest'] as const;

export default function AboutScreen() {
  const version = Constants.expoConfig?.version;
  const deviceInformation = useDeviceInformationViewModel();

  function returnToSettings() {
    if (router.canGoBack()) router.back();
    else router.replace('/settings');
  }

  return (
    <>
      <Stack.Screen options={{ headerShown: true, title: 'About SmartExpenseTracker' }} />
      <ScrollView style={ui.container} contentContainerStyle={styles.content}>
        <View style={styles.identity}>
          <Image source={require('../../assets/images/icon.png')} accessibilityLabel="SmartExpenseTracker application icon" style={styles.logo} resizeMode="contain" />
          <Text style={styles.name}>SmartExpenseTracker</Text>
          <Text style={styles.description}>A simple and intuitive mobile application for managing personal expenses, tracking income, managing budgets, and understanding financial activity.</Text>
        </View>

        <Text style={ui.sectionTitle}>Main Features</Text>
        <View style={ui.card}>
          {features.map((feature, index) => (
            <View key={feature.title} style={[styles.feature, index > 0 && styles.divider]}>
              <View style={ui.iconBadge}><AppIcon name={feature.icon} size={18} /></View>
              <View style={styles.featureText}>
                <Text style={styles.featureTitle}>{feature.title}</Text>
                <Text style={styles.featureDescription}>{feature.description}</Text>
              </View>
            </View>
          ))}
        </View>

        <Text style={ui.sectionTitle}>Your Data</Text>
        <View style={ui.card}>
          {dataStorage.map((item, index) => (
            <View key={item.title} style={[styles.dataItem, index > 0 && styles.divider]}>
              <Text style={styles.featureTitle}>{item.title}</Text>
              <Text style={styles.featureDescription}>{item.description}</Text>
            </View>
          ))}
        </View>

        <Text style={ui.sectionTitle}>About the Project</Text>
        <View style={[ui.card, styles.project]}>
          <View style={ui.iconRow}><AppIcon name="info" size={18} /><Text style={styles.featureTitle}>Personal finance, made simple</Text></View>
          <Text style={ui.subtitle}>SmartExpenseTracker is a mobile expense-management application developed as part of a university software development project.</Text>
          <Text style={ui.subtitle}>The project brings everyday financial tracking together in one place, from recording transactions to reviewing budgets and financial reports.</Text>
          <View style={styles.tags}>
            {technologies.map((technology) => (
              <View key={technology} style={styles.tag}><Text style={styles.tagText}>{technology}</Text></View>
            ))}
          </View>
          {version ? (
            <View style={[styles.version, styles.divider]}>
              <Text style={ui.subtitle}>Application version</Text>
              <Text style={styles.featureTitle}>{version}</Text>
            </View>
          ) : null}
        </View>

        <View style={ui.iconRow}><AppIcon name="device" size={18} /><Text style={ui.sectionTitle}>Device Information</Text></View>
        <View style={ui.card}>
          {deviceInformation.map((item, index) => (
            <View key={item.label} accessible accessibilityLabel={`${item.label}: ${item.value}`}
              style={[styles.dataItem, index > 0 && styles.divider]}>
              <Text style={styles.featureTitle}>{item.label}</Text>
              <Text style={styles.featureDescription}>{item.value}</Text>
            </View>
          ))}
        </View>

        <View style={styles.footer}>
          <Text style={styles.footerName}>SmartExpenseTracker</Text>
          <Text style={styles.featureDescription}>Made for simpler financial tracking.</Text>
        </View>
        <Pressable accessibilityRole="button" onPress={returnToSettings} style={({ pressed }) => [ui.secondaryButton, pressed && ui.pressed]}>
          <Text style={ui.link}>Back to Settings</Text>
        </Pressable>
      </ScrollView>
    </>
  );
}

const styles = StyleSheet.create({
  content: { ...ui.content, gap: 16 },
  identity: { alignItems: 'center', gap: 14, paddingVertical: 12, marginBottom: 8 },
  logo: { width: 88, height: 88, borderRadius: 20 },
  name: { fontSize: 24, lineHeight: 32, fontWeight: '700', color: Colors.text, textAlign: 'center' },
  description: { ...ui.subtitle, textAlign: 'center', lineHeight: 24 },
  feature: { flexDirection: 'row', alignItems: 'flex-start', gap: 12, paddingVertical: 14 },
  featureText: { flex: 1, gap: 4 },
  featureTitle: { fontSize: 15, lineHeight: 22, fontWeight: '600', color: Colors.text, flexShrink: 1 },
  featureDescription: { ...ui.subtitle, fontSize: 13, lineHeight: 20 },
  divider: { borderTopWidth: 1, borderTopColor: Colors.border },
  dataItem: { gap: 4, paddingVertical: 14 },
  tags: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  tag: { paddingHorizontal: 10, paddingVertical: 6, borderRadius: 8, backgroundColor: Colors.accentLight },
  tagText: { fontSize: 13, fontWeight: '600', color: Colors.accent },
  project: { gap: 14 },
  version: { flexDirection: 'row', justifyContent: 'space-between', gap: 12, paddingTop: 14 },
  footer: { alignItems: 'center', gap: 6, paddingVertical: 8 },
  footerName: { fontSize: 14, fontWeight: '600', color: Colors.accent },
});
