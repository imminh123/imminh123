import Link from 'next/link';
import { getAuthorState } from 'app/lib/author';
import { getDraftNotes } from 'app/db/notes';
import { NoteCard } from 'app/components/notes/note-card';
import { PrivateNotice } from '../private-notice';

export const metadata = {
  title: 'Drafts',
  robots: { index: false, follow: false },
};

export default async function DraftsPage() {
  let { isAuthor, email } = await getAuthorState();
  if (!isAuthor) {
    return <PrivateNotice email={email} />;
  }

  let drafts = await getDraftNotes();

  return (
    <section className="max-w-2xl lg:mx-auto">
      <div className="mb-5 flex items-baseline justify-between">
        <h1 className="text-2xl font-medium tracking-tighter">drafts</h1>
        <Link
          href="/notes/new"
          className="text-sm text-neutral-500 hover:text-neutral-800 dark:text-neutral-400 dark:hover:text-neutral-200"
        >
          new note
        </Link>
      </div>

      {drafts.length === 0 ? (
        <p className="text-sm text-neutral-500 dark:text-neutral-400">
          no drafts.
        </p>
      ) : (
        drafts.map((note) => (
          <NoteCard key={note.id} note={note} isAuthor linkTime={false} />
        ))
      )}
    </section>
  );
}
