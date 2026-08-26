import postgres from 'postgres';

// Managed Postgres (Neon) requires TLS; a local server usually has none, and
// `ssl: 'allow'` still forces a TLS attempt that a plain local server refuses.
export const isLocalPostgres = (url: string) =>
  /@(localhost|127\.0\.0\.1|\[::1\])[:\/]/.test(url);

export const sql = postgres(process.env.POSTGRES_URL!, {
  ssl: isLocalPostgres(process.env.POSTGRES_URL ?? '') ? false : 'allow',
});
