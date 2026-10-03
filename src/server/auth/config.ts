import type { NextAuthConfig } from "next-auth";
import Credentials from "next-auth/providers/credentials";
import Google from "next-auth/providers/google";
import { z } from "zod";

const credentialsSchema = z.object({
  email: z.string().email(),
  password: z.string().min(8),
});

export const authConfig: NextAuthConfig = {
  providers: [
    Google({
      clientId: process.env.GOOGLE_CLIENT_ID ?? "",
      clientSecret: process.env.GOOGLE_CLIENT_SECRET ?? "",
    }),
    Credentials({
      name: "credentials",
      credentials: {
        email: { label: "Email", type: "email" },
        password: { label: "Password", type: "password" },
      },
      async authorize(credentials) {
        const parsed = credentialsSchema.safeParse(credentials);
        if (!parsed.success) return null;

        // Dynamic import to avoid edge runtime issues
        const { verifyCredentials } = await import("./service");
        return verifyCredentials(parsed.data.email, parsed.data.password);
      },
    }),
  ],
  pages: {
    signIn: "/login",
    error: "/login",
  },
  callbacks: {
    authorized({ auth, request: { nextUrl } }) {
      const isLoggedIn = !!auth?.user;
      const isProtected = nextUrl.pathname.startsWith("/dashboard") ||
        nextUrl.pathname.startsWith("/trips/create") ||
        nextUrl.pathname.startsWith("/messages") ||
        nextUrl.pathname.startsWith("/ai") ||
        nextUrl.pathname.startsWith("/settings") ||
        nextUrl.pathname.startsWith("/tenant") ||
        nextUrl.pathname.startsWith("/super-admin");

      if (isProtected && !isLoggedIn) {
        const loginUrl = new URL("/login", nextUrl);
        loginUrl.searchParams.set("callbackUrl", nextUrl.pathname);
        return Response.redirect(loginUrl);
      }

      return true;
    },
    async session({ session, token }) {
      if (token && session.user) {
        session.user.id = token.sub ?? "";
        session.user.role = token.role ?? "USER";
        session.user.username = token.username ?? null;
      }
      return session;
    },
    async jwt({ token, user }) {
      if (user) {
        token.role = user.role ?? "USER";
        token.username = user.username ?? null;
      }
      return token;
    },
  },
  session: { strategy: "jwt" },
  trustHost: true,
};
