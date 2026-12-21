/**
 * FruityTimer — links & support
 * -----------------------------
 * Every external URL lives here so you can point them at your own profiles
 * in one place. Nothing else in the codebase hardcodes a handle.
 */

/* ------------------------------------------------------------------ *
 *  YOUR PROFILES — edit these
 * ------------------------------------------------------------------ */
export const SOCIALS = [
  {
    id: "github",
    label: "GitHub",
    handle: "@your-username",
    url: "https://github.com/your-username",
    blurb: "Source code, issues & releases",
  },
  {
    id: "linkedin",
    label: "LinkedIn",
    handle: "in/your-handle",
    url: "https://www.linkedin.com/in/your-handle",
    blurb: "Professional profile & updates",
  },
  {
    id: "facebook",
    label: "Facebook",
    handle: "/your.page",
    url: "https://www.facebook.com/your.page",
    blurb: "Community & announcements",
  },
] as const;

export type SocialId = (typeof SOCIALS)[number]["id"];

/* ------------------------------------------------------------------ *
 *  SUPPORT / DONATE
 * ------------------------------------------------------------------ */

/** International cards, PayPal & Apple/Google Pay — Buy Me a Coffee. */
export const BUY_ME_A_COFFEE_URL = "https://www.buymeacoffee.com/your-username";

/**
 * Bangladesh-friendly payments (bKash, Nagad, Rocket, local cards).
 * SupportKori handles local gateways that BMC does not cover.
 */
export const SUPPORT_KORI_URL = "https://www.supportkori.com/";

export const SUPPORT = {
  coffee: {
    label: "Buy Me a Coffee",
    url: BUY_ME_A_COFFEE_URL,
    note: "Visa · Mastercard · PayPal · Apple Pay · Google Pay",
    regions: "🌍 International",
    emoji: "☕",
  },
  supportkori: {
    label: "SupportKori",
    url: SUPPORT_KORI_URL,
    note: "bKash · Nagad · Rocket · local cards — no foreign card needed",
    regions: "🇧🇩 Bangladesh",
    emoji: "🇧🇩",
  },
} as const;

/** All support options, ordered — international first. */
export const SUPPORT_OPTIONS = [SUPPORT.coffee, SUPPORT.supportkori] as const;

/** True when the handle is still the untouched placeholder. */
export const isPlaceholder = (url: string) => /your-username|your-handle|your\.page/.test(url);
