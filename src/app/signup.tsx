import { router, Stack } from 'expo-router';
import { Pressable, ScrollView, Text, TextInput, View } from 'react-native';

import AppIcon from '@/components/AppIcon';
import { Colors, ui } from '@/constants/styles';
import { useSignUpViewModel } from '@/features/auth/viewmodels/useSignUpViewModel';

export default function SignUpScreen() {
  const {
    name, setName, email, setEmail, password, setPassword,
    confirmPassword, setConfirmPassword, errors, error, isSubmitting, result, submit,
  } = useSignUpViewModel();

  function openLogin() {
    if (isSubmitting) return;
    router.replace('/login');
  }

  return (
    <>
      <Stack.Screen options={{ headerShown: true, title: 'Sign Up', headerBackVisible: !isSubmitting, gestureEnabled: !isSubmitting }} />
      <ScrollView style={ui.container} contentContainerStyle={ui.authContent} keyboardShouldPersistTaps="handled" automaticallyAdjustKeyboardInsets>
        <View style={[ui.iconRow, { marginBottom: 24 }]}>
          <AppIcon name="wallet" size={22} />
          <Text style={[ui.brand, { marginBottom: 0 }]}>Smart Expense Tracker</Text>
        </View>
        <Text style={ui.authTitle}>Start with a clear picture</Text>
        <Text style={ui.subtitle}>Keep everyday spending in one place.</Text>
        <Text style={ui.label}>Name</Text>
        <TextInput accessibilityLabel="Name" style={ui.input} placeholder="Your name" placeholderTextColor={Colors.secondary}
          value={name} onChangeText={setName} editable={!isSubmitting} autoCapitalize="words" />
        {errors.name ? <Text style={ui.error}>{errors.name}</Text> : null}
        <Text style={ui.label}>Email</Text>
        <TextInput accessibilityLabel="Email" style={ui.input} placeholder="you@example.com" placeholderTextColor={Colors.secondary}
          value={email} onChangeText={setEmail} editable={!isSubmitting} keyboardType="email-address" autoCapitalize="none" autoCorrect={false} />
        {errors.email ? <Text style={ui.error}>{errors.email}</Text> : null}
        <Text style={ui.label}>Password</Text>
        <TextInput accessibilityLabel="Password" style={ui.input} placeholder="Enter a password" placeholderTextColor={Colors.secondary}
          value={password} onChangeText={setPassword} editable={!isSubmitting} secureTextEntry autoCapitalize="none" autoCorrect={false} />
        {errors.password ? <Text style={ui.error}>{errors.password}</Text> : null}
        <Text style={ui.label}>Confirm Password</Text>
        <TextInput accessibilityLabel="Confirm Password" style={ui.input} placeholder="Re-enter your password" placeholderTextColor={Colors.secondary}
          value={confirmPassword} onChangeText={setConfirmPassword} editable={!isSubmitting} secureTextEntry autoCapitalize="none" autoCorrect={false} />
        {errors.confirmPassword ? <Text style={ui.error}>{errors.confirmPassword}</Text> : null}
        {error ? <Text style={ui.error}>{error}</Text> : null}
        {result === 'confirmation-required' ? <Text style={ui.hint}>Check your email to confirm your account, then return to Login.</Text> : null}
        <Pressable accessibilityRole="button" disabled={isSubmitting} onPress={() => { void submit(); }} style={({ pressed }) => [ui.button, ui.authButton, (pressed || isSubmitting) && ui.pressed]}>
          <Text style={ui.buttonText}>{isSubmitting ? 'Signing up…' : 'Sign Up'}</Text>
        </Pressable>
        <View style={ui.authFooter}>
          <Pressable accessibilityRole="button" disabled={isSubmitting} onPress={openLogin} style={ui.linkButton}>
            <Text style={ui.link}>Already have an account? Login</Text>
          </Pressable>
        </View>
      </ScrollView>
    </>
  );
}
