// Fetches an article once and pulls out both the card metadata (stored on the
// note) and the readable body text (passed to the AI review, never stored).

export type Unfurled = {
  url: string;
  title: string | null;
  site: string | null;
  image: string | null;
  author: string | null;
  excerpt: string | null;
  articleText: string | null;
};

const ARTICLE_WORD_CAP = 2000;

const ENTITIES: Record<string, string> = {
  amp: '&',
  lt: '<',
  gt: '>',
  quot: '"',
  apos: "'",
  nbsp: ' ',
  hellip: '…',
  mdash: '—',
  ndash: '–',
  rsquo: '’',
  lsquo: '‘',
  rdquo: '”',
  ldquo: '“',
};

function decodeEntities(value: string) {
  return value
    .replace(/&#x([0-9a-f]+);/gi, (_, hex) =>
      String.fromCodePoint(parseInt(hex, 16))
    )
    .replace(/&#(\d+);/g, (_, dec) => String.fromCodePoint(Number(dec)))
    .replace(/&([a-z]+);/gi, (match, name) => ENTITIES[name.toLowerCase()] ?? match);
}

function clean(value: string | null | undefined) {
  if (!value) return null;
  let text = decodeEntities(value).replace(/\s+/g, ' ').trim();
  return text.length ? text : null;
}

function parseMetaTags(html: string) {
  let tags: Record<string, string> = {};

  for (let tag of html.match(/<meta\s[^>]*>/gi) ?? []) {
    let key =
      tag.match(/(?:property|name)\s*=\s*["']([^"']+)["']/i)?.[1] ??
      tag.match(/(?:property|name)\s*=\s*([^\s>"']+)/i)?.[1];
    let content =
      tag.match(/content\s*=\s*["']([^"']*)["']/i)?.[1] ??
      tag.match(/content\s*=\s*([^\s>"']+)/i)?.[1];

    if (key && content && !(key.toLowerCase() in tags)) {
      tags[key.toLowerCase()] = content;
    }
  }

  return tags;
}

function extractArticleText(html: string) {
  let scoped =
    html.match(/<article[^>]*>([\s\S]*?)<\/article>/i)?.[1] ??
    html.match(/<main[^>]*>([\s\S]*?)<\/main>/i)?.[1] ??
    html.match(/<body[^>]*>([\s\S]*?)<\/body>/i)?.[1] ??
    html;

  let text = scoped
    .replace(
      /<(script|style|noscript|svg|nav|header|footer|aside|form|figure)[^>]*>[\s\S]*?<\/\1>/gi,
      ' '
    )
    .replace(/<\/(p|div|h[1-6]|li|blockquote|br)>/gi, '\n')
    .replace(/<[^>]+>/g, ' ');

  text = decodeEntities(text)
    .replace(/[ \t\r\f\v]+/g, ' ')
    .replace(/\n\s*\n\s*\n+/g, '\n\n')
    .split('\n')
    .map((line) => line.trim())
    .join('\n')
    .trim();

  if (!text) return null;

  let words = text.split(/\s+/);
  return words.length > ARTICLE_WORD_CAP
    ? words.slice(0, ARTICLE_WORD_CAP).join(' ')
    : text;
}

export async function unfurl(rawUrl: string): Promise<Unfurled> {
  let url = new URL(rawUrl.trim());
  if (url.protocol !== 'http:' && url.protocol !== 'https:') {
    throw new Error('Only http(s) links are supported');
  }

  let hostname = url.hostname.replace(/^www\./, '');
  // Every field is optional on purpose: a paywall or a bot-block should degrade
  // the card, not fail the paste.
  let empty: Unfurled = {
    url: url.toString(),
    title: null,
    site: hostname,
    image: null,
    author: null,
    excerpt: null,
    articleText: null,
  };

  let html: string;
  try {
    let res = await fetch(url, {
      headers: {
        'user-agent':
          'Mozilla/5.0 (compatible; marshng.dev/notes; +https://marshng.dev)',
        accept: 'text/html,application/xhtml+xml',
      },
      signal: AbortSignal.timeout(8000),
      redirect: 'follow',
    });

    if (!res.ok) return empty;

    let type = res.headers.get('content-type') ?? '';
    if (type && !type.includes('html')) return empty;

    html = (await res.text()).slice(0, 1_500_000);
  } catch {
    return empty;
  }

  let tags = parseMetaTags(html);
  let author = clean(tags['article:author'] ?? tags['author']);

  return {
    url: url.toString(),
    title:
      clean(tags['og:title'] ?? tags['twitter:title']) ??
      clean(html.match(/<title[^>]*>([\s\S]*?)<\/title>/i)?.[1]),
    site: clean(tags['og:site_name']) ?? hostname,
    image: resolveImage(
      clean(tags['og:image'] ?? tags['og:image:url'] ?? tags['twitter:image']),
      url
    ),
    // article:author is a profile URL about as often as it is a name.
    author: author && !/^https?:\/\//i.test(author) ? author : null,
    excerpt: clean(
      tags['og:description'] ?? tags['twitter:description'] ?? tags['description']
    ),
    articleText: extractArticleText(html),
  };
}

function resolveImage(image: string | null, base: URL) {
  if (!image) return null;
  try {
    return new URL(image, base).toString();
  } catch {
    return null;
  }
}
