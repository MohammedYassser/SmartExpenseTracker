import { router } from 'expo-router';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';

import { Colors, ui } from '@/constants/styles';
import { useCategories } from '@/context/categories';

interface CategoryPickerProps {
  /** Selected category id (the value stored as category_id in budgets/transactions). */
  selectedId: string | null;
  onSelect: (categoryId: string) => void;
  /** Show a "Manage categories" link under the options. */
  showManageLink?: boolean;
}

/** Reusable category selector that returns category IDs, for budget and transaction forms. */
export default function CategoryPicker({ selectedId, onSelect, showManageLink = true }: CategoryPickerProps) {
  const { categories, isLoading, isSaving, retrievalError, refreshCategories } = useCategories();

  if (isLoading && categories.length === 0) {
    return <ActivityIndicator color={Colors.accent} style={styles.loading} />;
  }

  if (retrievalError && categories.length === 0) {
    return (
      <View>
        <Text style={ui.error}>{retrievalError}</Text>
        <Pressable accessibilityRole="button" onPress={() => void refreshCategories().catch(() => undefined)} style={ui.linkButton}>
          <Text style={ui.link}>Try again</Text>
        </Pressable>
      </View>
    );
  }

  return (
    <View>
      {retrievalError ? (
        <View>
          <Text style={ui.error}>{retrievalError}</Text>
          <Text style={ui.hint}>Previously loaded categories may be outdated.</Text>
          <Pressable accessibilityRole="button" disabled={isLoading || isSaving} onPress={() => void refreshCategories().catch(() => undefined)} style={ui.linkButton}>
            <Text style={ui.link}>Try again</Text>
          </Pressable>
        </View>
      ) : null}
      <View style={styles.options}>
        {categories.map((category) => {
          const selected = category.id === selectedId;
          return (
            <Pressable
              key={category.id}
              accessibilityRole="button"
              accessibilityState={{ selected, disabled: isLoading || isSaving || !!retrievalError }}
              disabled={isLoading || isSaving || !!retrievalError}
              onPress={() => onSelect(category.id)}
              style={[styles.option, selected && styles.selected]}>
              <Text style={[ui.subtitle, selected && ui.link]}>{category.name}</Text>
            </Pressable>
          );
        })}
      </View>
      {showManageLink ? (
        <Pressable accessibilityRole="button" onPress={() => router.push('/manage-categories')} style={styles.manage}>
          <Text style={ui.link}>Manage categories</Text>
        </Pressable>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  loading: { marginVertical: 12 },
  options: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  option: { minHeight: 46, paddingHorizontal: 14, justifyContent: 'center', borderWidth: 1, borderColor: Colors.border, borderRadius: 8, backgroundColor: Colors.surface },
  selected: { borderColor: Colors.accent, backgroundColor: Colors.accentLight },
  manage: { minHeight: 44, justifyContent: 'center', alignSelf: 'flex-start' },
});
