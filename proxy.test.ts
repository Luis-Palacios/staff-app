import { NextRequest } from "next/server";
import { beforeEach, describe, expect, it, vi } from "vitest";

const { getSessionMock, setActiveChurchMock } = vi.hoisted(() => ({
  getSessionMock: vi.fn(),
  setActiveChurchMock: vi.fn(),
}));

vi.mock("@/api/auth-api/client", () => ({
  getSession: getSessionMock,
  setActiveChurch: setActiveChurchMock,
}));

vi.mock("@/lib/env/server", () => ({
  getEnv: () => ({
    AUTH_SERVER_URL: "https://auth.internal",
  }),
}));

import { CHURCH_SWITCHED_COOKIE } from "@/lib/church-switched";
import { RETURN_PATH_HEADER } from "@/lib/return-path";
import { proxy } from "@/proxy";

function makeRequest(
  path: string,
  options: {
    cookie?: string;
    headers?: Record<string, string>;
    method?: string;
  } = {},
) {
  const headers = new Headers(options.headers);

  if (options.cookie) headers.set("cookie", options.cookie);

  return new NextRequest(`https://app.ekklesia.io${path}`, {
    method: options.method ?? "GET",
    headers,
  });
}

describe("proxy", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("rewrites /api/auth/* requests to AUTH_SERVER_URL", async () => {
    const res = await proxy(makeRequest("/api/auth/get-session?foo=1"));

    expect(res.headers.get("x-middleware-rewrite")).toBe(
      "https://auth.internal/api/auth/get-session?foo=1",
    );
  });

  it("always allows /accept-invite, /reset-password, and /verify-email", async () => {
    for (const path of [
      "/accept-invite?invitation=1",
      "/reset-password?token=abc",
      "/verify-email?token=xyz",
    ]) {
      const res = await proxy(
        makeRequest(path, { cookie: "better-auth.session_token=tok" }),
      );

      expect(res.headers.get("location")).toBeNull();
      expect(getSessionMock).not.toHaveBeenCalled();
    }
  });

  it("redirects unauthenticated private requests to /sign-in with ?next=", async () => {
    const res = await proxy(makeRequest("/groups/reports/8?person=39"));

    expect(res.status).toBe(307);
    expect(res.headers.get("location")).toBe(
      "https://app.ekklesia.io/sign-in?next=%2Fgroups%2Freports%2F8%3Fperson%3D39",
    );
  });

  it("redirects signed-in visitors on /sign-in to safe ?next= or /", async () => {
    getSessionMock.mockResolvedValue({ user: { id: "u1" }, churches: [] });

    const safe = await proxy(
      makeRequest("/sign-in?next=%2Fmembers%2F5", {
        cookie: "better-auth.session_token=valid",
      }),
    );

    expect(safe.headers.get("location")).toBe(
      "https://app.ekklesia.io/members/5",
    );

    const unsafe = await proxy(
      makeRequest("/sign-in?next=//evil.com", {
        cookie: "better-auth.session_token=valid",
      }),
    );

    expect(unsafe.headers.get("location")).toBe("https://app.ekklesia.io/");
  });

  it("clears stale __Secure- session cookies with Secure attribute on public paths", async () => {
    getSessionMock.mockResolvedValue(null);

    const res = await proxy(
      makeRequest("/sign-in", {
        cookie: "__Secure-better-auth.session_token=stale",
      }),
    );

    expect(res.headers.get("location")).toBeNull();

    const setCookie = res.headers.get("set-cookie") ?? "";

    expect(setCookie).toContain("__Secure-better-auth.session_token=");
    expect(setCookie).toContain("Max-Age=0");
    expect(setCookie).toContain("Secure");
  });

  it("switches church on ?church=, sets flash cookie, and strips the query param", async () => {
    getSessionMock.mockResolvedValue({
      church: { id: "c1", name: "North" },
      churches: [
        { id: "c1", name: "North" },
        { id: "c2", name: "South" },
      ],
    });
    setActiveChurchMock.mockResolvedValue(undefined);

    const res = await proxy(
      makeRequest("/members?church=c2&tab=active", {
        cookie: "better-auth.session_token=valid",
      }),
    );

    expect(setActiveChurchMock).toHaveBeenCalledWith(
      expect.objectContaining({ cookie: "better-auth.session_token=valid" }),
      "c2",
    );
    expect(res.headers.get("location")).toBe(
      "https://app.ekklesia.io/members?tab=active",
    );
    expect(res.headers.get("set-cookie")).toContain(
      `${CHURCH_SWITCHED_COOKIE}=South`,
    );
  });

  it("strips ?church= without switching when church is not in the user's list", async () => {
    getSessionMock.mockResolvedValue({
      church: { id: "c1", name: "North" },
      churches: [{ id: "c1", name: "North" }],
    });

    const res = await proxy(
      makeRequest("/members?church=unknown", {
        cookie: "better-auth.session_token=valid",
      }),
    );

    expect(setActiveChurchMock).not.toHaveBeenCalled();
    expect(res.headers.get("location")).toBe("https://app.ekklesia.io/members");
    expect(res.headers.get("set-cookie")).toBeNull();
  });

  it("ignores ?church= on prefetch requests and overwrites the return-path header", async () => {
    const res = await proxy(
      makeRequest("/members?church=c2", {
        cookie: "better-auth.session_token=valid",
        headers: {
          "next-router-prefetch": "1",
          [RETURN_PATH_HEADER]: "/spoofed",
        },
      }),
    );

    expect(getSessionMock).not.toHaveBeenCalled();
    expect(res.headers.get("location")).toBeNull();
    expect(res.headers.get(`x-middleware-request-${RETURN_PATH_HEADER}`)).toBe(
      "/members?church=c2",
    );
  });
});
