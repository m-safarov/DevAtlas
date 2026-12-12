import { z } from 'zod';
import { requireAdmin } from '@/lib/account/require-admin';
import { isOwnerUser, json, loadAdminUser } from '@/lib/account/admin-users';
import { getSupabaseAdminClient } from '@/lib/supabase/admin';
import { moderationsFor } from '../moderation';

export async function GET(request: Request, { params }: { params: Promise<{ userId: string }> }) {
  const actor = await requireAdmin(request);
  if (!actor.ok) return json({ error: actor.error }, actor.status);
  const { userId } = await params;
  if (!z.string().uuid().safeParse(userId).success) return json({ error: 'user_not_found' }, 404);
  const admin = getSupabaseAdminClient();
  if (!admin) return json({ error: 'unavailable' }, 503);
  try {
    const [user, mods] = await Promise.all([
      loadAdminUser(admin, userId, actor.user),
      moderationsFor(admin, [userId]),
    ]);
    if (!user) return json({ error: 'user_not_found' }, 404);
    return json({
      user: { ...user, moderation: mods.get(userId) ?? null },
      viewer: { id: actor.user.id, isOwner: isOwnerUser(actor.user) },
    });
  } catch {
    return json({ error: 'unavailable' }, 503);
  }
}
