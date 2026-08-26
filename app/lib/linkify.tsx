import { Fragment } from 'react';

const URL_PATTERN = /(https?:\/\/[^\s<]+[^\s<.,:;"')\]])/g;

// Notes are plain text by design; bare links still deserve to be clickable.
export function linkify(text: string) {
  return text.split(URL_PATTERN).map((part, index) =>
    index % 2 === 1 ? (
      <a
        key={index}
        href={part}
        target="_blank"
        rel="noopener noreferrer"
        className="underline decoration-neutral-400 underline-offset-2 dark:decoration-neutral-600"
      >
        {part.replace(/^https?:\/\//, '')}
      </a>
    ) : (
      <Fragment key={index}>{part}</Fragment>
    )
  );
}
