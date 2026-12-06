import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { AppState, AppStateStatus } from 'react-native';
import { createAudioPlayer, setAudioModeAsync } from 'expo-audio';
import type { AudioPlayer, AudioStatus } from 'expo-audio';
import type { Track, RepeatMode } from '@/types';
import { recordPlay } from '@/lib/stats';
import { loadPlayerState, savePlayerState } from '@/lib/storage';

type PlayerContextValue = {
  currentTrack: Track | null;
  queue: Track[];
  isPlaying: boolean;
  positionMillis: number;
  durationMillis: number;
  repeatMode: RepeatMode;
  shuffle: boolean;
  playTrack: (track: Track, queue?: Track[], options?: { autoPlay?: boolean; startPositionMillis?: number }) => Promise<void>;
  togglePlayPause: () => Promise<void>;
  seekTo: (millis: number) => Promise<void>;
  playNext: () => Promise<void>;
  playPrevious: () => Promise<void>;
  setRepeatMode: (mode: RepeatMode) => void;
  toggleShuffle: () => void;
  cycleRepeatMode: () => void;
};

const PlayerContext = createContext<PlayerContextValue | null>(null);

function shuffleArray<T>(items: T[]): T[] {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

function makeShuffledQueue(queue: Track[], current: Track | null): Track[] {
  if (!current || queue.length <= 1) return shuffleArray(queue);
  const rest = queue.filter((t) => !(t.id === current.id && t.uri === current.uri));
  return [current, ...shuffleArray(rest)];
}

export function PlayerProvider({ children }: { children: React.ReactNode }) {
  const playerRef = useRef<AudioPlayer | null>(null);
  const [currentTrack, setCurrentTrack] = useState<Track | null>(null);
  const [baseQueue, setBaseQueue] = useState<Track[]>([]);
  const [playbackQueue, setPlaybackQueue] = useState<Track[]>([]);
  const [isPlaying, setIsPlaying] = useState(false);
  const [positionMillis, setPositionMillis] = useState(0);
  const [durationMillis, setDurationMillis] = useState(0);
  const [repeatMode, setRepeatMode] = useState<RepeatMode>('off');
  const [shuffle, setShuffle] = useState(false);
  const [restored, setRestored] = useState(false);

  const baseQueueRef = useRef<Track[]>([]);
  const playbackQueueRef = useRef<Track[]>([]);
  const currentRef = useRef<Track | null>(null);
  const recordedRef = useRef<string | null>(null);
  const repeatRef = useRef<RepeatMode>('off');
  const shuffleRef = useRef(false);
  const positionRef = useRef(0);
  const pendingSeekMillisRef = useRef<number | null>(null);
  const finishedHandledRef = useRef(false);

  useEffect(() => { baseQueueRef.current = baseQueue; }, [baseQueue]);
  useEffect(() => { playbackQueueRef.current = playbackQueue; }, [playbackQueue]);
  useEffect(() => { currentRef.current = currentTrack; }, [currentTrack]);
  useEffect(() => { repeatRef.current = repeatMode; }, [repeatMode]);
  useEffect(() => { shuffleRef.current = shuffle; }, [shuffle]);
  useEffect(() => { positionRef.current = positionMillis; }, [positionMillis]);

  const persistState = useCallback(async () => {
    const state = {
      currentTrack: currentRef.current,
      queue: baseQueueRef.current,
      positionMillis: positionRef.current,
      repeatMode: repeatRef.current,
      shuffle: shuffleRef.current,
    };
    await savePlayerState(state);
  }, []);

  const unloadCurrent = useCallback(() => {
    const player = playerRef.current;
    playerRef.current = null;
    pendingSeekMillisRef.current = null;
    if (player) {
      try {
        player.pause();
      } catch {}
      try {
        player.remove();
      } catch {}
    }
  }, []);

  useEffect(() => {
    void setAudioModeAsync({
      playsInSilentMode: true,
      shouldPlayInBackground: false,
      interruptionMode: 'duckOthers',
    }).catch(() => {});
    return () => {
      unloadCurrent();
    };
  }, [unloadCurrent]);

  const onStatusUpdate = useCallback((status: AudioStatus) => {
    if (status.error) {
      setIsPlaying(false);
      return;
    }
    if (!status.isLoaded) {
      return;
    }

    if (!status.didJustFinish) {
      finishedHandledRef.current = false;
    }

    const posMs = Math.round(status.currentTime * 1000);
    setPositionMillis(posMs);

    const fallbackDur = currentRef.current?.duration ? currentRef.current.duration * 1000 : 0;
    const durMs = status.duration > 0 ? Math.round(status.duration * 1000) : fallbackDur;
    setDurationMillis(durMs);
    setIsPlaying(status.playing);

    if (pendingSeekMillisRef.current != null) {
      const target = pendingSeekMillisRef.current;
      pendingSeekMillisRef.current = null;
      void playerRef.current?.seekTo(target / 1000).catch(() => {});
    }

    const track = currentRef.current;
    if (track) {
      const threshold = Math.min(30000, durMs * 0.5);
      if (durMs > 0 && posMs >= threshold && recordedRef.current !== track.id + ':' + track.uri) {
        recordedRef.current = track.id + ':' + track.uri;
        void recordPlay({
          trackId: track.id,
          trackTitle: track.title,
          artist: track.artist,
          uri: track.uri,
        });
      }
    }

    if (status.didJustFinish && !status.loop) {
      if (finishedHandledRef.current) return;
      finishedHandledRef.current = true;
      const q = playbackQueueRef.current;
      const cur = currentRef.current;
      if (!cur || q.length === 0) {
        setIsPlaying(false);
        return;
      }
      if (repeatRef.current === 'one') {
        const player = playerRef.current;
        if (player) {
          void player.seekTo(0).then(() => player.play()).catch(() => {});
        }
        return;
      }
      const idx = q.findIndex((t) => t.id === cur.id && t.uri === cur.uri);
      const nextIdx = idx >= 0 ? idx + 1 : -1;
      if (nextIdx >= 0 && nextIdx < q.length) {
        void loadAndPlayInternal(q[nextIdx], baseQueueRef.current, { autoPlay: true, preservePlaybackQueue: true });
      } else if (repeatRef.current === 'all' && q.length > 0) {
        void loadAndPlayInternal(q[0], baseQueueRef.current, { autoPlay: true, preservePlaybackQueue: true });
      } else {
        setIsPlaying(false);
        void persistState();
      }
    }
  }, [persistState]);

  const loadAndPlayInternal = async (
    track: Track,
    newBaseQueue: Track[],
    options?: { autoPlay?: boolean; startPositionMillis?: number; preservePlaybackQueue?: boolean }
  ) => {
    const autoPlay = options?.autoPlay ?? true;
    const startPositionMillis = options?.startPositionMillis ?? 0;
    try {
      unloadCurrent();
      recordedRef.current = null;
      finishedHandledRef.current = false;
      pendingSeekMillisRef.current = startPositionMillis > 0 ? startPositionMillis : null;

      const nextBase = newBaseQueue.length ? newBaseQueue : [track];
      setBaseQueue(nextBase);
      baseQueueRef.current = nextBase;

      let nextPlayback = nextBase;
      if (options?.preservePlaybackQueue && playbackQueueRef.current.length) {
        nextPlayback = playbackQueueRef.current;
      } else if (shuffleRef.current) {
        nextPlayback = makeShuffledQueue(nextBase, track);
      }
      setPlaybackQueue(nextPlayback);
      playbackQueueRef.current = nextPlayback;

      setCurrentTrack(track);
      currentRef.current = track;
      setPositionMillis(startPositionMillis);
      setDurationMillis(track.duration ? track.duration * 1000 : 0);

      const player = createAudioPlayer({ uri: track.uri }, { updateInterval: 400 });
      player.loop = false;
      player.addListener('playbackStatusUpdate', onStatusUpdate);
      playerRef.current = player;
      if (autoPlay) {
        player.play();
      }
      await persistState();
    } catch {
      setIsPlaying(false);
    }
  };

  const playTrack = useCallback(async (track: Track, newQueue?: Track[], options?: { autoPlay?: boolean; startPositionMillis?: number }) => {
    await loadAndPlayInternal(track, newQueue ?? [track], options);
  }, [onStatusUpdate, persistState]);

  // Restore persisted state once on mount
  useEffect(() => {
    let cancelled = false;
    (async () => {
      const saved = await loadPlayerState();
      if (cancelled) return;
      if (saved && saved.currentTrack && saved.queue.length > 0) {
        setRepeatMode(saved.repeatMode);
        setShuffle(saved.shuffle);
        repeatRef.current = saved.repeatMode;
        shuffleRef.current = saved.shuffle;
        const pos = Math.max(0, saved.positionMillis || 0);
        await loadAndPlayInternal(saved.currentTrack, saved.queue, {
          autoPlay: false,
          startPositionMillis: pos,
        });
      }
      if (!cancelled) setRestored(true);
    })();
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Persist on app background
  useEffect(() => {
    const sub = AppState.addEventListener('change', (state: AppStateStatus) => {
      if (state !== 'active') {
        void persistState();
      }
    });
    return () => sub.remove();
  }, [persistState]);

  const togglePlayPause = useCallback(async () => {
    const player = playerRef.current;
    if (!player || !player.isLoaded) return;
    if (player.playing) {
      player.pause();
      await persistState();
    } else {
      player.play();
    }
  }, [persistState]);

  const seekTo = useCallback(async (millis: number) => {
    const player = playerRef.current;
    if (!player) return;
    try {
      await player.seekTo(millis / 1000);
      positionRef.current = millis;
      await persistState();
    } catch {}
  }, [persistState]);

  const playNext = useCallback(async () => {
    const q = playbackQueueRef.current;
    const cur = currentRef.current;
    if (!cur || q.length === 0) return;
    const idx = q.findIndex((t) => t.id === cur.id && t.uri === cur.uri);
    const nextIdx = idx >= 0 ? idx + 1 : 0;
    if (nextIdx < q.length) {
      await loadAndPlayInternal(q[nextIdx], baseQueueRef.current, { autoPlay: true, preservePlaybackQueue: true });
    } else if (repeatRef.current === 'all' && q.length > 0) {
      await loadAndPlayInternal(q[0], baseQueueRef.current, { autoPlay: true, preservePlaybackQueue: true });
    }
  }, [onStatusUpdate, persistState]);

  const playPrevious = useCallback(async () => {
    const q = playbackQueueRef.current;
    const cur = currentRef.current;
    if (!cur || q.length === 0) return;
    if (positionRef.current > 3000) {
      await seekTo(0);
      return;
    }
    const idx = q.findIndex((t) => t.id === cur.id && t.uri === cur.uri);
    const prevIdx = idx > 0 ? idx - 1 : q.length - 1;
    if (prevIdx >= 0) {
      await loadAndPlayInternal(q[prevIdx], baseQueueRef.current, { autoPlay: true, preservePlaybackQueue: true });
    }
  }, [seekTo, onStatusUpdate, persistState]);

  const toggleShuffle = useCallback(() => {
    setShuffle((prev) => {
      const next = !prev;
      shuffleRef.current = next;
      const cur = currentRef.current;
      const base = baseQueueRef.current;
      const nextPlayback = next ? makeShuffledQueue(base, cur) : [...base];
      setPlaybackQueue(nextPlayback);
      playbackQueueRef.current = nextPlayback;
      void persistState();
      return next;
    });
  }, [persistState]);

  const cycleRepeatMode = useCallback(() => {
    setRepeatMode((prev) => {
      const next: RepeatMode = prev === 'off' ? 'all' : prev === 'all' ? 'one' : 'off';
      repeatRef.current = next;
      void persistState();
      return next;
    });
  }, [persistState]);

  const value = useMemo(
    () => ({
      currentTrack,
      queue: baseQueue,
      isPlaying,
      positionMillis,
      durationMillis,
      repeatMode,
      shuffle,
      playTrack,
      togglePlayPause,
      seekTo,
      playNext,
      playPrevious,
      setRepeatMode,
      toggleShuffle,
      cycleRepeatMode,
    }),
    [currentTrack, baseQueue, isPlaying, positionMillis, durationMillis, repeatMode, shuffle, playTrack, togglePlayPause, seekTo, playNext, playPrevious, toggleShuffle, cycleRepeatMode]
  );

  return <PlayerContext.Provider value={value}>{children}</PlayerContext.Provider>;
}

export function usePlayer() {
  const ctx = useContext(PlayerContext);
  if (!ctx) throw new Error('usePlayer must be used within PlayerProvider');
  return ctx;
}
