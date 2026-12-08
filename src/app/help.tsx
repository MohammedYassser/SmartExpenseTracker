import { router, Stack } from 'expo-router';
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import AppIcon from '@/components/AppIcon';
import { Colors, ui } from '@/constants/styles';

const guideGroups = [
  {
    title: 'Getting Started',
    sections: [
      {
        title: 'Dashboard', icon: 'wallet', summary: 'Your finances at a glance.',
        paragraphs: [
          'The Dashboard shows your total balance, total income, total expenses and your most recent transactions, newest first. Balance is income minus expenses.',
          'Use the quick actions to add a transaction, view Transactions or open Budget. Tap a recent transaction for its details, or the profile icon to open Profile.',
        ],
      },
      {
        title: 'Transactions', icon: 'transactions', summary: 'Manage your income and expenses.',
        paragraphs: [
          'Open the Transactions tab to view your list. Search by category, note or date.',
          'Choose Add Transaction, select Expense or Income, and enter an amount greater than 0, a category and a date in YYYY-MM-DD format. A note is optional. Tap Add Transaction to save it to your account.',
          'Tap a transaction to view its details. To make changes, use Edit below that transaction on the Transactions list, then save your changes.',
          'Use Delete on the transaction card to begin deletion. Confirm Delete removes it; Cancel keeps it.',
          'If a transaction cannot be saved, for example because you are offline, an error message appears and your entry is kept so you can try again.',
        ],
      },
      {
        title: 'Categories', icon: 'transactions', summary: 'Group your spending your way.',
        paragraphs: [
          'Expenses and budgets use a category; income can have no category. Predefined categories such as Food, Transport, Shopping and Entertainment are ready to use.',
          'Open Budget and choose Manage Categories to add, rename or delete custom categories. Default categories are protected. Custom categories can be used for both transactions and budgets.',
        ],
      },
      {
        title: 'Budgets', icon: 'wallet', summary: 'Set monthly spending limits and track progress.',
        paragraphs: [
          'Open Budget and choose Add Budget. Select a category, the month and year, and enter a Budget Amount greater than 0. Tap Save Budget.',
          'You can only have one budget for the same category and month. To change it, edit the existing budget instead.',
          'Budget cards show your limit, spending, remaining amount and progress. Spending comes only from expenses in the same category and month; income does not count toward spending.',
          'Budgets warn from 80% used and are exceeded only above 100%. Remaining amounts can be negative. Budget alerts in Settings controls warning banners; spending and exceeded amounts stay visible.',
        ],
      },
    ],
  },
  {
    title: 'Understand Your Finances',
    sections: [
      {
        title: 'Reports', icon: 'transactions', summary: 'Financial and budget analysis.',
        paragraphs: [
          'The Reports tab shows your income, expenses, net balance and transaction counts for the selected period: this month or all time. Choose which one opens first with Default report period in Settings.',
          'Spending by category shows how much you spent in each category and its share of your expenses. Expenses without a category appear as Uncategorized so they still count in your totals.',
          'The budget summary compares this month\'s budgets with this month\'s spending. Choose Monthly Summary to review a particular month.',
        ],
      },
      {
        title: 'Monthly Summary', icon: 'wallet', summary: 'Financial activity for a selected month.',
        paragraphs: [
          'Open Reports and choose Monthly Summary. Use the previous and next arrows to select a month.',
          'Only transactions dated from the first to the last day of the selected month contribute to monthly income, expenses, balance, transaction counts, category spending and largest transactions.',
          'For example, 5,000 EGP of income and 1,500 EGP of expenses in a month give a monthly balance of 3,500 EGP.',
          'If the month has no transactions, an empty message appears. You can select another month or use View Transactions to return to the list.',
        ],
      },
      {
        title: 'Transaction Statistics', icon: 'info', summary: 'Overall transaction behavior across all dates.',
        paragraphs: [
          'Open Transactions and tap Statistics. This screen shows total transactions, net balance, average income, average expense, income and expense counts, highest income and highest expense.',
          'It also compares income and expenses and shows overall category spending. These are overall statistics, not a report for a specific month.',
        ],
      },
    ],
  },
  {
    title: 'Profile & Access',
    sections: [
      {
        title: 'Profile', icon: 'profile', summary: 'Your account details.',
        paragraphs: [
          'Open Profile using the Dashboard profile icon. It shows your name, email address and the date you joined.',
          'Tap Edit Profile to change your name. A name must be between 2 and 50 characters. If it cannot be saved, an error message explains why and your previous name is kept.',
          'Settings and Log Out are also available from Profile.',
        ],
      },
      {
        title: 'Settings', icon: 'settings', summary: 'Preferences saved on this device.',
        paragraphs: [
          'Budget alerts shows a warning when spending goes over a budget. Show decimals shows amounts with piastres. Default report period chooses whether Reports opens on this month or all time.',
          'Changes are saved automatically on this device and stay after you close the app. Each account on the device has its own preferences. Use Reset to defaults to restore the original settings.',
          'Open About SmartExpenseTracker for application and project information, or Help & Support for this guide.',
        ],
      },
      {
        title: 'Login & Sign Up', icon: 'profile', summary: 'Access your account securely.',
        paragraphs: [
          'Log in with your account email and password. To register, choose Sign Up and enter your name, email and matching passwords of at least six characters.',
          'Successful authentication opens the Dashboard. If email confirmation is requested, check your inbox and confirm your account before logging in.',
          'You stay signed in after closing the app. Log Out signs you out, clears your data from the screen and returns you to Login. Your records stay saved in your account for next time.',
        ],
      },
    ],
  },
] as const;

const faqs = [
  { question: 'How do I add a transaction?', answer: 'In Transactions, tap Add Transaction. Choose Expense or Income, enter an amount, category and date, optionally add a note, then tap Add Transaction to save.' },
  { question: 'How do I edit or delete a transaction?', answer: 'In the Transactions list, tap Edit below the transaction, update the fields and tap Save Changes. To remove it, tap Delete and then Confirm Delete.' },
  { question: 'Is my data saved?', answer: 'Yes. Transactions, categories, budgets and your profile are saved to your account in the cloud, so they are still there after you log out or restart the app. Only you can see them.' },
  { question: 'How do I create a budget?', answer: 'Open Budget, tap Add Budget, choose a category, month and year, and enter a spending limit greater than 0. Tap Save Budget.' },
  { question: 'Why can\'t I add a second budget for the same category?', answer: 'Each category can have one budget per month. Edit the existing budget to change its amount, or choose a different month.' },
  { question: 'Why do I see "Uncategorized" in Reports?', answer: 'Expenses with no category, or whose category was deleted, are grouped as Uncategorized so your totals stay correct. Edit the transaction to give it a category.' },
  { question: 'How do I change my name?', answer: 'Open Profile, tap Edit Profile, enter a name between 2 and 50 characters and tap Save.' },
  { question: 'Do my settings move to another phone?', answer: 'No. Preferences are saved on the device you change them on. Your financial records are saved to your account and appear on any device you log in on.' },
  { question: 'Where can I see my spending analysis?', answer: 'Reports provides financial, category and budget analysis. Statistics, accessed from Transactions, shows overall transaction behavior. Monthly Summary, accessed from Reports, shows activity for one selected month.' },
];

export default function HelpScreen() {
  const [expandedGuide, setExpandedGuide] = useState<string | null>('Dashboard');
  const [expandedFaq, setExpandedFaq] = useState<string | null>(null);

  function returnToSettings() {
    if (router.canGoBack()) router.back();
    else router.replace('/settings');
  }

  return (
    <>
      <Stack.Screen options={{ headerShown: true, title: 'Help & Support' }} />
      <ScrollView style={ui.container} contentContainerStyle={styles.content}>
        <View style={ui.iconBadge}><AppIcon name="help" /></View>
        <Text style={ui.title}>How can we help?</Text>
        <Text style={ui.subtitle}>Get to know SmartExpenseTracker. Tap a topic or question to read more.</Text>

        {guideGroups.map((group) => (
          <View key={group.title} style={styles.group}>
            <Text style={ui.sectionTitle}>{group.title}</Text>
            <View style={styles.card}>
              {group.sections.map((section, index) => {
                const expanded = expandedGuide === section.title;
                return (
                  <View key={section.title} style={index > 0 && styles.divider}>
                    <Pressable accessibilityRole="button" accessibilityLabel={section.title} aria-expanded={expanded} onPress={() => setExpandedGuide(expanded ? null : section.title)} style={({ pressed }) => [styles.topic, pressed && ui.pressed]}>
                      <View style={ui.iconBadge}><AppIcon name={section.icon} size={18} /></View>
                      <View style={styles.topicText}>
                        <Text style={styles.topicTitle}>{section.title}</Text>
                        <Text style={styles.caption}>{section.summary}</Text>
                      </View>
                      <View style={expanded && styles.expandedIcon}><AppIcon name="forward" size={16} /></View>
                    </Pressable>
                    {expanded ? (
                      <View style={styles.answer}>
                        {section.paragraphs.map((paragraph) => <Text key={paragraph} style={styles.body}>{paragraph}</Text>)}
                      </View>
                    ) : null}
                  </View>
                );
              })}
            </View>
          </View>
        ))}

        <Text style={[ui.sectionTitle, styles.faqHeading]}>Frequently Asked Questions</Text>
        <View style={styles.card}>
          {faqs.map((faq, index) => {
            const expanded = expandedFaq === faq.question;
            return (
              <View key={faq.question} style={index > 0 && styles.divider}>
                <Pressable accessibilityRole="button" accessibilityLabel={faq.question} aria-expanded={expanded} onPress={() => setExpandedFaq(expanded ? null : faq.question)} style={({ pressed }) => [styles.topic, pressed && ui.pressed]}>
                  <Text style={[styles.topicTitle, styles.topicText]}>{faq.question}</Text>
                  <View style={expanded && styles.expandedIcon}><AppIcon name="forward" size={16} /></View>
                </Pressable>
                {expanded ? <Text style={[styles.body, styles.faqAnswer]}>{faq.answer}</Text> : null}
              </View>
            );
          })}
        </View>

        <Pressable accessibilityRole="button" onPress={returnToSettings} style={({ pressed }) => [ui.secondaryButton, styles.back, pressed && ui.pressed]}>
          <Text style={ui.link}>Back to Settings</Text>
        </Pressable>
      </ScrollView>
    </>
  );
}

const styles = StyleSheet.create({
  content: { ...ui.content, gap: 14 },
  group: { gap: 12, marginTop: 12 },
  card: { ...ui.card, paddingVertical: 0 },
  topic: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 18, minHeight: 56 },
  topicText: { flex: 1, gap: 4 },
  topicTitle: { fontSize: 15, lineHeight: 22, fontWeight: '600', color: Colors.text },
  caption: { ...ui.subtitle, fontSize: 13, lineHeight: 20 },
  divider: { borderTopWidth: 1, borderTopColor: Colors.border },
  answer: { gap: 12, paddingBottom: 18 },
  body: { ...ui.subtitle, fontSize: 14, lineHeight: 23 },
  expandedIcon: { transform: [{ rotate: '90deg' }] },
  faqHeading: { marginTop: 12 },
  faqAnswer: { paddingBottom: 18 },
  back: { marginTop: 12 },
});
