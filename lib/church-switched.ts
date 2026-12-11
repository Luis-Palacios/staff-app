/**
 * A short-lived cookie that proxy.ts sets when a `?church=<id>` link switched the church, holding
 * the church's name. `ChurchSwitchedToast` shows *Now in {church}* from it once and clears it, so
 * the URL stays clean. Not a credential: it is only text for a toast.
 */
export const CHURCH_SWITCHED_COOKIE = "ekk_church_switched";

/** The query parameter every email and push link carries (multi-tenancy rule 12). */
export const CHURCH_PARAM = "church";
