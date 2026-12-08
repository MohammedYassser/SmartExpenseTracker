import { buildPlayerHtml } from '../src/features/financial-tips/components/FinancialVideoPlayer';
import { financialVideos } from '../src/features/financial-tips/financialVideos';
import { playerErrorMessage, useFinancialTipsViewModel, type PlayerFailure } from '../src/features/financial-tips/viewmodels/useFinancialTipsViewModel';
import { selectionFeedback } from '../src/lib/haptics';

const mockSlots: { value?: unknown; deps?: readonly unknown[]; cleanup?: () => void }[] = [];
let mockCursor = 0;

jest.mock('../src/lib/haptics', () => ({ selectionFeedback: jest.fn() }));
jest.mock('expo-application', () => ({ applicationId: 'test.financialtips' }));
jest.mock('react-native-webview', () => ({ WebView: 'WebView' }));
jest.mock('react', () => ({
  ...jest.requireActual('react'),
  useState: (initial: unknown) => {
    const index = mockCursor++;
    mockSlots[index] ??= { value: initial };
    return [mockSlots[index].value, (value: unknown) => { mockSlots[index].value = value; }];
  },
  useRef: (initial: unknown) => {
    const index = mockCursor++;
    mockSlots[index] ??= { value: { current: initial } };
    return mockSlots[index].value;
  },
  useCallback: (callback: unknown) => callback,
  useEffect: (effect: () => (() => void) | undefined, deps: readonly unknown[]) => {
    const index = mockCursor++;
    const previous = mockSlots[index];
    if (!previous || deps.some((value, i) => value !== previous.deps?.[i])) {
      previous?.cleanup?.();
      mockSlots[index] = { deps, cleanup: effect() };
    }
  },
}));

function FinancialTipsTestModel() {
  return useFinancialTipsViewModel();
}

function renderViewModel() {
  mockCursor = 0;
  return FinancialTipsTestModel();
}

beforeEach(() => {
  jest.useFakeTimers();
  mockSlots.length = 0;
  jest.clearAllMocks();
});

afterEach(() => {
  mockSlots.forEach((slot) => slot.cleanup?.());
  jest.useRealTimers();
});

test('three unique, complete videos have valid YouTube IDs and the first is selected', () => {
  expect(financialVideos).toHaveLength(3);
  expect(new Set(financialVideos.map((video) => video.id)).size).toBe(3);
  for (const video of financialVideos) {
    expect(video.id).toMatch(/^[a-zA-Z0-9_-]{11}$/);
    expect(video.title.length).toBeGreaterThan(0);
    expect(video.channel.length).toBeGreaterThan(0);
    expect(video.description.length).toBeGreaterThan(0);
  }
  const vm = renderViewModel();
  expect(vm.selectedVideo).toEqual(financialVideos[0]);
  expect(vm.isLoading).toBe(true);
  expect(vm.error).toBeNull();
  expect(selectionFeedback).not.toHaveBeenCalled();
});

test('switching videos clears old state and gives one haptic, including rapid repeat presses', () => {
  const vm = renderViewModel();
  vm.fail(vm.requestKey, 100);
  vm.selectVideo(financialVideos[1].id);
  vm.selectVideo(financialVideos[1].id);
  vm.selectVideo('invalid');
  const selected = renderViewModel();
  expect(selected.selectedVideo).toEqual(financialVideos[1]);
  expect(selected.isLoading).toBe(true);
  expect(selected.error).toBeNull();
  expect(selected.playbackState).toBe(-1);
  expect(selectionFeedback).toHaveBeenCalledTimes(1);
});

test('readiness clears loading and playback events update state without haptics', () => {
  const vm = renderViewModel();
  vm.ready(vm.requestKey);
  vm.changePlayback(vm.requestKey, 1);
  expect(renderViewModel().isLoading).toBe(false);
  expect(renderViewModel().playbackState).toBe(1);
  vm.changePlayback(vm.requestKey, 2);
  vm.changePlayback(vm.requestKey, 999);
  expect(renderViewModel().playbackState).toBe(2);
  jest.advanceTimersByTime(20000);
  expect(renderViewModel().error).toBeNull();
  expect(selectionFeedback).not.toHaveBeenCalled();
});

test.each<PlayerFailure>([2, 5, 100, 101, 150, 153, 'network', 'initialization', 'identity', 'unsupported'])(
  'failure %s ends loading and preserves an actionable error until retry', (code) => {
    const vm = renderViewModel();
    vm.fail(vm.requestKey, code);
    vm.ready(vm.requestKey);
    expect(renderViewModel().isLoading).toBe(false);
    expect(renderViewModel().error).toBe(playerErrorMessage(code));
    expect(selectionFeedback).not.toHaveBeenCalled();
  },
);

test('retry remounts the selected player and ignores callbacks from older requests', () => {
  const vm = renderViewModel();
  vm.fail(vm.requestKey, 153);
  vm.retry();
  const retry = renderViewModel();
  expect(retry.selectedVideo).toEqual(vm.selectedVideo);
  expect(retry.requestKey).not.toBe(vm.requestKey);
  vm.ready(vm.requestKey);
  vm.fail(vm.requestKey, 100);
  vm.changePlayback(vm.requestKey, 1);
  expect(renderViewModel().isLoading).toBe(true);
  expect(renderViewModel().error).toBeNull();
  expect(renderViewModel().playbackState).toBe(-1);
  retry.ready(retry.requestKey);
  expect(renderViewModel().isLoading).toBe(false);
  expect(selectionFeedback).not.toHaveBeenCalled();
});

test('switching back to an earlier video still rejects its old events', () => {
  const first = renderViewModel();
  first.selectVideo(financialVideos[1].id);
  renderViewModel().selectVideo(financialVideos[0].id);
  const returned = renderViewModel();
  expect(returned.requestKey).not.toBe(first.requestKey);
  first.fail(first.requestKey, 100);
  first.ready(first.requestKey);
  expect(renderViewModel().isLoading).toBe(true);
  expect(renderViewModel().error).toBeNull();
});

test('initialization times out and cleanup cancels the retry timer', () => {
  renderViewModel();
  jest.advanceTimersByTime(20000);
  const vm = renderViewModel();
  expect(vm.error).toBe(playerErrorMessage('timeout'));
  vm.retry();
  renderViewModel();
  expect(jest.getTimerCount()).toBe(1);
  mockSlots.forEach((slot) => slot.cleanup?.());
  expect(jest.getTimerCount()).toBe(0);
});

test('HTML uses the official API, supplied app origin, native controls and no autoplay', () => {
  const html = buildPlayerHtml(financialVideos[0].id, 'https://test.financialtips');
  expect(html).toContain('https://www.youtube.com/iframe_api');
  expect(html).toContain('new YT.Player');
  expect(html).toContain('origin:"https://test.financialtips"');
  expect(html).toContain('strict-origin-when-cross-origin');
  expect(html).toContain('autoplay:0,controls:1,playsinline:1');
  expect(html).toContain('onReady:');
  expect(html).toContain('onStateChange:');
  expect(html).toContain('onError:');
  expect(html).toContain('player.pauseVideo()');
  expect(html).toContain('player.destroy()');
  expect(html).not.toContain('playVideo()');
});
