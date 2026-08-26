'use client';

import Image from 'next/image';
import { useRouter } from 'next/navigation';
import { useCallback, useEffect, useRef, useState } from 'react';
import {
  deleteNote,
  presignImageUpload,
  publishNote,
  requestReview,
  saveNote,
  unfurlLink,
} from 'app/db/note-actions';
import {
  type Note,
  type NoteCategory,
  type NoteImage,
} from 'app/interface/note';
import { type ReviewVariant } from 'app/lib/review';
import { resizeImage } from 'app/lib/resize-image';

type Draft = {
  body: string;
  quote: string;
  category: NoteCategory;
  url: string;
  url_title: string;
  url_site: string;
  url_image: string;
  url_author: string;
  url_excerpt: string;
  images: NoteImage[];
};

const STYLE_LABELS: Record<string, string> = {
  clean: 'your words, cleaned up',
  tighter: 'tighter',
  'hook-first': 'hook first',
};

const AUTOSAVE_MS = 2000;

function toDraft(note?: Note | null, initialUrl?: string): Draft {
  return {
    body: note?.body ?? '',
    quote: note?.quote ?? '',
    category: note?.category ?? 'build',
    url: note?.url ?? initialUrl ?? '',
    url_title: note?.url_title ?? '',
    url_site: note?.url_site ?? '',
    url_image: note?.url_image ?? '',
    url_author: note?.url_author ?? '',
    url_excerpt: note?.url_excerpt ?? '',
    images: note?.images ?? [],
  };
}

const inputClass =
  'w-full rounded-lg border border-neutral-200 bg-white px-3 py-2 text-[15px] text-neutral-900 placeholder:text-neutral-400 focus:border-neutral-400 focus:outline-none dark:border-neutral-700 dark:bg-neutral-900 dark:text-neutral-100 dark:focus:border-neutral-500';

const buttonClass =
  'rounded-lg border border-neutral-200 bg-neutral-50 px-3 py-2 text-sm text-neutral-900 transition-colors hover:bg-neutral-100 disabled:opacity-50 dark:border-neutral-700 dark:bg-neutral-800 dark:text-neutral-100 dark:hover:bg-neutral-700';

export function NoteEditor({
  note,
  initialUrl,
}: {
  note?: Note | null;
  initialUrl?: string;
}) {
  let router = useRouter();
  let [id, setId] = useState<string | null>(note?.id ?? null);
  let [draft, setDraft] = useState<Draft>(() => toDraft(note, initialUrl));
  let [status, setStatus] = useState('');
  let [error, setError] = useState('');
  let [busy, setBusy] = useState(false);
  let [unfurling, setUnfurling] = useState(false);
  let [variants, setVariants] = useState<ReviewVariant[]>([]);
  let [reviewing, setReviewing] = useState(false);
  let [instruction, setInstruction] = useState('');
  // Extracted from the article at paste time and kept in memory only - someone
  // else's article text never goes in the database.
  let articleText = useRef<string | null>(null);
  let savedSnapshot = useRef<string>(JSON.stringify(toDraft(note, initialUrl)));
  let unfurledFor = useRef<string>(note?.url ?? '');

  let update = <K extends keyof Draft>(key: K, value: Draft[K]) =>
    setDraft((current) => ({ ...current, [key]: value }));

  let persist = useCallback(
    async (next: Draft, currentId: string | null) => {
      let result = await saveNote({ id: currentId, ...next });
      savedSnapshot.current = JSON.stringify(next);
      setId(result.id);
      return result.id;
    },
    []
  );

  // Explicit first save creates the row; after that it keeps itself saved so a
  // dead battery mid-note doesn't cost anything.
  useEffect(() => {
    if (!id) return;
    if (JSON.stringify(draft) === savedSnapshot.current) return;

    let timer = setTimeout(async () => {
      try {
        setStatus('saving…');
        await persist(draft, id);
        setStatus('saved');
      } catch {
        setStatus('');
        setError('Autosave failed. Your text is still here - try Save.');
      }
    }, AUTOSAVE_MS);

    return () => clearTimeout(timer);
  }, [draft, id, persist]);

  let runUnfurl = useCallback(async (url: string) => {
    let trimmed = url.trim();
    if (!trimmed || unfurledFor.current === trimmed) return;

    unfurledFor.current = trimmed;
    setUnfurling(true);
    setError('');

    try {
      let meta = await unfurlLink(trimmed);
      articleText.current = meta.articleText;
      setDraft((current) => ({
        ...current,
        url: meta.url,
        url_title: meta.title ?? '',
        url_site: meta.site ?? '',
        url_image: meta.image ?? '',
        url_author: meta.author ?? '',
        url_excerpt: meta.excerpt ?? '',
      }));
    } catch {
      // A blocked or broken link still leaves the fields editable by hand.
      setError("Couldn't read that link. You can fill the title in yourself.");
    } finally {
      setUnfurling(false);
    }
  }, []);

  // Arriving from the iOS share-sheet shortcut: /notes/new?url=...
  useEffect(() => {
    if (initialUrl && !note) {
      runUnfurl(initialUrl);
    }
  }, [initialUrl, note, runUnfurl]);

  async function onSave() {
    setBusy(true);
    setError('');
    try {
      setStatus('saving…');
      await persist(draft, id);
      setStatus('saved');
    } catch (cause) {
      setStatus('');
      setError(cause instanceof Error ? cause.message : 'Could not save.');
    } finally {
      setBusy(false);
    }
  }

  async function onPublish() {
    setBusy(true);
    setError('');
    try {
      let result = await publishNote({ id, ...draft });
      router.push(`/notes/${result.id}`);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Could not publish.');
      setBusy(false);
    }
  }

  async function onDelete() {
    if (!id || !window.confirm('Delete this note?')) return;
    setBusy(true);
    try {
      await deleteNote(id);
      router.push('/');
    } catch {
      setError('Could not delete.');
      setBusy(false);
    }
  }

  async function onReview() {
    setReviewing(true);
    setError('');
    try {
      let result = await requestReview({
        body: draft.body,
        quote: draft.quote,
        articleTitle: draft.url_title,
        articleSite: draft.url_site,
        articleText: articleText.current,
        instruction: instruction.trim() || null,
      });

      setVariants(result);
      if (!result.length) {
        setError('No suggestions came back. Try again in a moment.');
      }
    } catch {
      setError('The review failed. Your note is untouched.');
    } finally {
      setReviewing(false);
    }
  }

  async function onPickImages(files: FileList | null) {
    if (!files?.length) return;
    setBusy(true);
    setError('');

    try {
      for (let file of Array.from(files)) {
        let resized = await resizeImage(file);
        let { uploadUrl, url } = await presignImageUpload(resized.type);

        let response = await fetch(uploadUrl, {
          method: 'PUT',
          body: resized.blob,
          headers: { 'content-type': resized.type },
        });

        if (!response.ok) {
          throw new Error('Upload failed.');
        }

        setDraft((current) => ({
          ...current,
          images: [
            ...current.images,
            {
              url,
              alt: null,
              width: resized.width,
              height: resized.height,
            },
          ],
        }));
      }
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Upload failed.');
    } finally {
      setBusy(false);
    }
  }

  function clearLink() {
    unfurledFor.current = '';
    articleText.current = null;
    setDraft((current) => ({
      ...current,
      url: '',
      url_title: '',
      url_site: '',
      url_image: '',
      url_author: '',
      url_excerpt: '',
    }));
  }

  return (
    <div className="max-w-2xl pb-28 lg:mx-auto">
      <div className="mb-4 flex items-center gap-3">
        <div className="flex gap-1">
          {(['build', 'life'] as NoteCategory[]).map((value) => (
            <button
              key={value}
              type="button"
              onClick={() => update('category', value)}
              className={`rounded px-2 py-1 text-sm transition-colors ${
                draft.category === value
                  ? 'bg-neutral-900 text-white dark:bg-neutral-100 dark:text-neutral-900'
                  : 'bg-neutral-100 text-neutral-500 dark:bg-neutral-800 dark:text-neutral-400'
              }`}
            >
              {value}
            </button>
          ))}
        </div>
        <span className="ml-auto text-xs text-neutral-400">{status}</span>
      </div>

      <textarea
        value={draft.body}
        onChange={(event) => update('body', event.target.value)}
        placeholder="what's your take?"
        rows={8}
        autoFocus={!note}
        className={`${inputClass} resize-y leading-relaxed`}
      />
      {draft.body.length > 1500 ? (
        <p className="mt-1 text-right text-xs text-neutral-400">
          {draft.body.length} characters
        </p>
      ) : null}

      <div className="mt-4 space-y-2">
        <input
          type="url"
          inputMode="url"
          value={draft.url}
          onChange={(event) => update('url', event.target.value)}
          onBlur={(event) => runUnfurl(event.target.value)}
          placeholder="paste the article link (optional)"
          className={inputClass}
        />

        {unfurling ? (
          <p className="text-xs text-neutral-400">reading the link…</p>
        ) : null}

        {draft.url ? (
          <div className="rounded-lg border border-neutral-200 p-3 dark:border-neutral-700">
            <div className="flex items-start gap-3">
              {draft.url_image ? (
                <img
                  src={draft.url_image}
                  alt=""
                  className="h-14 w-14 shrink-0 rounded object-cover"
                />
              ) : null}
              <div className="min-w-0 flex-1 space-y-2">
                <input
                  value={draft.url_title}
                  onChange={(event) => update('url_title', event.target.value)}
                  placeholder="article title"
                  className={`${inputClass} py-1 text-sm`}
                />
                <input
                  value={draft.url_site}
                  onChange={(event) => update('url_site', event.target.value)}
                  placeholder="site"
                  className={`${inputClass} py-1 text-sm`}
                />
              </div>
            </div>
            <button
              type="button"
              onClick={clearLink}
              className="mt-2 text-xs text-neutral-500 hover:text-red-600 dark:text-neutral-400"
            >
              remove link
            </button>
          </div>
        ) : null}

        <textarea
          value={draft.quote}
          onChange={(event) => update('quote', event.target.value)}
          placeholder="paste a line you're reacting to (optional)"
          rows={2}
          className={`${inputClass} text-sm`}
        />
      </div>

      <div className="mt-4">
        <label className={`${buttonClass} inline-block cursor-pointer`}>
          add photos
          <input
            type="file"
            accept="image/*"
            multiple
            className="hidden"
            onChange={(event) => {
              onPickImages(event.target.files);
              event.target.value = '';
            }}
          />
        </label>

        {draft.images.length ? (
          <div className="mt-3 grid grid-cols-3 gap-2">
            {draft.images.map((image, index) => (
              <div
                key={image.url}
                className="relative aspect-square overflow-hidden rounded-lg"
              >
                <Image
                  src={image.url}
                  alt={image.alt ?? ''}
                  fill
                  sizes="120px"
                  className="object-cover"
                />
                <button
                  type="button"
                  onClick={() =>
                    setDraft((current) => ({
                      ...current,
                      images: current.images.filter((_, i) => i !== index),
                    }))
                  }
                  className="absolute right-1 top-1 rounded bg-black/60 px-1.5 text-xs text-white"
                >
                  ×
                </button>
              </div>
            ))}
          </div>
        ) : null}
      </div>

      <div className="mt-6 border-t border-neutral-100 pt-4 dark:border-neutral-800">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={onReview}
            disabled={reviewing || !draft.body.trim()}
            className={buttonClass}
          >
            {reviewing ? 'thinking…' : 'get suggestions'}
          </button>
          <input
            value={instruction}
            onChange={(event) => setInstruction(event.target.value)}
            placeholder="extra instruction (optional)"
            className={`${inputClass} flex-1 py-1 text-sm`}
          />
        </div>

        {variants.length ? (
          <div className="mt-4 space-y-3">
            {variants.map((variant) => (
              <div
                key={variant.style}
                className="rounded-lg border border-neutral-200 p-3 dark:border-neutral-700"
              >
                <div className="mb-2 flex items-center justify-between gap-2">
                  <span className="text-xs uppercase tracking-wide text-neutral-500 dark:text-neutral-400">
                    {STYLE_LABELS[variant.style] ?? variant.style}
                  </span>
                  <button
                    type="button"
                    onClick={() => update('body', variant.text)}
                    className="text-xs text-neutral-900 underline underline-offset-2 dark:text-neutral-100"
                  >
                    use this
                  </button>
                </div>
                <p className="whitespace-pre-wrap text-[15px] leading-relaxed text-neutral-900 dark:text-neutral-100">
                  {variant.text}
                </p>
                {variant.changed ? (
                  <p className="mt-2 text-xs text-neutral-500 dark:text-neutral-400">
                    {variant.changed}
                  </p>
                ) : null}
              </div>
            ))}
          </div>
        ) : null}
      </div>

      {error ? (
        <p className="mt-4 text-sm text-red-600 dark:text-red-400">{error}</p>
      ) : null}

      <div className="fixed inset-x-0 bottom-0 border-t border-neutral-200 bg-white/95 px-4 py-3 backdrop-blur dark:border-neutral-800 dark:bg-[#111010]/95">
        <div className="mx-auto flex max-w-2xl items-center gap-2">
          <button
            type="button"
            onClick={onSave}
            disabled={busy}
            className={buttonClass}
          >
            save
          </button>
          <button
            type="button"
            onClick={onPublish}
            disabled={busy || !draft.body.trim()}
            className="rounded-lg bg-neutral-900 px-4 py-2 text-sm text-white transition-opacity hover:opacity-90 disabled:opacity-50 dark:bg-neutral-100 dark:text-neutral-900"
          >
            {note?.status === 'published' ? 'update' : 'publish'}
          </button>
          {id ? (
            <button
              type="button"
              onClick={onDelete}
              disabled={busy}
              className="ml-auto text-sm text-neutral-500 hover:text-red-600 dark:text-neutral-400"
            >
              delete
            </button>
          ) : null}
        </div>
      </div>
    </div>
  );
}
