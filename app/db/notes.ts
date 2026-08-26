import { unstable_cache } from 'next/cache';
import { sql } from './postgres';
import { shortId } from 'app/lib/short-id';
import {
  type Note,
  type NoteCategory,
  type NoteInput,
} from 'app/interface/note';

export const NOTES_CACHE_TAG = 'notes';

export const NOTES_PER_PAGE = 20;

// Notes + their images in one round trip, so the feed never fans out per note.
const imagesJson = () => sql`
  COALESCE(
    json_agg(
      json_build_object(
        'url', i.url, 'alt', i.alt, 'width', i.width, 'height', i.height
      )
      ORDER BY i.position, i.id
    ) FILTER (WHERE i.id IS NOT NULL),
    '[]'
  ) AS images
`;

export async function getPublishedNotes({
  category,
  page = 1,
}: {
  category?: NoteCategory;
  page?: number;
}): Promise<{ notes: Note[]; hasMore: boolean }> {
  if (!process.env.POSTGRES_URL) {
    return { notes: [], hasMore: false };
  }

  let offset = (page - 1) * NOTES_PER_PAGE;
  let rows = (await sql`
    SELECT n.*, ${imagesJson()}
    FROM notes n
    LEFT JOIN note_images i ON i.note_id = n.id
    WHERE n.status = 'published'
    ${category ? sql`AND n.category = ${category}` : sql``}
    GROUP BY n.id
    ORDER BY COALESCE(n.published_at, n.created_at) DESC
    LIMIT ${NOTES_PER_PAGE + 1} OFFSET ${offset}
  `) as unknown as Note[];

  return {
    notes: rows.slice(0, NOTES_PER_PAGE),
    hasMore: rows.length > NOTES_PER_PAGE,
  };
}

export async function getNote(id: string): Promise<Note | null> {
  if (!process.env.POSTGRES_URL) {
    return null;
  }

  let rows = (await sql`
    SELECT n.*, ${imagesJson()}
    FROM notes n
    LEFT JOIN note_images i ON i.note_id = n.id
    WHERE n.id = ${id} AND n.status <> 'deleted'
    GROUP BY n.id
  `) as unknown as Note[];

  return rows[0] ?? null;
}

export async function getDraftNotes(): Promise<Note[]> {
  if (!process.env.POSTGRES_URL) {
    return [];
  }

  return (await sql`
    SELECT n.*, ${imagesJson()}
    FROM notes n
    LEFT JOIN note_images i ON i.note_id = n.id
    WHERE n.status = 'draft'
    GROUP BY n.id
    ORDER BY n.updated_at DESC
  `) as unknown as Note[];
}

export async function getDraftCount(): Promise<number> {
  if (!process.env.POSTGRES_URL) {
    return 0;
  }

  let rows = await sql`SELECT count(*)::int AS count FROM notes WHERE status = 'draft'`;
  return rows[0]?.count ?? 0;
}

export async function getPublishedNoteIds(): Promise<
  { id: string; updated_at: string }[]
> {
  if (!process.env.POSTGRES_URL) {
    return [];
  }

  return (await sql`
    SELECT id, updated_at FROM notes WHERE status = 'published'
  `) as unknown as { id: string; updated_at: string }[];
}

// Pages that read the session render dynamically, so the DB is what needs
// caching, not the HTML. Invalidated by revalidateTag(NOTES_CACHE_TAG) on write.
export function getPublishedNotesCached(args: {
  category?: NoteCategory;
  page?: number;
}) {
  return unstable_cache(
    () => getPublishedNotes(args),
    ['notes-feed', args.category ?? 'all', String(args.page ?? 1)],
    { tags: [NOTES_CACHE_TAG], revalidate: 3600 }
  )();
}

export function getNoteCached(id: string) {
  return unstable_cache(() => getNote(id), ['note', id], {
    tags: [NOTES_CACHE_TAG],
    revalidate: 3600,
  })();
}

// --- writes -------------------------------------------------------------
// Auth and cache invalidation live in app/db/note-actions.ts; everything below
// is plain SQL so it can be exercised against a real database.

function nullIfBlank(value: string | null | undefined) {
  let trimmed = value?.trim();
  return trimmed ? trimmed : null;
}

function normalizeCategory(category: string): NoteCategory {
  return category === 'life' ? 'life' : 'build';
}

export async function upsertNote(
  input: NoteInput
): Promise<{ id: string; status: string }> {
  let id = input.id || shortId();
  let fields = {
    body: input.body,
    quote: nullIfBlank(input.quote),
    category: normalizeCategory(input.category),
    url: nullIfBlank(input.url),
    url_title: nullIfBlank(input.url_title),
    url_site: nullIfBlank(input.url_site),
    url_image: nullIfBlank(input.url_image),
    url_author: nullIfBlank(input.url_author),
    url_excerpt: nullIfBlank(input.url_excerpt),
  };

  let status = await sql.begin(async (tx) => {
    let rows = await tx`
      INSERT INTO notes (
        id, body, quote, category, url,
        url_title, url_site, url_image, url_author, url_excerpt
      )
      VALUES (
        ${id}, ${fields.body}, ${fields.quote}, ${fields.category}, ${fields.url},
        ${fields.url_title}, ${fields.url_site}, ${fields.url_image},
        ${fields.url_author}, ${fields.url_excerpt}
      )
      ON CONFLICT (id) DO UPDATE SET
        body = ${fields.body},
        quote = ${fields.quote},
        category = ${fields.category},
        url = ${fields.url},
        url_title = ${fields.url_title},
        url_site = ${fields.url_site},
        url_image = ${fields.url_image},
        url_author = ${fields.url_author},
        url_excerpt = ${fields.url_excerpt},
        updated_at = now()
      RETURNING status
    `;

    await tx`DELETE FROM note_images WHERE note_id = ${id}`;

    if (input.images.length) {
      let imageRows = input.images.map((image, position) => ({
        note_id: id,
        url: image.url,
        alt: nullIfBlank(image.alt),
        width: image.width ?? null,
        height: image.height ?? null,
        position,
      }));

      await tx`
        INSERT INTO note_images ${tx(
          imageRows,
          'note_id',
          'url',
          'alt',
          'width',
          'height',
          'position'
        )}
      `;
    }

    return rows[0]?.status as string;
  });

  return { id, status };
}

export async function markPublished(id: string) {
  await sql`
    UPDATE notes
    SET status = 'published',
        published_at = COALESCE(published_at, now()),
        updated_at = now()
    WHERE id = ${id}
  `;
}

// Soft delete: the feed already filters on status, so a mistap stays
// recoverable with one UPDATE.
export async function markDeleted(id: string) {
  await sql`
    UPDATE notes SET status = 'deleted', updated_at = now() WHERE id = ${id}
  `;
}
