import { SignUpForm } from "./_components/sign-up-form";

import { safeReturnPath } from "@/lib/return-path";

export default async function SignUpPage({
  searchParams,
}: {
  searchParams: Promise<{ email?: string; next?: string }>;
}) {
  const { email, next } = await searchParams;

  return (
    <SignUpForm
      initialEmail={email ?? null}
      returnTo={safeReturnPath(next) ?? "/"}
    />
  );
}
