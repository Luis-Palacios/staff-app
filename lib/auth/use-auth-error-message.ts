"use client";

import { useTranslations } from "next-intl";

import { CODE_TO_KEY } from "./auth-error-keys";

/**
 * Returns a function that turns a better-auth error into text in the current
 * language. Rate limiting carries no code, only HTTP 429, so that is matched
 * by status.
 */
export function useAuthErrorMessage() {
  const t = useTranslations("AuthErrors");

  return (error: { code?: string; status?: number }): string => {
    if (error.status === 429) return t("tooManyRequests");

    const key = error.code ? CODE_TO_KEY[error.code] : undefined;

    return key ? t(key) : t("generic");
  };
}
