import type { NextRequest } from "next/server";

import { NextResponse } from "next/server";
import { getSessionCookie } from "better-auth/cookies";

import { getSession, setActiveChurch } from "@/api/auth-api/client";
import { CHURCH_PARAM, CHURCH_SWITCHED_COOKIE } from "@/lib/church-switched";
import { getEnv } from "@/lib/env/server";
import {
  RETURN_PATH_HEADER,
  safeReturnPath,
  signInHref,
} from "@/lib/return-path";

// better-auth's endpoints, forwarded to auth-server. Done here rather than in next.config.mjs's
// rewrites() because those are evaluated once at `next build` and frozen into
// routes-manifest.json (verified), which would bake auth-server's address into the image.
// Middleware runs per request, so the destination is read from the env at runtime. Both paths
// end in the same Next.js proxyRequest(), so headers, cookies and streaming behave the same.
const AUTH_API_PREFIX = "/api/auth/";

const PUBLIC_PATHS = new Set([
  "/sign-in",
  "/sign-up",
  "/needs-verification",
  "/forgot-password",
]);
// Unlike PUBLIC_PATHS, this stays reachable regardless of session state - an already-logged-in
// user clicking an invite link still needs to hit this page (it immediately consumes the invite
// in that case), not get bounced to "/" before the activation call ever runs. /reset-password
// carries the same requirement for the same reason: the reset token lives in the query string,
// and PUBLIC_PATHS's redirect-away-if-authenticated behavior would drop that query string before
// the token could ever be consumed. /verify-email likewise: its token is in the query string, and
// the page itself handles an already-signed-in or already-verified visitor.
const ALWAYS_ALLOWED_PATHS = new Set([
  "/accept-invite",
  "/reset-password",
  "/verify-email",
]);

// better-auth's session cookies, with or without the __Secure- prefix it adds in production.
// session_data can be chunked (session_data.0, ...).
const SESSION_COOKIE =
  /^(__Secure-)?better-auth[.-](session_token|session_data|dont_remember)/;

// A cookie the browser still has can be stale: its session was deleted or the secret was rotated.
// Only auth-server can tell, so a public page asks it before sending the visitor to "/". Redirecting
// on the cookie alone is a loop: "/" finds no session and sends them back here. Any failure (a 429,
// auth-server down) shows the public page and keeps the cookie, since the session may still be good.
async function handleSessionCookieOnPublicPath(request: NextRequest) {
  let session;

  try {
    session = await getSession(request.headers.get("cookie") ?? "", {
      forwardedFor: request.headers.get("x-forwarded-for"),
      acceptLanguage: request.headers.get("accept-language"),
    });
  } catch (error) {
    // Logged because the visitor sees nothing wrong, so a run of 429s would otherwise go unnoticed.
    // eslint-disable-next-line no-console
    console.error(error);

    return NextResponse.next();
  }

  if (session) {
    // Signed in after all: straight to where `?next=` was going (an email link), else the dashboard.
    const next =
      safeReturnPath(request.nextUrl.searchParams.get("next")) ?? "/";

    return NextResponse.redirect(new URL(next, request.url));
  }

  const response = NextResponse.next();

  for (const { name } of request.cookies.getAll()) {
    if (SESSION_COOKIE.test(name)) {
      // Not cookies.delete(): a browser ignores a __Secure- cookie set without Secure.
      response.cookies.set(name, "", {
        path: "/",
        maxAge: 0,
        secure: name.startsWith("__Secure-"),
      });
    }
  }

  return response;
}

// A link from an email or a push names its church (`?church=<id>`, multi-tenancy rule 12). Handled
// once, here: if the id is one of the visitor's churches, make it the current one and redirect to
// the same URL without the parameter, with a flash cookie so the shell says *Now in {church}*. Already
// there, or not one of their churches: just drop the parameter (no switch, no toast). A failed
// read or switch leaves the URL alone.
async function handleChurchParam(request: NextRequest, churchId: string) {
  const cookie = request.headers.get("cookie") ?? "";
  const forwardedFor = request.headers.get("x-forwarded-for");
  const acceptLanguage = request.headers.get("accept-language");
  let session;

  try {
    session = await getSession(cookie, { forwardedFor, acceptLanguage });
  } catch (error) {
    // eslint-disable-next-line no-console
    console.error(error);

    return NextResponse.next();
  }

  const target = session?.churches.find((church) => church.id === churchId);

  if (!session) return NextResponse.next();

  // Not one of their churches: no switch and no toast, but the parameter is dropped so the next
  // request doesn't cost another get-session. The page then shows what it shows in their church.
  if (!target) {
    const stripped = request.nextUrl.clone();

    stripped.searchParams.delete(CHURCH_PARAM);

    return NextResponse.redirect(stripped);
  }

  const switching = session.church?.id !== target.id;

  if (switching) {
    // Behind more than one proxy these headers are comma-separated lists: the first is the client's.
    const first = (value: string | null) =>
      value?.split(",")[0]?.trim() || null;
    const host =
      first(request.headers.get("x-forwarded-host")) ??
      request.headers.get("host");
    const protocol =
      first(request.headers.get("x-forwarded-proto")) ??
      request.nextUrl.protocol.replace(":", "");

    try {
      await setActiveChurch(
        {
          cookie,
          origin: `${protocol}://${host}`,
          acceptLanguage,
          forwardedFor,
        },
        target.id,
      );
    } catch (error) {
      // eslint-disable-next-line no-console
      console.error(error);

      return NextResponse.next();
    }
  }

  const url = request.nextUrl.clone();

  url.searchParams.delete(CHURCH_PARAM);

  const response = NextResponse.redirect(url);

  if (switching) {
    response.cookies.set(CHURCH_SWITCHED_COOKIE, target.name, {
      path: "/",
      maxAge: 60,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
    });
  }

  return response;
}

export async function proxy(request: NextRequest) {
  // First, and unconditionally: auth-server authorizes its own endpoints, and several of them
  // (sign-in, sign-up, get-session, verify-email) must work with no session at all. The session
  // check below is a page-navigation redirect, not a security boundary.
  if (request.nextUrl.pathname.startsWith(AUTH_API_PREFIX)) {
    const { pathname, search } = request.nextUrl;

    return NextResponse.rewrite(
      new URL(pathname + search, getEnv().AUTH_SERVER_URL),
    );
  }

  if (ALWAYS_ALLOWED_PATHS.has(request.nextUrl.pathname)) {
    return NextResponse.next();
  }

  const hasSessionCookie = Boolean(getSessionCookie(request));
  const isPublicPath = PUBLIC_PATHS.has(request.nextUrl.pathname);

  const { pathname, search } = request.nextUrl;

  if (!hasSessionCookie && !isPublicPath) {
    // Keeps the page asked for (an email's `?person=`, `?guest=`, `?section=`) through sign-in.
    return NextResponse.redirect(
      new URL(signInHref(pathname + search), request.url),
    );
  }

  if (hasSessionCookie && isPublicPath) {
    return handleSessionCookieOnPublicPath(request);
  }

  const churchParam = request.nextUrl.searchParams.get(CHURCH_PARAM);

  // Only a real page navigation switches church: not a prefetch (it would switch on hover) and not
  // a server action POST.
  const isPrefetch =
    request.headers.has("next-router-prefetch") ||
    request.headers.get("purpose") === "prefetch" ||
    request.headers.get("sec-purpose")?.includes("prefetch") === true;

  if (
    hasSessionCookie &&
    !isPublicPath &&
    churchParam &&
    request.method === "GET" &&
    !isPrefetch
  ) {
    const handled = await handleChurchParam(request, churchParam);

    // A redirect means the church was handled; `next()` means leave the URL as it is.
    if (handled.headers.has("location")) return handled;
  }

  // A cookie whose session turns out to be gone is sent to sign-in by requireStaffSession(), which
  // can't see the URL: it reads it from here. Always overwritten, so a client can't supply it.
  const headers = new Headers(request.headers);

  headers.set(RETURN_PATH_HEADER, pathname + search);

  return NextResponse.next({ request: { headers } });
}

export const config = {
  matcher: [
    "/api/auth/:path+",
    "/((?!api|_next/static|_next/image|favicon.ico|.*\\..*).*)",
  ],
};
