import { Stack } from 'expo-router';
import { ActivityIndicator, Text, View } from 'react-native';

import { Colors, ui } from '@/constants/styles';
import { AuthProvider, useAuth } from '@/context/auth';
import { BudgetsProvider } from '@/context/budgets';
import { PreferencesProvider } from '@/context/preferences';
import { CategoriesProvider } from '@/context/categories';
import { TransactionsProvider } from '@/context/transactions';
import { PersistentTransactionsProvider } from '@/context/persistentTransactions';

export default function RootLayout() {
  return (
    <AuthProvider>
      <AuthenticatedLayout />
    </AuthProvider>
  );
}

function AuthenticatedLayout() {
  const { session, user, isLoading, error } = useAuth();

  if (isLoading) {
    return (
      <View style={[ui.container, { alignItems: 'center', justifyContent: 'center', gap: 12 }]}>
        <ActivityIndicator color={Colors.accent} />
        <Text style={ui.subtitle}>Restoring your session…</Text>
      </View>
    );
  }

  return (
    <PreferencesProvider key={user?.id ?? 'signed-out'} userId={user?.id ?? null}>
      <CategoriesProvider key={user?.id ?? 'signed-out'}>
        <TransactionsProvider key={user?.id ?? 'signed-out'}>
          <PersistentTransactionsProvider>
            <BudgetsProvider>
              <View style={ui.container}>
                {!session && error ? (
                  <View style={ui.content}>
                    <Text style={ui.error}>We couldn&apos;t restore your session. Please log in again.</Text>
                  </View>
                ) : null}
                <Stack screenOptions={{
                  headerShown: false,
                  headerStyle: { backgroundColor: Colors.surface },
                  headerTintColor: Colors.accent,
                  headerTitleStyle: { color: Colors.text, fontWeight: '600' },
                  headerShadowVisible: false,
                  contentStyle: { backgroundColor: Colors.background },
                }}>
                  <Stack.Protected guard={!session}>
                    <Stack.Screen name="login" />
                    <Stack.Screen name="signup" />
                  </Stack.Protected>
                  <Stack.Protected guard={!!session}>
                    <Stack.Screen name="(tabs)" />
                    <Stack.Screen name="add-transaction" />
                    <Stack.Screen name="edit-transaction" />
                    <Stack.Screen name="transaction-details" />
                    <Stack.Screen name="transaction-statistics" />
                    <Stack.Screen name="add-budget" />
                    <Stack.Screen name="budget-details" />
                    <Stack.Screen name="manage-categories" />
                    <Stack.Screen name="monthly-summary" />
                    <Stack.Screen name="profile" />
                    <Stack.Screen name="settings" />
                    <Stack.Screen name="about" />
                    <Stack.Screen name="help" />
                  </Stack.Protected>
                </Stack>
              </View>
            </BudgetsProvider>
          </PersistentTransactionsProvider>
        </TransactionsProvider>
      </CategoriesProvider>
    </PreferencesProvider>
  );
}
