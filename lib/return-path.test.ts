import { describe, expect, it } from "vitest";

import { safeReturnPath, signInHref } from "@/lib/return-path";

describe("return-path", () => {
  it("allows same-origin paths and query strings", () => {
    for (const path of [
      "/groups/reports/812?person=1207",
      "/groups/reports/8?guest=3",
      "/groups/reports/8?section=followUp",
      "/",
    ]) {
      expect(safeReturnPath(path)).toBe(path);
    }
  });

  it("refuses anything that could leave the origin", () => {
    for (const value of [
      "//evil.com",
      "/\\evil.com",
      "https://evil.com",
      "javascript:alert(1)",
      "/..//evil.com",
      "/.//evil.com",
      "/\t/evil.com",
      "/a\nb",
      "",
      null,
      undefined,
    ]) {
      expect(safeReturnPath(value), String(value)).toBeNull();
    }
  });

  it("keeps encoded slashes as a path on this origin", () => {
    expect(safeReturnPath("/%2F%2Fevil.com")).toBe("/%2F%2Fevil.com");
    expect(safeReturnPath("/%5Cevil.com")).toBe("/%5Cevil.com");
  });

  it("refuses auth pages and the API as return targets", () => {
    expect(safeReturnPath("/sign-in?next=/x")).toBeNull();
    expect(safeReturnPath("/needs-role")).toBeNull();
    expect(safeReturnPath("/api/auth/get-session")).toBeNull();
  });

  it("allows an invitation link as a return target", () => {
    const path = "/accept-invite?invitation=abc&email=a%40b.org";

    expect(safeReturnPath(path)).toBe(path);
  });

  it("carries ?next= on sign-in except for the dashboard or invalid paths", () => {
    expect(signInHref("/groups/reports/8?person=39")).toBe(
      "/sign-in?next=%2Fgroups%2Freports%2F8%3Fperson%3D39",
    );
    expect(signInHref("/")).toBe("/sign-in");
    expect(signInHref("//evil.com")).toBe("/sign-in");
    expect(signInHref(null)).toBe("/sign-in");
  });
});
