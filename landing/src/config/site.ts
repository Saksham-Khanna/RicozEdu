/**
 * Central site configuration.
 * When integrating into the RicozEdu MERN app, point ROUTES.login / ROUTES.getStarted
 * to your real authentication / onboarding routes.
 */
export const BRAND = {
  name: "RicozEdu",
  tagline: "Smarter Education. Simplified Management.",
  slogan: "Learn. Manage. Grow.",
  description:
    "RicozEdu is an enterprise education management platform that brings academic and institutional operations together in one connected workspace.",
};

// PLACEHOLDER targets — replace with real application routes.
export const ROUTES = {
  home: "/",
  login: "/login",
  getStarted: "/get-started",
};

export const NAV_LINKS = [
  { label: "Home", id: "home" },
  { label: "Features", id: "features" },
  { label: "Solutions", id: "solutions" },
  { label: "About Us", id: "about" },
  { label: "Contact", id: "contact" },
];

export const SECTION_IDS = [
  "home",
  "solutions",
  "features",
  "ecosystem",
  "roles",
  "about",
  "how-it-works",
  "security",
  "contact",
];

export const EASE = [0.22, 1, 0.36, 1] as const;
