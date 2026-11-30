import { createHmac, randomUUID, timingSafeEqual } from 'node:crypto';
import { computeArenaScore, selectArenaQuestions, type ArenaTrack } from './arena-engine';

function signature(secret: string, track: ArenaTrack, round: string) {
  return createHmac('sha256', secret)
    .update('arena-v1:' + track + ':' + round)
    .digest();
}

export function startArenaRound(track: ArenaTrack, secret: string, now = Date.now()) {
  const round = randomUUID() + '.' + now;
  return round + '.' + signature(secret, track, round).toString('base64url');
}

export function gradeArenaRound(
  track: ArenaTrack,
  token: string,
  answers: number[],
  secret: string,
  now = Date.now(),
) {
  const match = /^([a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12})\.(\d{13})\.([\w-]{43})$/.exec(
    token,
  );
  if (!match) return null;
  const [, id, started, mac] = match;
  const expected = signature(secret, track, id + '.' + started);
  const received = Buffer.from(mac, 'base64url');
  if (received.length !== expected.length || !timingSafeEqual(expected, received)) return null;
  const elapsed = now - Number(started);
  if (elapsed < 0 || elapsed > 120_000) return null;

  const questions = selectArenaQuestions(track);
  if (answers.length !== questions.length) return null;
  let correctCount = 0;
  let streak = 0;
  let bestStreak = 0;
  for (const [index, question] of questions.entries()) {
    if (answers[index] === question.correctIndex) {
      correctCount++;
      bestStreak = Math.max(bestStreak, ++streak);
    } else {
      streak = 0;
    }
  }
  const secondsLeft = 120 - Math.floor(elapsed / 1000);
  return { id, correctCount, score: computeArenaScore({ correctCount, bestStreak, secondsLeft }) };
}
