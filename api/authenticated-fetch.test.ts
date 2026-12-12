import { beforeEach, describe, expect, it, vi } from "vitest";

const {
  apiFetchMock,
  getAuthTokenMock,
  replaceAuthTokenMock,
  requireStaffMock,
} = vi.hoisted(() => ({
  apiFetchMock: vi.fn(),
  getAuthTokenMock: vi.fn(),
  replaceAuthTokenMock: vi.fn(),
  requireStaffMock: vi.fn(),
}));

vi.mock("@/api/api-client", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/api/api-client")>();

  return {
    ...actual,
    apiFetch: apiFetchMock,
  };
});

vi.mock("@/api/auth-api/helpers/get-auth-token", () => ({
  getAuthToken: getAuthTokenMock,
  replaceAuthToken: replaceAuthTokenMock,
}));

vi.mock("@/api/auth-api/helpers/require-staff-session", () => ({
  requireStaffSession: requireStaffMock,
}));

import { ApiError } from "@/api/api-client";
import { authenticatedFetch } from "@/api/authenticated-fetch";

function makeError(status: number) {
  return new ApiError({
    status,
    statusText: String(status),
    url: "https://api.example.com/test",
    method: "GET",
    body: null,
  });
}

describe("authenticatedFetch", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    requireStaffMock.mockResolvedValue(undefined);
  });

  it("attaches the bearer token and returns the response", async () => {
    getAuthTokenMock.mockResolvedValue({ token: "tok-1", reused: true });
    apiFetchMock.mockResolvedValue({ ok: true });

    const res = await authenticatedFetch<{ ok: boolean }>(
      "https://api.example.com",
      "/me",
    );

    expect(res).toEqual({ ok: true });
    expect(requireStaffMock).toHaveBeenCalledOnce();
    expect(apiFetchMock).toHaveBeenCalledWith(
      "https://api.example.com",
      "/me",
      {
        headers: { Authorization: "Bearer tok-1" },
      },
    );
    expect(replaceAuthTokenMock).not.toHaveBeenCalled();
  });

  it("retries once with a fresh token when a reused token gets 401", async () => {
    getAuthTokenMock.mockResolvedValue({ token: "stale-tok", reused: true });
    replaceAuthTokenMock.mockResolvedValue({
      token: "fresh-tok",
      reused: false,
    });
    apiFetchMock
      .mockRejectedValueOnce(makeError(401))
      .mockResolvedValueOnce({ retried: true });

    const res = await authenticatedFetch("https://api.example.com", "/me");

    expect(res).toEqual({ retried: true });
    expect(replaceAuthTokenMock).toHaveBeenCalledOnce();
    expect(apiFetchMock).toHaveBeenNthCalledWith(
      2,
      "https://api.example.com",
      "/me",
      { headers: { Authorization: "Bearer fresh-tok" } },
    );
  });

  it("does not retry when a freshly minted token gets 401", async () => {
    getAuthTokenMock.mockResolvedValue({ token: "fresh-tok", reused: false });
    apiFetchMock.mockRejectedValueOnce(makeError(401));

    await expect(
      authenticatedFetch("https://api.example.com", "/me"),
    ).rejects.toMatchObject({ status: 401 });
    expect(replaceAuthTokenMock).not.toHaveBeenCalled();
  });

  it("does not retry on non-401 errors even when token was reused", async () => {
    getAuthTokenMock.mockResolvedValue({ token: "tok-1", reused: true });
    apiFetchMock.mockRejectedValueOnce(makeError(403));

    await expect(
      authenticatedFetch("https://api.example.com", "/me"),
    ).rejects.toMatchObject({ status: 403 });
    expect(replaceAuthTokenMock).not.toHaveBeenCalled();
  });
});
