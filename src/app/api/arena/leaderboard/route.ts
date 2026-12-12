import { NextResponse } from 'next/server';
import { z } from 'zod';
import { readBoundedJson, RequestBodyError } from '@/lib/security/request';
import { getSupabaseAdminClient } from '@/lib/supabase/admin';
import { supabaseSigningKey } from '@/lib/supabase/secret';
import { checkSubmissionLimit } from '@/lib/security/submission-limit';
import { gradeArenaRound, startArenaRound } from '@/lib/arena/server-round';
import { authenticatedUser } from '@/lib/account/require-user';

const Track = z.enum(['mixed', 'frontend', 'backend', 'python', 'ai']);
const RoundRequest = z.discriminatedUnion('action', [
  z.object({ action: z.literal('start'), track: Track }),
  z.object({
    action: z.literal('finish'),
    displayName: z.string().trim().min(2).max(50),
    track: Track,
    token: z.string().max(128),
    answers: z.array(z.number().int().min(0).max(3)).length(6),
  }),
]);

export async function GET() {
  const admin = getSupabaseAdminClient();
  if (!admin) {
    return NextResponse.json({ configured: false, entries: [] });
  }

  const weekAgo = new Date(Date.now() - 7 * 86_400_000).toISOString();
  const { data, error } = await admin
    .from('devatlas_arena_scores')
    .select('id, display_name, track, score, correct_count, created_at')
    .not('round_id', 'is', null)
    .gte('created_at', weekAgo)
    .order('score', { ascending: false })
    .limit(25);

  if (error || !data) {
    return NextResponse.json({ configured: false, entries: [] });
  }

  return NextResponse.json({
    configured: true,
    entries: data.map((row) => ({
      id: row.id,
      displayName: row.display_name,
      track: row.track,
      score: row.score,
      correctCount: row.correct_count,
      createdAt: row.created_at,
    })),
  });
}

export async function POST(request: Request) {
  let raw: unknown;
  try {
    raw = await readBoundedJson(request, 8192);
  } catch (error) {
    const status = error instanceof RequestBodyError ? error.status : 400;
    return NextResponse.json({ error: 'invalid_json' }, { status });
  }

  const parsed = RoundRequest.safeParse(raw);
  if (!parsed.success) {
    return NextResponse.json({ error: 'invalid_score' }, { status: 400 });
  }

  const admin = getSupabaseAdminClient();
  const secret = supabaseSigningKey();
  if (!admin || !secret) {
    return NextResponse.json({ ok: true, persisted: false });
  }
  const round = parsed.data;
  if (round.action === 'start') {
    return NextResponse.json(
      { token: startArenaRound(round.track, secret) },
      {
        headers: { 'Cache-Control': 'no-store' },
      },
    );
  }
  const result = gradeArenaRound(round.track, round.token, round.answers, secret);
  if (!result) return NextResponse.json({ error: 'invalid_round' }, { status: 400 });
  const limited = await checkSubmissionLimit(request, 'arena');
  if (limited) return limited;
  const hasSession = request.headers.has('authorization');
  const user = hasSession ? await authenticatedUser(request) : null;
  if (hasSession && !user) {
    return NextResponse.json({ error: 'invalid_session' }, { status: 401 });
  }

  const { error } = await admin.from('devatlas_arena_scores').insert({
    user_id: user?.id ?? null,
    round_id: result.id,
    display_name: round.displayName,
    track: round.track,
    score: result.score,
    correct_count: result.correctCount,
  });

  if (error && error.code !== '23505') {
    return NextResponse.json({ error: 'temporarily_unavailable' }, { status: 503 });
  }
  return NextResponse.json({
    ok: true,
    persisted: true,
    ...(error ? {} : { score: result.score }),
  });
}
