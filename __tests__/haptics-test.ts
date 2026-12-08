import * as Haptics from 'expo-haptics';

import { errorFeedback, selectionFeedback, successFeedback, warningFeedback } from '../src/lib/haptics';

jest.mock('expo-haptics');

beforeEach(() => {
  jest.resetAllMocks();
});

test.each([
  ['success', successFeedback, Haptics.NotificationFeedbackType.Success],
  ['warning', warningFeedback, Haptics.NotificationFeedbackType.Warning],
  ['error', errorFeedback, Haptics.NotificationFeedbackType.Error],
] as const)('%s feedback uses its notification pattern once', async (_, feedback, pattern) => {
  await feedback();
  expect(Haptics.notificationAsync).toHaveBeenCalledTimes(1);
  expect(Haptics.notificationAsync).toHaveBeenCalledWith(pattern);
  expect(Haptics.selectionAsync).not.toHaveBeenCalled();
});

test('selection feedback uses selectionAsync once', async () => {
  await selectionFeedback();
  expect(Haptics.selectionAsync).toHaveBeenCalledTimes(1);
  expect(Haptics.notificationAsync).not.toHaveBeenCalled();
});

test.each([successFeedback, warningFeedback, errorFeedback, selectionFeedback])(
  '%p safely handles rejected native feedback', async (feedback) => {
    jest.mocked(Haptics.notificationAsync).mockRejectedValue(new Error('Unavailable'));
    jest.mocked(Haptics.selectionAsync).mockRejectedValue(new Error('Unavailable'));
    await expect(feedback()).resolves.toBeUndefined();
  },
);

test('synchronous native failures are also contained', async () => {
  jest.mocked(Haptics.notificationAsync).mockImplementation(() => { throw new Error('Unavailable'); });
  jest.mocked(Haptics.selectionAsync).mockImplementation(() => { throw new Error('Unavailable'); });
  for (const feedback of [successFeedback, warningFeedback, errorFeedback, selectionFeedback]) {
    await expect(feedback()).resolves.toBeUndefined();
  }
});
