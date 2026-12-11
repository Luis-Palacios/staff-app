import { redirect } from "next/navigation";

import { AcceptInviteClient } from "./_components/accept-invite-client";

import { getServerSession } from "@/api/auth-api/helpers/get-server-session";

// `/accept-invite?invitation=<id>&email=<email>` (the link in the invitation email, multi-tenancy
// rule 16). Signed out, the visitor picks Create account or Sign in, both coming back here; signed
// in and verified, the page accepts the invitation. The invitation's church and roles can't be
// shown before the visitor is a member: better-auth only reads an invitation for its recipient.
export default async function AcceptInvitePage({
  searchParams,
}: {
  searchParams: Promise<{ invitation?: string; email?: string }>;
}) {
  const { invitation, email } = await searchParams;
  const session = await getServerSession();

  if (session && !session.user.emailVerified) {
    redirect(
      `/needs-verification?email=${encodeURIComponent(session.user.email)}`,
    );
  }

  return (
    <AcceptInviteClient
      email={email ?? null}
      invitationId={invitation ?? null}
      signedIn={!!session}
    />
  );
}
