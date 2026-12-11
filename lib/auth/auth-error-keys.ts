import type { Messages } from "next-intl";

export type AuthErrorKey = Exclude<keyof Messages["AuthErrors"], "generic">;

// better-auth `error.code` -> AuthErrors key. Map codes, never message text
// (I18N-ROADMAP, "Errors from the APIs"). Anything not listed falls back to
// the generic message, so a new backend error never shows raw English.
// Shared by the client hook (`useAuthErrorMessage`) and server actions.
export const CODE_TO_KEY: Record<string, AuthErrorKey> = {
  INVALID_EMAIL_OR_PASSWORD: "invalidCredentials",
  INVALID_EMAIL: "invalidEmail",
  USER_ALREADY_EXISTS: "userAlreadyExists",
  USER_ALREADY_EXISTS_USE_ANOTHER_EMAIL: "userAlreadyExists",
  PASSWORD_TOO_SHORT: "passwordTooShort",
  PASSWORD_TOO_LONG: "passwordTooLong",
  EMAIL_NOT_VERIFIED: "emailNotVerified",
  INVALID_TOKEN: "invalidToken",
  TOKEN_EXPIRED: "invalidToken",
  BANNED_USER: "bannedUser",
  YOU_CANNOT_CHANGE_YOUR_OWN_ROLE: "cannotChangeOwnRole",
  YOU_CANNOT_BAN_YOURSELF: "cannotBanYourself",
  YOU_CANNOT_ASSIGN_ADMIN_ROLE: "cannotAssignAdmin",
  YOU_CANNOT_MANAGE_ADMIN_ACCOUNTS: "cannotManageAdmin",
  YOU_CANNOT_REMOVE_YOURSELF: "cannotRemoveYourself",
  INVALID_ROLE: "invalidRole",
  CHURCH_REQUIRED: "churchRequired",
  YOU_ARE_NOT_A_MEMBER_OF_THIS_CHURCH: "notAChurchMember",
  YOU_ARE_NOT_ALLOWED_TO_SEE_THE_PEOPLE_OF_THIS_CHURCH: "cannotSeePeople",
  USER_IS_ALREADY_A_MEMBER_OF_THIS_ORGANIZATION: "alreadyMember",
  USER_IS_ALREADY_INVITED_TO_THIS_ORGANIZATION: "alreadyInvited",
  YOU_ARE_NOT_THE_RECIPIENT_OF_THE_INVITATION: "notInvitationRecipient",
  INVITATION_NOT_FOUND: "invitationNotFound",
  YOU_ARE_NOT_ALLOWED_TO_CHANGE_USERS_ROLE: "notAllowed",
  YOU_ARE_NOT_ALLOWED_TO_BAN_USERS: "notAllowed",
  YOU_ARE_NOT_ALLOWED_TO_UPDATE_THIS_MEMBER: "notAllowed",
  YOU_ARE_NOT_ALLOWED_TO_DELETE_THIS_MEMBER: "notAllowed",
  YOU_ARE_NOT_ALLOWED_TO_INVITE_USERS_TO_THIS_ORGANIZATION: "notAllowed",
  YOU_ARE_NOT_ALLOWED_TO_INVITE_USER_WITH_THIS_ROLE: "cannotAssignAdmin",
  YOU_ARE_NOT_ALLOWED_TO_CANCEL_THIS_INVITATION: "notAllowed",
  EMAIL_VERIFICATION_REQUIRED_BEFORE_ACCEPTING_OR_REJECTING_INVITATION:
    "verifyEmailFirst",
};
