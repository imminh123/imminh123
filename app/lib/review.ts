import { generateText, Output } from 'ai';
import { z } from 'zod';

export type ReviewStyle = 'clean' | 'tighter' | 'hook-first';

export type ReviewVariant = {
  style: ReviewStyle;
  text: string;
  changed: string;
};

export type ReviewInput = {
  body: string;
  quote?: string | null;
  articleTitle?: string | null;
  articleSite?: string | null;
  // Extracted from the HTML already fetched when the link was pasted. Never
  // stored, and never shown to the 'clean' pass.
  articleText?: string | null;
  instruction?: string | null;
};

const model = () => process.env.AI_MODEL || 'openai/gpt-5.6-terra';

const VOICE = `You are editing one short note for a personal website. The author writes casually and in lowercase, mixes in slang, humour, and sometimes Vietnamese. That voice is the point - preserve it.

Hard rules:
- Never add a fact, claim, name, number, or opinion that is not already in the note.
- Never introduce anything from the linked article. You have not read it on the author's behalf; the opinion must stay entirely the author's.
- Keep the note in the same language(s) the author used.
- Output plain text only: no markdown, no surrounding quotes, no preamble or explanation.
- Never rewrite, translate, or reference the author's quoted excerpt. It is verbatim from someone else and must not appear in your output.`;

const CHANGED = `"changed" is one short sentence, at most 12 words, saying what you changed.`;

function articleContext(input: ReviewInput) {
  let parts: string[] = [];
  if (input.articleTitle) parts.push(`Article title: ${input.articleTitle}`);
  if (input.articleSite) parts.push(`Published on: ${input.articleSite}`);
  if (input.articleText) {
    parts.push(
      `Article text (context only - understand what the author is reacting to; do not borrow its wording, framing, or claims):\n${input.articleText}`
    );
  }
  return parts.length ? `\n\n${parts.join('\n')}` : '';
}

function noteBlock(input: ReviewInput) {
  let parts = [`The author's note:\n${input.body}`];
  if (input.quote) {
    parts.push(`Quoted excerpt (immutable, not yours to edit):\n${input.quote}`);
  }
  if (input.instruction) {
    parts.push(`Additional instruction from the author: ${input.instruction}`);
  }
  return parts.join('\n\n');
}

// Deliberately a separate call from the rewrites: the 'clean' variant exists so
// there is always one option that is unmistakably the author's own wording, so
// it never sees the article at all.
async function cleanVariant(input: ReviewInput): Promise<ReviewVariant | null> {
  try {
    let { output } = await generateText({
      model: model(),
      instructions: `${VOICE}

Fix only spelling, grammar, punctuation, and obvious typos. Do not reorder sentences, do not rephrase, do not shorten, do not swap words for smarter ones. If the note is already correct, return it unchanged. ${CHANGED}`,
      prompt: noteBlock({ ...input, articleText: null }),
      output: Output.object({
        schema: z.object({ text: z.string(), changed: z.string() }),
      }),
    });

    return { style: 'clean', text: output.text, changed: output.changed };
  } catch {
    return null;
  }
}

async function rewriteVariants(input: ReviewInput): Promise<ReviewVariant[]> {
  try {
    let { output } = await generateText({
      model: model(),
      instructions: `${VOICE}

Return exactly two rewrites of the note, in this order:
1. style "tighter": the same points in roughly 30% fewer words. Cut hedges, filler, and repetition. Add nothing.
2. style "hook-first": reordered so the sharpest, most arresting line opens, because only the first line is visible in a feed. Same content, same points, nothing new.

Both rewrites reshape the author's existing sentences. Neither may introduce new material. ${CHANGED}`,
      prompt: `${noteBlock(input)}${articleContext(input)}`,
      output: Output.object({
        schema: z.object({
          variants: z.array(
            z.object({
              style: z.enum(['tighter', 'hook-first']),
              text: z.string(),
              changed: z.string(),
            })
          ),
        }),
      }),
    });

    return output.variants.slice(0, 2);
  } catch {
    return [];
  }
}

export async function reviewNote(input: ReviewInput): Promise<ReviewVariant[]> {
  if (!input.body.trim()) {
    return [];
  }

  let [clean, rewrites] = await Promise.all([
    cleanVariant(input),
    rewriteVariants(input),
  ]);

  // One failing call shouldn't lose the other's suggestions.
  return [...(clean ? [clean] : []), ...rewrites];
}
