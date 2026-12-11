import type { StatusBadgeProps } from "@/components/status-badge";

import { useTranslations } from "next-intl";

import { StatusBadge } from "@/components/status-badge";
import { AuthRole } from "@/lib/auth/roles";
// `AuthRole` is both the const and its type.

// The roles have no severity ordering between them, so they share the neutral badge; only Admin
// stands out, with the accent tone.
export function roleBadgeProps(
  role: string | null,
): Pick<StatusBadgeProps, "tone" | "variant"> {
  if (role === AuthRole.Admin) return { tone: "accent" };

  return { tone: "neutral" };
}

// Works from server and client parents. The role list mirrors auth-server by hand, so an unknown
// role is shown as sent rather than as a missing key.
export function RoleBadge({ name }: { name: string | null }) {
  const t = useTranslations("Roles");

  return (
    <StatusBadge {...roleBadgeProps(name)}>
      {name ? (t.has(name as AuthRole) ? t(name as AuthRole) : name) : "—"}
    </StatusBadge>
  );
}

/** A person's roles in the church (one or more), each as a badge; "—" with none. */
export function RoleBadges({ roles }: { roles: readonly string[] }) {
  if (roles.length === 0) return <RoleBadge name={null} />;

  return (
    <span className="flex flex-wrap gap-1.5">
      {roles.map((role) => (
        <RoleBadge key={role} name={role} />
      ))}
    </span>
  );
}
