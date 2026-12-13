import type { TFunction } from "i18next";
import type { StaffRole } from "@/@types";

// UIStaffBadge: a student's staff role, the highest first: the built-in ones translated, one made in the
// admin panel by its name, a key the app does not know yet as the uniezz team; undefined without one
export const staffRoleLabel = (
  staff: StaffRole | null | undefined,
  t: TFunction,
) =>
  staff?.roles?.includes("admin")
    ? t("common.roleAdmin")
    : staff?.roles?.includes("moderator")
      ? t("common.roleModerator")
      : staff?.roleName ||
        (staff?.roles?.length ? t("common.staff") : undefined);

// a name as a screen reader says it: with the staff role after it, as UIStaffBadge shows it
export const staffAccessibilityName = (
  name: string,
  staff: StaffRole | null | undefined,
  t: TFunction,
) => {
  const role = staffRoleLabel(staff, t);
  return role ? `${name}, ${role}` : name;
};
