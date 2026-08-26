import { type Note } from 'app/interface/note';

export function LinkCard({ note }: { note: Note }) {
  if (!note.url) return null;

  let site = note.url_site ?? hostname(note.url);
  let title = note.url_title ?? note.url;

  return (
    <a
      href={note.url}
      target="_blank"
      rel="noopener noreferrer"
      className="mt-3 flex items-stretch overflow-hidden rounded-lg border border-neutral-200 bg-neutral-50 transition-colors hover:bg-neutral-100 dark:border-neutral-700 dark:bg-neutral-800 dark:hover:bg-neutral-700/60"
    >
      {note.url_image ? (
        // A plain img on purpose: these are 64px thumbnails from arbitrary
        // third-party hosts, so there's nothing to gain from the image
        // optimizer and one less way for a stranger's URL to break the card.
        <img
          src={note.url_image}
          alt=""
          loading="lazy"
          className="h-[72px] w-[72px] shrink-0 object-cover"
        />
      ) : null}
      <div className="min-w-0 px-3 py-2">
        <p className="truncate text-xs text-neutral-500 dark:text-neutral-400">
          {site}
          {note.url_author ? ` · ${note.url_author}` : ''}
        </p>
        <p className="line-clamp-2 text-sm font-medium text-neutral-900 dark:text-neutral-100">
          {title}
        </p>
      </div>
    </a>
  );
}

function hostname(url: string) {
  try {
    return new URL(url).hostname.replace(/^www\./, '');
  } catch {
    return url;
  }
}
