import Link from 'next/link';
import { type Note } from 'app/interface/note';
import { linkify } from 'app/lib/linkify';
import { AuthorControls } from './author-controls';
import { LinkCard } from './link-card';
import { NotePhotos } from './note-photos';
import { NoteTime } from './note-time';

export function NoteCard({
  note,
  isAuthor = false,
  linkTime = true,
}: {
  note: Note;
  isAuthor?: boolean;
  linkTime?: boolean;
}) {
  let timestamp = note.published_at ?? note.created_at;

  return (
    <article className="border-b border-neutral-100 py-6 first:pt-0 dark:border-neutral-800">
      <div className="mb-2 flex items-center gap-2 text-xs text-neutral-500 dark:text-neutral-400">
        <span className="uppercase tracking-wide">{note.category}</span>
        <span aria-hidden>·</span>
        {linkTime ? (
          <Link href={`/notes/${note.id}`} className="hover:underline">
            <NoteTime iso={timestamp} />
          </Link>
        ) : (
          <NoteTime iso={timestamp} />
        )}
        {note.status === 'draft' ? (
          <span className="rounded bg-neutral-100 px-1.5 py-0.5 dark:bg-neutral-800">
            draft
          </span>
        ) : null}
        {isAuthor ? <AuthorControls id={note.id} /> : null}
      </div>

      {note.quote ? (
        <blockquote className="mb-3 whitespace-pre-wrap border-l-2 border-neutral-300 pl-3 text-[15px] italic text-neutral-600 dark:border-neutral-600 dark:text-neutral-400">
          {note.quote}
        </blockquote>
      ) : null}

      {note.body ? (
        <div className="whitespace-pre-wrap text-[15px] leading-relaxed text-neutral-900 dark:text-neutral-100">
          {linkify(note.body)}
        </div>
      ) : null}

      <LinkCard note={note} />
      <NotePhotos images={note.images} />
    </article>
  );
}
