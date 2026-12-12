'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import type { ArenaTrack } from '@/lib/arena/arena-engine';
import { accountHeaders } from '@/lib/supabase/session';

type LeaderboardRow = { id: string; displayName: string; score: number };
type Leaderboard = { configured: boolean | null; entries: LeaderboardRow[] };
type Round = { track: ArenaTrack; controller: AbortController; token: Promise<string | null> };

const endpoint = '/api/arena/leaderboard';

function requestSignal(controller: AbortController) {
  return AbortSignal.any([controller.signal, AbortSignal.timeout(15_000)]);
}

async function readLeaderboard(signal: AbortSignal): Promise<Leaderboard> {
  try {
    const response = await fetch(endpoint, { signal, cache: 'no-store' });
    if (!response.ok) throw new Error('Leaderboard unavailable');
    const { configured, entries } = await response.json();
    return { configured: configured === true, entries: Array.isArray(entries) ? entries : [] };
  } catch {
    return { configured: false, entries: [] };
  }
}

async function startRound(track: ArenaTrack, controller: AbortController): Promise<string | null> {
  const response = await fetch(endpoint, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ action: 'start', track }),
    signal: requestSignal(controller),
  });
  if (!response.ok) return null;
  const { token } = await response.json();
  return typeof token === 'string' ? token : null;
}

export function useArenaLeaderboard(userId: string | null, displayName: string) {
  const [board, setBoard] = useState<Leaderboard>({ configured: null, entries: [] });
  const [rankedScore, setRankedScore] = useState<number | null>(null);
  const refresh = useRef<AbortController | null>(null);
  const round = useRef<Round | null>(null);

  const loadBoard = useCallback(() => {
    refresh.current?.abort();
    const controller = new AbortController();
    refresh.current = controller;
    void readLeaderboard(requestSignal(controller)).then((data) => {
      if (!controller.signal.aborted) setBoard(data);
    });
  }, []);

  useEffect(() => {
    loadBoard();
    return () => {
      refresh.current?.abort();
      round.current?.controller.abort();
    };
  }, [loadBoard, userId]);

  function beginRound(track: ArenaTrack) {
    round.current?.controller.abort();
    setRankedScore(null);
    const controller = new AbortController();
    const token = startRound(track, controller).catch(() => null);
    round.current = { track, controller, token };
  }

  async function submitScore(answers: number[]) {
    const active = round.current;
    if (!active) return;
    const token = await active.token;
    if (!token || active.controller.signal.aborted) return;
    try {
      const signal = requestSignal(active.controller);
      const headers = await accountHeaders(userId, signal);
      const response = await fetch(endpoint, {
        method: 'POST',
        headers,
        signal,
        redirect: 'error',
        body: JSON.stringify({
          action: 'finish',
          displayName,
          track: active.track,
          token,
          answers,
        }),
      });
      if (!response.ok) return;
      const result = await response.json();
      if (signal.aborted) return;
      if (typeof result.score === 'number') setRankedScore(result.score);
      loadBoard();
    } catch {
      // The practice result remains available while the leaderboard is offline.
    }
  }

  return {
    boardConfigured: board.configured,
    leaderboard: board.entries,
    rankedScore,
    beginRound,
    submitScore,
  };
}
