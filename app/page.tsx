import Link from 'next/link';
import { getPublishedNotesCached } from 'app/db/notes';
import { currentUserIsAuthor } from 'app/lib/author';
import { type NoteCategory } from 'app/interface/note';
import { CategoryTabs } from './components/notes/category-tabs';
import { NoteCard } from './components/notes/note-card';

function parseCategory(value?: string): NoteCategory | null {
  return value === 'build' || value === 'life' ? value : null;
}

export default async function Page({
  searchParams,
}: {
  searchParams: { c?: string; page?: string };
}) {
  let category = parseCategory(searchParams.c);
  let page = Math.max(1, Number(searchParams.page) || 1);

  let [{ notes, hasMore }, isAuthor] = await Promise.all([
    getPublishedNotesCached({ category: category ?? undefined, page }),
    currentUserIsAuthor(),
  ]);

  let pageHref = (target: number) => {
    let params = new URLSearchParams();
    if (category) params.set('c', category);
    if (target > 1) params.set('page', String(target));
    let query = params.toString();
    return query ? `/?${query}` : '/';
  };

  return (
    <section className="max-w-2xl lg:mx-auto">
      <h1 className="mb-5 text-2xl font-medium tracking-tighter">notes</h1>
      <CategoryTabs active={category} />

      {notes.length === 0 ? (
        <p className="text-sm text-neutral-500 dark:text-neutral-400">
          nothing here yet.
        </p>
      ) : (
        notes.map((note) => (
          <NoteCard key={note.id} note={note} isAuthor={isAuthor} />
        ))
      )}

      {page > 1 || hasMore ? (
        <div className="mt-8 flex justify-between text-sm">
          {page > 1 ? (
            <Link
              href={pageHref(page - 1)}
              className="text-neutral-500 hover:text-neutral-800 dark:text-neutral-400 dark:hover:text-neutral-200"
            >
              ← newer
            </Link>
          ) : (
            <span />
          )}
          {hasMore ? (
            <Link
              href={pageHref(page + 1)}
              className="text-neutral-500 hover:text-neutral-800 dark:text-neutral-400 dark:hover:text-neutral-200"
            >
              older →
            </Link>
          ) : (
            <span />
          )}
        </div>
      ) : null}
    </section>
  );
}
