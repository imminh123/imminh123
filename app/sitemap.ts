import { getBlogPosts } from 'app/db/blog';
import { getPublishedNoteIds } from 'app/db/notes';

export default async function sitemap() {
  let blogs = getBlogPosts().map((post) => ({
    url: `https://marshng.dev/blog/${post.slug}`,
    lastModified: post.metadata.publishedAt,
  }));

  let notes = (await getPublishedNoteIds()).map((note) => ({
    url: `https://marshng.dev/notes/${note.id}`,
    lastModified: new Date(note.updated_at).toISOString().split('T')[0],
  }));

  let routes = ['', '/about', '/blog', '/uses', '/work'].map((route) => ({
    url: `https://marshng.dev${route}`,
    lastModified: new Date().toISOString().split('T')[0],
  }));

  return [...routes, ...blogs, ...notes];
}
