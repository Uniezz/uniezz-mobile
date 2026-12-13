/// <reference types="node" />
import assert from "node:assert/strict";
import { test } from "node:test";
import type { TFunction } from "i18next";

process.env.EXPO_PUBLIC_API_URL = "https://api.test";
process.env.EXPO_PUBLIC_PROJECT_TOKEN = "phc_test";

const { staffRoleLabel } = await import("../src/utils/staff");

const t = ((key: string) => key) as unknown as TFunction;

test("built-in roles are translated, the highest first", () => {
  assert.equal(
    staffRoleLabel({ roles: ["moderator", "admin"], roleName: "Admin" }, t),
    "common.roleAdmin",
  );
  assert.equal(
    staffRoleLabel({ roles: ["moderator"], roleName: "Moderator" }, t),
    "common.roleModerator",
  );
});

test("a role made in the admin panel shows by its name", () => {
  assert.equal(
    staffRoleLabel({ roles: [], roleName: "FAQ editor" }, t),
    "FAQ editor",
  );
});

test("an unknown key without a name reads as the team; no role shows nothing", () => {
  assert.equal(
    staffRoleLabel({ roles: ["x"], roleName: null }, t),
    "common.staff",
  );
  assert.equal(staffRoleLabel({ roles: null, roleName: null }, t), undefined);
  assert.equal(staffRoleLabel(undefined, t), undefined);
});
