import { SignIn, SignOut } from 'app/guestbook/buttons';

export function PrivateNotice({ email }: { email?: string | null }) {
  return (
    <section className="max-w-2xl lg:mx-auto">
      <h1 className="mb-4 text-2xl font-medium tracking-tighter">private</h1>
      <p className="mb-6 text-sm text-neutral-600 dark:text-neutral-400">
        This page is just for me.
      </p>

      {email ? (
        <div className="text-sm text-neutral-600 dark:text-neutral-400">
          <p>
            Signed in as{' '}
            <span className="font-medium text-neutral-900 dark:text-neutral-100">
              {email}
            </span>
            , which isn't the author account. Set{' '}
            <code className="rounded bg-neutral-100 px-1 dark:bg-neutral-800">
              AUTHOR_EMAIL
            </code>{' '}
            to this address to write notes from it.
          </p>
          <SignOut />
        </div>
      ) : (
        <SignIn />
      )}
    </section>
  );
}
