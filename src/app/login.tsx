import { router, Stack } from 'expo-router';
import { Pressable, ScrollView, Text, TextInput, View } from 'react-native';

import AppIcon from '@/components/AppIcon';
import { Colors, ui } from '@/constants/styles';
import { useLoginViewModel } from '@/features/auth/viewmodels/useLoginViewModel';

export default function LoginScreen() {
  const { email, setEmail, password, setPassword, errors, error, isSubmitting, submit } = useLoginViewModel();

  function openSignUp() {
    if (isSubmitting) return;
    router.replace('/signup');
  }

  return (
    <>
      <Stack.Screen options={{ headerShown: true, title: 'Login', headerBackVisible: !isSubmitting, gestureEnabled: !isSubmitting }} />
      <ScrollView style={ui.container} contentContainerStyle={ui.authContent} keyboardShouldPersistTaps="handled" automaticallyAdjustKeyboardInsets>
        <View style={[ui.iconRow, { marginBottom: 24 }]}>
          <AppIcon name="wallet" size={22} />
          <Text style={[ui.brand, { marginBottom: 0 }]}>Smart Expense Tracker</Text>
        </View>
        <Text style={ui.authTitle}>Welcome back</Text>
        <Text style={ui.subtitle}>A little clarity for your everyday spending.</Text>
        <Text style={ui.label}>Email</Text>
        <TextInput accessibilityLabel="Email" style={ui.input} placeholder="you@example.com" placeholderTextColor={Colors.secondary}
          value={email} onChangeText={setEmail} editable={!isSubmitting} keyboardType="email-address" autoCapitalize="none" autoCorrect={false} />
        {errors.email ? <Text style={ui.error}>{errors.email}</Text> : null}
        <Text style={ui.label}>Password</Text>
        <TextInput accessibilityLabel="Password" style={ui.input} placeholder="Enter your password" placeholderTextColor={Colors.secondary}
          value={password} onChangeText={setPassword} editable={!isSubmitting} secureTextEntry autoCapitalize="none" autoCorrect={false} />
        {errors.password ? <Text style={ui.error}>{errors.password}</Text> : null}
        {error ? <Text style={ui.error}>{error}</Text> : null}
        <Pressable accessibilityRole="button" disabled={isSubmitting} onPress={() => { void submit(); }} style={({ pressed }) => [ui.button, ui.authButton, (pressed || isSubmitting) && ui.pressed]}>
          <Text style={ui.buttonText}>{isSubmitting ? 'Logging in…' : 'Login'}</Text>
        </Pressable>
        <View style={ui.authFooter}>
          <Pressable accessibilityRole="button" disabled={isSubmitting} onPress={openSignUp} style={ui.linkButton}>
            <Text style={ui.link}>New here? Sign Up</Text>
          </Pressable>
        </View>
      </ScrollView>
    </>
  );
}
