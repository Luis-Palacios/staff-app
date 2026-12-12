import { describe, expect, it } from "vitest";

import { pathAfterChurchSwitch } from "@/lib/path-after-church-switch";

describe("pathAfterChurchSwitch", () => {
  it("redirects detail pages back to their section list", () => {
    expect(pathAfterChurchSwitch("/members/42")).toBe("/members");
    expect(pathAfterChurchSwitch("/members/42/edit")).toBe("/members");
    expect(pathAfterChurchSwitch("/guests/7")).toBe("/guests");
    expect(pathAfterChurchSwitch("/groups/12")).toBe("/groups");
    expect(pathAfterChurchSwitch("/care/5")).toBe("/care");
    expect(pathAfterChurchSwitch("/care-log/99")).toBe("/care-log");
    expect(pathAfterChurchSwitch("/prayer/3")).toBe("/prayer");
    expect(pathAfterChurchSwitch("/conversations/18")).toBe("/conversations");
    expect(pathAfterChurchSwitch("/users/abc")).toBe("/users");
  });

  it("matches /groups/reports before /groups", () => {
    expect(pathAfterChurchSwitch("/groups/reports/812")).toBe(
      "/groups/reports",
    );
    expect(pathAfterChurchSwitch("/groups/reports/812/edit")).toBe(
      "/groups/reports",
    );
  });

  it("keeps stay-put pages and their subpaths in place", () => {
    expect(pathAfterChurchSwitch("/care/calendar")).toBe("/care/calendar");
    expect(pathAfterChurchSwitch("/users/me")).toBe("/users/me");
    expect(pathAfterChurchSwitch("/users/me/notifications")).toBe(
      "/users/me/notifications",
    );
  });

  it("keeps list pages and top-level pages in place", () => {
    expect(pathAfterChurchSwitch("/")).toBe("/");
    expect(pathAfterChurchSwitch("/members")).toBe("/members");
    expect(pathAfterChurchSwitch("/groups/reports")).toBe("/groups/reports");
    expect(pathAfterChurchSwitch("/notifications")).toBe("/notifications");
  });
});
