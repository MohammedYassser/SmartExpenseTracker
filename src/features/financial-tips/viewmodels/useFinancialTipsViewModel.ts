import { useCallback, useEffect, useRef, useState } from 'react';

import { financialVideos } from '@/features/financial-tips/financialVideos';
import { selectionFeedback } from '@/lib/haptics';

export type PlayerFailure = number | 'network' | 'initialization' | 'timeout' | 'identity' | 'unsupported';

export function playerErrorMessage(code: PlayerFailure): string {
  if (code === 100) return 'This video is unavailable. It may have been removed or made private. Choose another video.';
  if (code === 101 || code === 150) return 'The owner does not allow this video to play here. Choose another video.';
  if (code === 153) return 'YouTube could not verify this app (error 153). Try again or choose another video.';
  if (code === 'network') return 'The video could not load. Check your internet connection and try again.';
  if (code === 'timeout') return 'The player took too long to load. Check your connection and try again.';
  if (code === 'identity') return 'The player could not identify this app. Please try again.';
  if (code === 'unsupported') return 'Embedded videos are available in the iOS and Android application.';
  return 'The YouTube player could not start. Please try again or choose another video.';
}

export function useFinancialTipsViewModel() {
  const [videoId, setVideoId] = useState(financialVideos[0].id);
  const [attempt, setAttempt] = useState(0);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [playbackState, setPlaybackState] = useState(-1);
  const current = useRef({ videoId: financialVideos[0].id, attempt: 0, failed: false });
  const requestKey = `${videoId}:${attempt}`;

  const isCurrent = useCallback((key: string) => {
    return key === `${current.current.videoId}:${current.current.attempt}`;
  }, []);

  const fail = useCallback((key: string, code: PlayerFailure) => {
    if (!isCurrent(key)) return;
    current.current.failed = true;
    setIsLoading(false);
    setError(playerErrorMessage(code));
    setPlaybackState(-1);
  }, [isCurrent]);

  useEffect(() => {
    if (!isLoading || error) return;
    const timer = setTimeout(() => {
      if (requestKey !== `${current.current.videoId}:${current.current.attempt}`) return;
      current.current.failed = true;
      setIsLoading(false);
      setError(playerErrorMessage('timeout'));
    }, 20000);
    return () => clearTimeout(timer);
  }, [requestKey, isLoading, error]);

  function selectVideo(id: string) {
    if (id === current.current.videoId || !financialVideos.some((video) => video.id === id)) return;
    const nextAttempt = current.current.attempt + 1;
    current.current = { videoId: id, attempt: nextAttempt, failed: false };
    setVideoId(id);
    setAttempt(nextAttempt);
    setIsLoading(true);
    setError(null);
    setPlaybackState(-1);
    void selectionFeedback();
  }

  function retry() {
    current.current = { ...current.current, attempt: current.current.attempt + 1, failed: false };
    setAttempt(current.current.attempt);
    setIsLoading(true);
    setError(null);
    setPlaybackState(-1);
  }

  const ready = useCallback((key: string) => {
    if (!isCurrent(key) || current.current.failed) return;
    setIsLoading(false);
    setError(null);
  }, [isCurrent]);

  const changePlayback = useCallback((key: string, state: number) => {
    if (isCurrent(key) && !current.current.failed && [-1, 0, 1, 2, 3, 5].includes(state)) setPlaybackState(state);
  }, [isCurrent]);

  return {
    videos: financialVideos,
    selectedVideo: financialVideos.find((video) => video.id === videoId) ?? financialVideos[0],
    requestKey, isLoading, error, playbackState, selectVideo, retry, ready, fail, changePlayback,
  };
}
