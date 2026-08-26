'use client';

import { useEffect, useState } from 'react';

// Fixed zone so the server-rendered string and the client's first render match.
const ZONE = 'Europe/Helsinki';

function absolute(date: Date) {
  return new Intl.DateTimeFormat('en-GB', {
    day: 'numeric',
    month: 'short',
    timeZone: ZONE,
  }).format(date);
}

function relative(date: Date) {
  let minutes = Math.round((Date.now() - date.getTime()) / 60000);

  if (minutes < 1) return 'now';
  if (minutes < 60) return `${minutes}m`;

  let hours = Math.round(minutes / 60);
  if (hours < 24) return `${hours}h`;

  let days = Math.round(hours / 24);
  if (days < 7) return `${days}d`;

  return absolute(date);
}

export function NoteTime({ iso }: { iso: string }) {
  let date = new Date(iso);
  // The feed is cached, so a relative label baked into the HTML would freeze at
  // whatever it said when the page was rendered. Absolute first, relative once
  // the client can compute it against the real clock.
  let [label, setLabel] = useState(() => absolute(date));

  useEffect(() => {
    setLabel(relative(new Date(iso)));
  }, [iso]);

  return <time dateTime={iso}>{label}</time>;
}
