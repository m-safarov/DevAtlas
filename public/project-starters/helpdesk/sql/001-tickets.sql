BEGIN;

CREATE TABLE IF NOT EXISTS tickets (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title text NOT NULL CHECK (char_length(btrim(title)) BETWEEN 1 AND 160),
  status text NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'in_progress', 'closed')),
  owner_id uuid NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS tickets_owner_id_idx ON tickets (owner_id);

INSERT INTO tickets (id, title, status, owner_id, created_at) VALUES
  ('11111111-1111-4111-8111-111111111111', 'Reset my password', 'open',
   'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', '2026-01-12T09:00:00.000Z'),
  ('22222222-2222-4222-8222-222222222222', 'Update my billing email', 'in_progress',
   'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb', '2026-01-12T10:00:00.000Z')
ON CONFLICT (id) DO NOTHING;

COMMIT;
