import { beforeEach, describe, expect, it, vi } from "vitest";

const { markNotificationReadMock, unstableRethrowMock } = vi.hoisted(() => ({
  markNotificationReadMock: vi.fn(),
  unstableRethrowMock: vi.fn(),
}));

vi.mock("next/navigation", () => ({
  unstable_rethrow: unstableRethrowMock,
}));

vi.mock("@/api/notifications-api/client", () => ({
  markNotificationRead: markNotificationReadMock,
}));

import { GET } from "@/app/(app)/notifications/open/[id]/route";

function callRoute(id: string, headers: Record<string, string> = {}) {
  const request = new Request(
    `https://app.ekklesia.io/notifications/open/${id}`,
    {
      headers,
    },
  );

  return GET(request, { params: Promise.resolve({ id }) });
}

describe("GET /notifications/open/[id]", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("rejects invalid ids without calling the API", async () => {
    for (const badId of ["0", "-1", "abc", "12345678901234567"]) {
      const res = await callRoute(badId);

      expect(res.status).toBe(307);
      expect(res.headers.get("location")).toBe("/notifications");
      expect(res.headers.get("cache-control")).toBe("no-store");
    }

    expect(markNotificationReadMock).not.toHaveBeenCalled();
  });

  it("blocks cross-site navigations without marking read", async () => {
    const res = await callRoute("42", { "sec-fetch-site": "cross-site" });

    expect(res.status).toBe(307);
    expect(res.headers.get("location")).toBe("/notifications");
    expect(markNotificationReadMock).not.toHaveBeenCalled();
  });

  it("marks read and redirects to a safe relative path", async () => {
    markNotificationReadMock.mockResolvedValue({
      path: "/groups/reports/8?section=followUp",
    });

    const res = await callRoute("42", { "sec-fetch-site": "same-origin" });

    expect(markNotificationReadMock).toHaveBeenCalledWith(42);
    expect(res.status).toBe(307);
    expect(res.headers.get("location")).toBe(
      "/groups/reports/8?section=followUp",
    );
    expect(res.headers.get("cache-control")).toBe("no-store");
  });

  it("falls back to /notifications when the API returns an unsafe path", async () => {
    markNotificationReadMock.mockResolvedValue({ path: "https://evil.com" });

    const res = await callRoute("42");

    expect(res.status).toBe(307);
    expect(res.headers.get("location")).toBe("/notifications");
  });

  it("falls back to /notifications on API errors and rethrows Next.js control errors", async () => {
    markNotificationReadMock.mockRejectedValueOnce(new Error("404"));

    const fallback = await callRoute("42");

    expect(fallback.status).toBe(307);
    expect(fallback.headers.get("location")).toBe("/notifications");

    const redirectError = new Error("NEXT_REDIRECT");

    markNotificationReadMock.mockRejectedValueOnce(redirectError);
    unstableRethrowMock.mockImplementationOnce((err) => {
      throw err;
    });

    await expect(callRoute("42")).rejects.toThrow("NEXT_REDIRECT");
  });
});
