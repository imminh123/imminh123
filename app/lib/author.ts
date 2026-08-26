import { auth } from 'app/auth';
import { type Session } from 'next-auth';

// Fails closed: with no AUTHOR_EMAIL configured, nobody is the author.
export function isAuthor(session: Session | null) {
  let email = process.env.AUTHOR_EMAIL;
  return Boolean(email && session?.user?.email === email);
}

// Returns the signed-in email too, so the private pages can say *which*
// account is signed in when it isn't the author's.
export async function getAuthorState(): Promise<{
  isAuthor: boolean;
  email: string | null;
}> {
  try {
    let session = await auth();
    return {
      isAuthor: isAuthor(session),
      email: session?.user?.email ?? null,
    };
  } catch {
    return { isAuthor: false, email: null };
  }
}

export async function currentUserIsAuthor() {
  // The feed is the homepage, so a broken or unconfigured auth setup must
  // degrade to "not the author", never to a 500 for visitors.
  try {
    return isAuthor(await auth());
  } catch {
    return false;
  }
}

// Call this at the top of every mutating server action, not just the page.
export async function requireAuthor(): Promise<Session> {
  let session = await auth();
  if (!isAuthor(session)) {
    throw new Error('Unauthorized');
  }
  return session as Session;
}
