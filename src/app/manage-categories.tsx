import { Stack } from 'expo-router';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';

import AppIcon from '@/components/AppIcon';
import { Colors, ui } from '@/constants/styles';
import { CATEGORY_NAME_MAX_LENGTH } from '@/features/categories/categoryRules';
import { useManageCategoriesViewModel } from '@/features/categories/viewmodels/useManageCategoriesViewModel';

export default function ManageCategoriesScreen() {
  const vm = useManageCategoriesViewModel();

  return (
    <>
      <Stack.Screen options={{ headerShown: true, title: 'Categories' }} />
      <ScrollView style={ui.container} contentContainerStyle={ui.content} keyboardShouldPersistTaps="handled" automaticallyAdjustKeyboardInsets>
        <Text style={ui.subtitle}>Default categories are always available. Add your own for anything else.</Text>

        <Text style={ui.label}>New Category</Text>
        <TextInput
          accessibilityLabel="New category name"
          style={ui.input}
          placeholder="e.g. Pet Care"
          placeholderTextColor={Colors.secondary}
          maxLength={CATEGORY_NAME_MAX_LENGTH}
          value={vm.newName}
          onChangeText={vm.setNewName}
          onSubmitEditing={() => void vm.submitNew()}
        />
        {vm.addError ? <Text style={ui.error}>{vm.addError}</Text> : null}
        <Pressable
          accessibilityRole="button"
          disabled={vm.isBusy || !!vm.loadError}
          onPress={() => void vm.submitNew()}
          style={({ pressed }) => [ui.button, ui.iconRow, styles.addButton, (pressed || vm.isSaving) && ui.pressed]}>
          {vm.isSaving ? <ActivityIndicator color={Colors.surface} /> : <AppIcon name="add" color={Colors.surface} size={18} />}
          <Text style={ui.buttonText}>{vm.isSaving ? 'Saving…' : 'Add Category'}</Text>
        </Pressable>

        {vm.isLoading ? <ActivityIndicator color={Colors.accent} style={styles.loading} /> : null}
        {vm.loadError ? (
          <View style={styles.section}>
            <Text style={ui.error}>{vm.loadError}</Text>
            {vm.isStale ? <Text style={ui.hint}>Previously loaded categories may be outdated.</Text> : null}
            <Pressable accessibilityRole="button" onPress={() => void vm.refreshCategories()} style={ui.linkButton}>
              <Text style={ui.link}>Try again</Text>
            </Pressable>
          </View>
        ) : null}

        <Text style={[ui.sectionTitle, styles.section]}>My Categories</Text>
        {vm.custom.length === 0 && !vm.isLoading && !vm.loadError ? <Text style={ui.hint}>You have not added any custom categories yet.</Text> : null}
        {vm.custom.map((category) => (
          <View key={category.id} style={[ui.card, styles.row]}>
            {vm.editingId === category.id ? (
              <View style={styles.flex}>
                <TextInput
                  accessibilityLabel={`Rename ${category.name}`}
                  style={ui.input}
                  maxLength={CATEGORY_NAME_MAX_LENGTH}
                  value={vm.editName}
                  onChangeText={vm.setEditName}
                  autoFocus
                />
                {vm.editError ? <Text style={ui.error}>{vm.editError}</Text> : null}
                <View style={styles.actions}>
                  <Pressable accessibilityRole="button" disabled={vm.isBusy || !!vm.loadError} onPress={() => void vm.submitEdit()} style={ui.linkButton}>
                    <Text style={ui.link}>{vm.isSaving ? 'Saving…' : 'Save'}</Text>
                  </Pressable>
                  <Pressable accessibilityRole="button" onPress={vm.cancelEdit} style={ui.linkButton}>
                    <Text style={[ui.link, styles.muted]}>Cancel</Text>
                  </Pressable>
                </View>
              </View>
            ) : vm.confirmDeleteId === category.id ? (
              <View style={styles.flex}>
                <Text style={styles.name}>Delete “{category.name}”?</Text>
                <Text style={ui.hint}>This cannot be undone.</Text>
                {vm.deleteError ? <Text style={ui.error}>{vm.deleteError}</Text> : null}
                <View style={styles.actions}>
                  <Pressable accessibilityRole="button" disabled={vm.isBusy || !!vm.loadError} onPress={() => void vm.confirmDelete()} style={ui.linkButton}>
                    <Text style={[ui.link, ui.expense]}>{vm.isSaving ? 'Deleting…' : 'Delete'}</Text>
                  </Pressable>
                  <Pressable accessibilityRole="button" onPress={vm.cancelDelete} style={ui.linkButton}>
                    <Text style={[ui.link, styles.muted]}>Cancel</Text>
                  </Pressable>
                </View>
              </View>
            ) : (
              <>
                <Text style={[styles.name, styles.flex]}>{category.name}</Text>
                <Pressable accessibilityRole="button" accessibilityLabel={`Rename ${category.name}`} onPress={() => vm.startEdit(category.id, category.name)} style={ui.linkButton}>
                  <Text style={ui.link}>Rename</Text>
                </Pressable>
                <Pressable accessibilityRole="button" accessibilityLabel={`Delete ${category.name}`} onPress={() => vm.askDelete(category.id)} style={ui.linkButton}>
                  <Text style={[ui.link, ui.expense]}>Delete</Text>
                </Pressable>
              </>
            )}
          </View>
        ))}

        <Text style={[ui.sectionTitle, styles.section]}>Default Categories</Text>
        {vm.predefined.map((category) => (
          <View key={category.id} style={[ui.card, styles.row]}>
            <Text style={[styles.name, styles.flex]}>{category.name}</Text>
            <Text style={styles.badge}>Default</Text>
          </View>
        ))}
      </ScrollView>
    </>
  );
}

const styles = StyleSheet.create({
  addButton: { marginTop: 16 },
  loading: { marginTop: 20 },
  section: { marginTop: 28, marginBottom: 10 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: 10, paddingVertical: 10 },
  flex: { flex: 1 },
  name: { fontSize: 16, fontWeight: '600', color: Colors.text },
  actions: { flexDirection: 'row', gap: 20 },
  muted: { color: Colors.secondary },
  badge: { fontSize: 12, fontWeight: '600', color: Colors.accent, backgroundColor: Colors.accentLight, paddingHorizontal: 10, paddingVertical: 4, borderRadius: 6, overflow: 'hidden' },
});
