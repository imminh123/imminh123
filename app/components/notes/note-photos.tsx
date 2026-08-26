'use client';

import { useState } from 'react';
import Image from 'next/image';
import Lightbox from 'yet-another-react-lightbox';
import 'yet-another-react-lightbox/styles.css';
import { type NoteImage } from 'app/interface/note';

export function NotePhotos({ images }: { images: NoteImage[] }) {
  let [openAt, setOpenAt] = useState<number | null>(null);

  if (!images.length) return null;

  let single = images.length === 1;

  return (
    <>
      <div
        className={
          single ? 'mt-3' : 'mt-3 grid grid-cols-2 gap-2 sm:grid-cols-3'
        }
      >
        {images.map((image, index) => (
          <button
            key={image.url}
            type="button"
            onClick={() => setOpenAt(index)}
            className={
              single
                ? 'block w-full overflow-hidden rounded-lg'
                : 'relative block aspect-square overflow-hidden rounded-lg'
            }
          >
            {single ? (
              <Image
                src={image.url}
                alt={image.alt ?? ''}
                width={image.width ?? 1600}
                height={image.height ?? 1200}
                sizes="(max-width: 768px) 100vw, 640px"
                className="h-auto w-full object-cover"
              />
            ) : (
              <Image
                src={image.url}
                alt={image.alt ?? ''}
                fill
                sizes="(max-width: 768px) 50vw, 220px"
                className="object-cover"
              />
            )}
          </button>
        ))}
      </div>

      <Lightbox
        open={openAt !== null}
        index={openAt ?? 0}
        close={() => setOpenAt(null)}
        slides={images.map((image) => ({ src: image.url, alt: image.alt ?? '' }))}
      />
    </>
  );
}
