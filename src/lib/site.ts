export const SITE_NAME = "Zicode Flow";
export const CONTACT_EMAIL = "zicoded@citadely.net";

/** Sign-up is closed unless ALLOW_SIGNUP=true is set. */
export function signupOpen() {
  return process.env.ALLOW_SIGNUP === "true";
}