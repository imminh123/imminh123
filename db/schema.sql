-- Full schema for this site. Run once against POSTGRES_URL, e.g.
--   psql "$POSTGRES_URL" -f db/schema.sql
-- Safe to re-run.
--
-- The views/guestbook/redirects tables predate this file: they were created by
-- hand and never checked in. They are reconstructed here from the queries in
-- app/db/*.ts and next.config.mjs, so a fresh database can serve the whole app.

-- Blog view counts: app/db/actions.ts increment(), app/db/queries.tsx
CREATE TABLE IF NOT EXISTS views (
  slug  text PRIMARY KEY,
  count int NOT NULL DEFAULT 0
);

-- Guestbook: app/db/actions.ts, app/db/queries.tsx getGuestbookEntries()
CREATE TABLE IF NOT EXISTS guestbook (
  id         serial PRIMARY KEY,
  email      text NOT NULL,
  body       text NOT NULL,
  created_by text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- Redirects, read at build time by next.config.mjs
CREATE TABLE IF NOT EXISTS redirects (
  source      text PRIMARY KEY,
  destination text NOT NULL,
  permanent   boolean NOT NULL DEFAULT false
);

-- Notes feed

CREATE TABLE IF NOT EXISTS notes (
  id           text PRIMARY KEY,
  body         text NOT NULL DEFAULT '',
  quote        text,
  category     text NOT NULL DEFAULT 'build' CHECK (category IN ('build', 'life')),
  status       text NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'published', 'deleted')),
  url          text,
  url_title    text,
  url_site     text,
  url_image    text,
  url_author   text,
  url_excerpt  text,
  published_at timestamptz,
  created_at   timestamptz NOT NULL DEFAULT now(),
  updated_at   timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS notes_feed_idx ON notes (status, published_at DESC);
CREATE INDEX IF NOT EXISTS notes_category_feed_idx ON notes (status, category, published_at DESC);
CREATE INDEX IF NOT EXISTS notes_drafts_idx ON notes (status, updated_at DESC);

CREATE TABLE IF NOT EXISTS note_images (
  id       serial PRIMARY KEY,
  note_id  text NOT NULL REFERENCES notes (id) ON DELETE CASCADE,
  url      text NOT NULL,
  alt      text,
  width    int,
  height   int,
  position int NOT NULL DEFAULT 0
);

CREATE INDEX IF NOT EXISTS note_images_note_idx ON note_images (note_id, position);
