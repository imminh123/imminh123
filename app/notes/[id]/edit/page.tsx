import { notFound } from 'next/navigation';
import { getAuthorState } from 'app/lib/author';
import { getNote } from 'app/db/notes';
import { NoteEditor } from '../../editor';
import { PrivateNotice } from '../../private-notice';

export const metadata = {
  title: 'Edit note',
  robots: { index: false, follow: false },
};

export default async function EditNotePage({
  params,
}: {
  params: { id: string };
}) {
  let { isAuthor, email } = await getAuthorState();
  if (!isAuthor) {
    return <PrivateNotice email={email} />;
  }

  // Uncached read: editing should never show a stale body.
  let note = await getNote(params.id);
  if (!note) {
    notFound();
  }

  return (
    <section className="max-w-2xl lg:mx-auto">
      <h1 className="mb-5 text-2xl font-medium tracking-tighter">edit note</h1>
      <NoteEditor note={note} />
    </section>
  );
}
