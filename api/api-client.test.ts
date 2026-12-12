import { afterEach, describe, expect, it, vi } from "vitest";

import { ApiError, apiFetch } from "@/api/api-client";

describe("apiFetch", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("joins baseUrl and path cleanly and parses JSON responses", async () => {
    const fetchMock = vi.spyOn(globalThis, "fetch").mockResolvedValue(
      new Response(JSON.stringify({ ok: true }), {
        status: 200,
        headers: { "Content-Type": "application/json" },
      }),
    );

    const result = await apiFetch<{ ok: boolean }>(
      "https://api.example.com/",
      "/members/1",
    );

    expect(result).toEqual({ ok: true });
    expect(fetchMock).toHaveBeenCalledWith(
      "https://api.example.com/members/1",
      expect.objectContaining({
        method: "GET",
        headers: { Accept: "application/json" },
      }),
    );
  });

  it("serializes JSON body and sets Content-Type", async () => {
    const fetchMock = vi
      .spyOn(globalThis, "fetch")
      .mockResolvedValue(new Response(null, { status: 204 }));

    const result = await apiFetch<void>("https://api.example.com", "members", {
      method: "POST",
      body: { name: "Ana" },
    });

    expect(result).toBeUndefined();
    expect(fetchMock).toHaveBeenCalledWith(
      "https://api.example.com/members",
      expect.objectContaining({
        method: "POST",
        body: JSON.stringify({ name: "Ana" }),
        headers: {
          Accept: "application/json",
          "Content-Type": "application/json",
        },
      }),
    );
  });

  it("throws ApiError with parsed JSON body on non-2xx responses", async () => {
    vi.spyOn(globalThis, "fetch").mockResolvedValue(
      new Response(JSON.stringify({ detail: "Not found" }), {
        status: 404,
        statusText: "Not Found",
      }),
    );

    await expect(
      apiFetch("https://api.example.com", "/members/999"),
    ).rejects.toMatchObject({
      name: "ApiError",
      status: 404,
      method: "GET",
      url: "https://api.example.com/members/999",
      body: { detail: "Not found" },
    });
  });

  it("preserves plain-text error body when response is not JSON", async () => {
    vi.spyOn(globalThis, "fetch").mockResolvedValue(
      new Response("Bad Gateway", {
        status: 502,
        statusText: "Bad Gateway",
      }),
    );

    try {
      await apiFetch("https://api.example.com", "/health");
      expect.unreachable("expected ApiError");
    } catch (error) {
      expect(error).toBeInstanceOf(ApiError);
      expect((error as ApiError).body).toBe("Bad Gateway");
    }
  });
});
