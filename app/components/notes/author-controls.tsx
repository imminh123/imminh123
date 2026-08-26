'use client';

import Link from 'next/link';
import { useTransition } from 'react';
import { deleteNote } from 'app/db/note-actions';

// Only ever rendered when the session matches AUTHOR_EMAIL, so visitors never
// see these. Finding an opaque note id by hand on a phone is miserable.
export function AuthorControls({ id }: { id: string }) {
  let [pending, startTransition] = useTransition();

  return (
    <span className="ml-auto flex items-center gap-3">
      <Link
        href={`/notes/${id}/edit`}
        className="text-neutral-500 hover:text-neutral-800 dark:text-neutral-400 dark:hover:text-neutral-200"
      >
        edit
      </Link>
      <button
        type="button"
        disabled={pending}
        onClick={() => {
          if (!window.confirm('Delete this note?')) return;
          startTransition(() => {
            deleteNote(id);
          });
        }}
        className="text-neutral-500 hover:text-red-600 disabled:opacity-50 dark:text-neutral-400 dark:hover:text-red-400"
      >
        {pending ? 'deleting…' : 'delete'}
      </button>
    </span>
  );
}
