import { notFound } from 'next/navigation';
import { type Metadata } from 'next';
import { getNoteCached } from 'app/db/notes';
import { currentUserIsAuthor } from 'app/lib/author';
import { NoteCard } from 'app/components/notes/note-card';

function preview(body: string, limit = 100) {
  let text = body.replace(/\s+/g, ' ').trim();
  return text.length > limit ? `${text.slice(0, limit - 1)}…` : text;
}

export async function generateMetadata({
  params,
}: {
  params: { id: string };
}): Promise<Metadata> {
  let note = await getNoteCached(params.id);
  if (!note) return {};

  let title = preview(note.body, 60) || 'Note';
  let description = note.url_title
    ? `On "${note.url_title}"`
    : preview(note.body, 160);

  return {
    title,
    description,
    openGraph: {
      title,
      description,
      type: 'article',
      publishedTime: note.published_at ?? note.created_at,
      url: `https://marshng.dev/notes/${note.id}`,
      images: [
        {
          url: `/og?title=${encodeURIComponent(preview(note.body, 100))}`,
        },
      ],
    },
  };
}

export default async function NotePage({ params }: { params: { id: string } }) {
  let [note, isAuthor] = await Promise.all([
    getNoteCached(params.id),
    currentUserIsAuthor(),
  ]);

  // Drafts are reachable by their own URL, but only by the author.
  if (!note || (note.status !== 'published' && !isAuthor)) {
    notFound();
  }

  return (
    <section className="max-w-2xl lg:mx-auto">
      <NoteCard note={note} isAuthor={isAuthor} linkTime={false} />
    </section>
  );
}
