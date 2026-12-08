import { router, Stack } from 'expo-router';
import { useRef, useState } from 'react';
import { ActivityIndicator, KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';

import AppIcon from '@/components/AppIcon';
import { Colors, ui } from '@/constants/styles';
import { useAuth } from '@/context/auth';
import { NAME_MAX_LENGTH } from '@/features/profile/profileValidation';
import { useProfileViewModel } from '@/features/profile/viewmodels/useProfileViewModel';

function InfoRow({ label, value, divider }: { label: string; value: string; divider?: boolean }) {
  return (
    <View style={[styles.infoRow, divider && styles.divider]}>
      <Text style={ui.subtitle}>{label}</Text>
      <Text selectable style={styles.infoValue}>{value}</Text>
    </View>
  );
}

export default function ProfileScreen() {
  const { signOut } = useAuth();
  const profile = useProfileViewModel();
  const [isSigningOut, setIsSigningOut] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const signOutPending = useRef(false);
  const isBusy = isSigningOut || profile.isSaving;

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
      <Stack.Screen options={{ headerShown: true, title: 'Profile', headerBackVisible: !isBusy, gestureEnabled: !isBusy }} />
      <KeyboardAvoidingView style={ui.container} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView style={ui.container} contentContainerStyle={[ui.content, styles.content]} keyboardShouldPersistTaps="handled">
          <Text style={ui.title}>Profile</Text>

          <View style={[ui.card, styles.identity]}>
            <View style={styles.avatar}><AppIcon name="profile" size={36} /></View>
            <Text style={styles.name}>{profile.displayName}</Text>
            <Text style={ui.subtitle}>{profile.email}</Text>
          </View>

          {profile.isProfileLoading ? (
            <View style={ui.iconRow}>
              <ActivityIndicator color={Colors.accent} />
              <Text style={ui.subtitle}>Loading your profile…</Text>
            </View>
          ) : null}
          {profile.profileError ? (
            <View style={ui.card}>
              <Text style={ui.error}>{profile.profileError}</Text>
              <Pressable accessibilityRole="button" onPress={profile.retryProfile} style={ui.linkButton}>
                <Text style={ui.link}>Try again</Text>
              </Pressable>
            </View>
          ) : null}
          {profile.successMessage ? <Text accessibilityLiveRegion="polite" style={styles.success}>{profile.successMessage}</Text> : null}

          <Text style={ui.sectionTitle}>Personal Information</Text>
          {profile.isEditing ? (
            <View style={ui.card}>
              <Text style={[ui.label, styles.firstLabel]}>Full name</Text>
              <TextInput
                accessibilityLabel="Full name"
                value={profile.draftName}
                onChangeText={profile.changeDraftName}
                onSubmitEditing={() => { void profile.saveProfile(); }}
                editable={!profile.isSaving}
                autoFocus
                autoCapitalize="words"
                autoComplete="name"
                textContentType="name"
                returnKeyType="done"
                maxLength={NAME_MAX_LENGTH + 10}
                placeholder="Enter your full name"
                placeholderTextColor={Colors.secondary}
                style={[ui.input, profile.nameError && styles.inputError]}
              />
              {profile.nameError ? <Text style={ui.error}>{profile.nameError}</Text> : <Text style={ui.hint}>Between 2 and 50 characters.</Text>}
              {profile.saveError ? <Text accessibilityLiveRegion="assertive" style={ui.error}>{profile.saveError}</Text> : null}
              <View style={styles.actions}>
                <Pressable
                  accessibilityRole="button"
                  disabled={profile.isSaving}
                  onPress={profile.cancelEditing}
                  style={({ pressed }) => [ui.secondaryButton, styles.action, (pressed || profile.isSaving) && ui.pressed]}>
                  <Text style={ui.link}>Cancel</Text>
                </Pressable>
                <Pressable
                  accessibilityRole="button"
                  accessibilityState={{ disabled: profile.isSaving || !profile.hasChanges, busy: profile.isSaving }}
                  disabled={profile.isSaving || !profile.hasChanges}
                  onPress={() => { void profile.saveProfile(); }}
                  style={({ pressed }) => [ui.button, styles.action, (pressed || profile.isSaving || !profile.hasChanges) && ui.pressed]}>
                  {profile.isSaving ? <ActivityIndicator color={Colors.surface} /> : <Text style={ui.buttonText}>Save</Text>}
                </Pressable>
              </View>
            </View>
          ) : (
            <View style={ui.card}>
              <InfoRow label="Full name" value={profile.displayName} />
              <InfoRow label="Email" value={profile.email} divider />
              {profile.memberSince ? <InfoRow label="Member since" value={profile.memberSince} divider /> : null}
              <Pressable
                accessibilityRole="button"
                disabled={!profile.canEdit || isBusy}
                onPress={profile.startEditing}
                style={({ pressed }) => [ui.secondaryButton, styles.editButton, (pressed || !profile.canEdit || isBusy) && ui.pressed]}>
                <Text style={ui.link}>Edit Profile</Text>
              </Pressable>
              <Text style={ui.hint}>Your email address is used to log in and cannot be changed here.</Text>
            </View>
          )}

          <Pressable
            accessibilityRole="button"
            disabled={isBusy}
            onPress={() => router.push('/settings')}
            style={({ pressed }) => [ui.button, ui.iconRow, pressed && ui.pressed]}>
            <AppIcon name="settings" color={Colors.surface} /><Text style={ui.buttonText}>Settings</Text>
          </Pressable>
          <Pressable
            accessibilityRole="button"
            disabled={isBusy}
            onPress={() => { void logOut(); }}
            style={({ pressed }) => [ui.secondaryButton, ui.iconRow, (pressed || isSigningOut) && ui.pressed]}>
            <AppIcon name="logout" color={Colors.expense} /><Text style={[ui.link, ui.expense]}>{isSigningOut ? 'Logging out…' : 'Log Out'}</Text>
          </Pressable>
          {error ? <Text style={ui.error}>{error}</Text> : null}
        </ScrollView>
      </KeyboardAvoidingView>
    </>
  );
}

const styles = StyleSheet.create({
  content: { gap: 20 },
  identity: { alignItems: 'center', gap: 6, paddingVertical: 24 },
  avatar: { width: 72, height: 72, borderRadius: 36, alignItems: 'center', justifyContent: 'center', backgroundColor: Colors.accentLight, marginBottom: 6 },
  name: { fontSize: 22, lineHeight: 30, fontWeight: '700', color: Colors.text, textAlign: 'center' },
  infoRow: { paddingVertical: 12, gap: 4 },
  infoValue: { fontSize: 16, fontWeight: '600', color: Colors.text },
  divider: { borderTopWidth: 1, borderTopColor: Colors.border },
  editButton: { marginTop: 12 },
  firstLabel: { marginTop: 0 },
  inputError: { borderColor: Colors.expense },
  actions: { flexDirection: 'row', gap: 12, marginTop: 16 },
  action: { flex: 1 },
  success: { color: Colors.income, fontSize: 14, fontWeight: '600' },
});
