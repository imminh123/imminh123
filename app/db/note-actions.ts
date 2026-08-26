'use server';

import { revalidatePath, revalidateTag } from 'next/cache';
import {
  NOTES_CACHE_TAG,
  markDeleted,
  markPublished,
  upsertNote,
} from './notes';
import { requireAuthor } from 'app/lib/author';
import { unfurl, type Unfurled } from 'app/lib/unfurl';
import { presignNoteImage } from 'app/lib/uploads';
import { reviewNote, type ReviewInput, type ReviewVariant } from 'app/lib/review';
import { type NoteInput } from 'app/interface/note';

function revalidateNote(id: string) {
  revalidateTag(NOTES_CACHE_TAG);
  revalidatePath('/');
  revalidatePath(`/notes/${id}`);
  revalidatePath('/notes/drafts');
}

export async function saveNote(input: NoteInput): Promise<{ id: string }> {
  await requireAuthor();

  let { id, status } = await upsertNote(input);

  // Drafts aren't public, so autosaving one shouldn't bust the feed cache.
  if (status === 'published') {
    revalidateNote(id);
  }

  return { id };
}

export async function publishNote(input: NoteInput): Promise<{ id: string }> {
  await requireAuthor();

  if (!input.body.trim()) {
    throw new Error('A note needs something written in it');
  }

  let { id } = await upsertNote(input);
  await markPublished(id);
  revalidateNote(id);

  return { id };
}

export async function deleteNote(id: string) {
  await requireAuthor();
  await markDeleted(id);
  revalidateNote(id);
}

export async function unfurlLink(url: string): Promise<Unfurled> {
  await requireAuthor();
  return unfurl(url);
}

export async function requestReview(
  input: ReviewInput
): Promise<ReviewVariant[]> {
  await requireAuthor();
  return reviewNote(input);
}

export async function presignImageUpload(contentType: string) {
  await requireAuthor();
  return presignNoteImage(contentType);
}
