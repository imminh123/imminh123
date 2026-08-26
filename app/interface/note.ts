export type NoteCategory = 'build' | 'life';
export type NoteStatus = 'draft' | 'published' | 'deleted';

export type NoteImage = {
  url: string;
  alt: string | null;
  width: number | null;
  height: number | null;
};

export type Note = {
  id: string;
  body: string;
  quote: string | null;
  category: NoteCategory;
  status: NoteStatus;
  url: string | null;
  url_title: string | null;
  url_site: string | null;
  url_image: string | null;
  url_author: string | null;
  url_excerpt: string | null;
  published_at: string | null;
  created_at: string;
  updated_at: string;
  images: NoteImage[];
};

export type NoteInput = {
  id?: string | null;
  body: string;
  quote?: string | null;
  category: NoteCategory;
  url?: string | null;
  url_title?: string | null;
  url_site?: string | null;
  url_image?: string | null;
  url_author?: string | null;
  url_excerpt?: string | null;
  images: NoteImage[];
};
