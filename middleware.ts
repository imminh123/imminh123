import { NextRequest, NextResponse } from 'next/server';

// Site-wide lock.
// - Locked by default. Set SITE_LOCKED=false to unlock the whole site.
// - Visitors with the password (SITE_PASSWORD) get in via the browser's
//   Basic Auth prompt (any username).
// - If SITE_PASSWORD is not set, nobody gets in (fails closed).

function unauthorized(withPrompt: boolean) {
  return new NextResponse('This site is currently locked.', {
    status: withPrompt ? 401 : 503,
    headers: {
      'Content-Type': 'text/plain; charset=utf-8',
      'Cache-Control': 'no-store',
      'X-Robots-Tag': 'noindex, nofollow',
      ...(withPrompt
        ? { 'WWW-Authenticate': 'Basic realm="Locked", charset="UTF-8"' }
        : {}),
    },
  });
}

function safeEqual(a: string, b: string) {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

export function middleware(req: NextRequest) {
  if (process.env.SITE_LOCKED === 'false') return NextResponse.next();

  const password = process.env.SITE_PASSWORD;
  if (!password) return unauthorized(false);

  const header = req.headers.get('authorization');
  if (header?.startsWith('Basic ')) {
    try {
      const decoded = atob(header.slice(6));
      const supplied = decoded.slice(decoded.indexOf(':') + 1);
      if (safeEqual(supplied, password)) return NextResponse.next();
    } catch {
      // malformed header -> fall through
    }
  }

  return unauthorized(true);
}

export const config = {
  // Everything, including API routes, pages and static assets.
  matcher: '/:path*',
};
