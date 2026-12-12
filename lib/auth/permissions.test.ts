import type { Permissions } from "@/lib/auth/permissions";

import { describe, expect, it } from "vitest";

import {
  can,
  canBanUser,
  canSeeConversations,
  canSeeConversationsInbox,
  canWatchGroups,
  getSmallGroupAccess,
  openGroupsOf,
  reportAccess,
  timelineViewer,
} from "@/lib/auth/permissions";

describe("can", () => {
  it("grants when every required action on every resource is present", () => {
    const perms: Permissions = {
      members: ["view", "create", "update"],
      smallGroups: ["all", "view"],
    };

    expect(can(perms, { members: ["view", "update"] })).toBe(true);
    expect(
      can(perms, { members: ["view"], smallGroups: ["all", "view"] }),
    ).toBe(true);
  });

  it("denies when any action or resource is missing", () => {
    const perms: Permissions = { members: ["view"] };

    expect(can(perms, { members: ["view", "update"] })).toBe(false);
    expect(can(perms, { guests: ["view"] })).toBe(false);
  });

  it("denies when permissions are null or undefined", () => {
    expect(can(null, { members: ["view"] })).toBe(false);
    expect(can(undefined, { members: ["view"] })).toBe(false);
  });

  it("passes on an empty check", () => {
    expect(can(null, {})).toBe(true);
    expect(can({}, {})).toBe(true);
  });

  it("ignores inherited prototype properties", () => {
    const perms: Permissions = {};

    expect(can(perms, { toString: ["call"] } as never)).toBe(false);
  });
});

describe("small group & report access helpers", () => {
  it("classifies small group access as full, scoped, or none", () => {
    expect(getSmallGroupAccess({ smallGroups: ["all", "view"] })).toBe("full");
    expect(getSmallGroupAccess({ smallGroups: ["all"] })).toBe("full");
    expect(getSmallGroupAccess({ smallGroups: ["view"] })).toBe("scoped");
    expect(getSmallGroupAccess({ members: ["view"] })).toBe("none");
    expect(getSmallGroupAccess(null)).toBe("none");
  });

  it("requires both full small-group access and viewObservations for elder timeline", () => {
    expect(
      timelineViewer({
        smallGroups: ["all"],
        smallGroupReports: ["viewObservations"],
      }),
    ).toBe("elder");
    expect(timelineViewer({ smallGroups: ["all"] })).toBe("leader");
    expect(
      timelineViewer({
        smallGroups: ["view"],
        smallGroupReports: ["viewObservations"],
      }),
    ).toBe("leader");
  });

  it("returns 'all' open groups for full access, otherwise only led group ids", () => {
    const leads = [{ smallGroupId: 4 }, { smallGroupId: 9 }];

    expect(openGroupsOf({ smallGroups: ["all"] }, leads)).toBe("all");
    expect(openGroupsOf({ smallGroups: ["view"] }, leads)).toEqual([4, 9]);
    expect(openGroupsOf(null, leads)).toEqual([4, 9]);
  });

  it("blocks report submission when unlinked, lacking create, or no group access", () => {
    const leaderPerms: Permissions = {
      smallGroups: ["view"],
      smallGroupReports: ["view", "create"],
    };

    expect(reportAccess(leaderPerms, { member: { id: 1 } })).toEqual({
      access: "scoped",
      canSubmit: true,
    });
    expect(reportAccess(leaderPerms, { member: null })).toEqual({
      access: "scoped",
      canSubmit: false,
    });
    expect(
      reportAccess({ smallGroupReports: ["create"] }, { member: { id: 1 } }),
    ).toEqual({
      access: "none",
      canSubmit: false,
    });
  });
});

describe("conversations, watching, and banning", () => {
  it("allows banning only for platformAdmin targeting someone else", () => {
    expect(canBanUser("platformAdmin", "u1", "u2")).toBe(true);
    expect(canBanUser("platformAdmin", "u1", "u1")).toBe(false);
    expect(canBanUser("admin", "u1", "u2")).toBe(false);
    expect(canBanUser(null, "u1", "u2")).toBe(false);
  });

  it("gates report conversations to observation viewers or group leaders", () => {
    const withView: Permissions = { smallGroupReports: ["view"] };
    const withObs: Permissions = {
      smallGroupReports: ["view", "viewObservations"],
    };

    expect(canSeeConversations(withObs, false)).toBe(true);
    expect(canSeeConversations(withView, true)).toBe(true);
    expect(canSeeConversations(withView, false)).toBe(false);
    expect(canSeeConversations({}, true)).toBe(false);
  });

  it("requires all four watch permissions for canWatchGroups", () => {
    expect(
      canWatchGroups({
        smallGroups: ["all", "view"],
        smallGroupReports: ["view", "viewObservations"],
      }),
    ).toBe(true);
    expect(
      canWatchGroups({
        smallGroups: ["all"],
        smallGroupReports: ["view", "viewObservations"],
      }),
    ).toBe(false);
  });

  it("shows conversations inbox for careLog viewers, elders, and scoped leaders", () => {
    expect(canSeeConversationsInbox({ careLog: ["view"] })).toBe(true);
    expect(
      canSeeConversationsInbox({
        smallGroups: ["view"],
        smallGroupReports: ["view"],
      }),
    ).toBe(true);
    expect(
      canSeeConversationsInbox({
        smallGroups: ["all"],
        smallGroupReports: ["view", "viewObservations"],
      }),
    ).toBe(true);
    expect(
      canSeeConversationsInbox({
        smallGroups: ["all"],
        smallGroupReports: ["view"],
      }),
    ).toBe(false);
  });
});
