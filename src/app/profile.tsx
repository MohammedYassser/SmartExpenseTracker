import { router, Stack } from 'expo-router';
import { useRef, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import AppIcon from '@/components/AppIcon';
import { Colors, ui } from '@/constants/styles';
import { useAuth } from '@/context/auth';

export default function ProfileScreen() {
  const { user, signOut } = useAuth();
  const fullName = user?.user_metadata?.full_name;
  const displayName = typeof fullName === 'string' && fullName.trim() ? fullName.trim() : 'Your profile';
  const [isSigningOut, setIsSigningOut] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const signOutPending = useRef(false);

  async function logOut() {
    if (signOutPending.current) return;
    signOutPending.current = true;
    setIsSigningOut(true);
    setError(null);
    try {
      await signOut();
    } catch {
      setError('Unable to log out. Please try again.');
    } finally {
      signOutPending.current = false;
      setIsSigningOut(false);
    }
  }

  return (
    <>
      <Stack.Screen options={{ headerShown: true, title: 'Profile', headerBackVisible: !isSigningOut, gestureEnabled: !isSigningOut }} />
      <ScrollView style={ui.container} contentContainerStyle={[ui.content, styles.content]}>
        <Text style={ui.title}>Profile</Text>
        <View style={ui.card}>
          <View style={ui.iconRow}><AppIcon name="profile" size={24} /><Text style={ui.sectionTitle}>{displayName}</Text></View>
          <Text style={[ui.subtitle, styles.email]}>{user?.email ?? 'Email unavailable'}</Text>
          <Text style={ui.subtitle}>Smart Expense Tracker user</Text>
          <Text style={ui.hint}>Your account information.</Text>
        </View>
        <Text style={ui.sectionTitle}>Account</Text>
        <View style={ui.card}>
          <Text style={ui.sectionTitle}>Personal Information</Text>
          <Text style={[ui.subtitle, styles.description]}>The name and email above come from your account.</Text>
          <Text style={[ui.sectionTitle, styles.preferences]}>Account Preferences</Text>
          <Text style={[ui.subtitle, styles.description]}>View application preferences in Settings.</Text>
        </View>
        <Pressable
          accessibilityRole="button"
          disabled={isSigningOut}
          onPress={() => router.push('/settings')}
          style={({ pressed }) => [ui.button, ui.iconRow, pressed && ui.pressed]}>
          <AppIcon name="settings" color={Colors.surface} /><Text style={ui.buttonText}>Settings</Text>
        </Pressable>
        <Pressable
          accessibilityRole="button"
          disabled={isSigningOut}
          onPress={() => { void logOut(); }}
          style={({ pressed }) => [ui.secondaryButton, ui.iconRow, (pressed || isSigningOut) && ui.pressed]}>
          <AppIcon name="logout" color={Colors.expense} /><Text style={[ui.link, ui.expense]}>{isSigningOut ? 'Logging out…' : 'Log Out'}</Text>
        </Pressable>
        {error ? <Text style={ui.error}>{error}</Text> : null}
      </ScrollView>
    </>
  );
}

const styles = StyleSheet.create({
  content: { gap: 20 },
  email: { marginTop: 8, marginBottom: 4 },
  description: { marginTop: 8 },
  preferences: { marginTop: 24 },
});
