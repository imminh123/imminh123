import NextAuth from 'next-auth';
import GitHub from 'next-auth/providers/github';

export const {
  handlers: { GET, POST },
  auth,
} = NextAuth({
  providers: [
    GitHub({
      clientId: process.env.OAUTH_CLIENT_KEY as string,
      clientSecret: process.env.OAUTH_CLIENT_SECRET as string,
      // GitHub returns an RFC 9207 `iss` parameter on the callback, which the
      // pinned next-auth@5.0.0-beta.3 compares against a placeholder issuer
      // ("https://authjs.dev") and rejects. Declaring the real issuer makes the
      // check pass; it does not trigger OIDC discovery, since the GitHub
      // provider defines its own token/userinfo URLs.
      issuer: 'https://github.com/login/oauth',
    }),
  ],
});
