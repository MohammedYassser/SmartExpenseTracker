export interface FinancialVideo {
  id: string;
  title: string;
  channel: string;
  description: string;
}

export const financialVideos: readonly FinancialVideo[] = [
  {
    id: 'sVKQn2I4HDM',
    title: 'Budgeting Basics!',
    channel: 'Two Cents',
    description: 'Start a budget and give your income a plan so everyday spending feels more manageable.',
  },
  {
    id: 'ulkAM9_thlA',
    title: '7 Non-Financial Tools That Will Help You Save Money | The Financial Diet',
    channel: 'The Financial Diet',
    description: 'Explore everyday habits and practical tools that can help you spend less and save more.',
  },
  {
    id: 'pAAv7gWV6SU',
    title: 'How Eating Out Keeps You Poor!',
    channel: 'Two Cents',
    description: 'Understand how dining out affects your expenses and find ways to keep food spending in check.',
  },
];
