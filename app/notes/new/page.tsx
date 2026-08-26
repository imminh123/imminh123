import Link from 'next/link';
import { getAuthorState } from 'app/lib/author';
import { getDraftCount } from 'app/db/notes';
import { NoteEditor } from '../editor';
import { PrivateNotice } from '../private-notice';

export const metadata = {
  title: 'New note',
  robots: { index: false, follow: false },
};

export default async function NewNotePage({
  searchParams,
}: {
  searchParams: { url?: string };
}) {
  let { isAuthor, email } = await getAuthorState();
  if (!isAuthor) {
    return <PrivateNotice email={email} />;
  }

  let drafts = await getDraftCount();

  return (
    <section className="max-w-2xl lg:mx-auto">
      <div className="mb-5 flex items-baseline justify-between">
        <h1 className="text-2xl font-medium tracking-tighter">new note</h1>
        {drafts > 0 ? (
          <Link
            href="/notes/drafts"
            className="text-sm text-neutral-500 hover:text-neutral-800 dark:text-neutral-400 dark:hover:text-neutral-200"
          >
            {drafts} draft{drafts === 1 ? '' : 's'}
          </Link>
        ) : null}
      </div>
      <NoteEditor initialUrl={searchParams.url} />
    </section>
  );
}
