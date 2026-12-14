/**
 * Central site configuration.
 * Pointing ROUTES.login / ROUTES.getStarted to real application authentication / registration routes.
 */
export const BRAND = {
  name: "RicozEdu",
  tagline: "Smarter Education. Simplified Management.",
  slogan: "Learn. Manage. Grow.",
  description:
    "RicozEdu is an enterprise education management platform that brings academic and institutional operations together in one connected workspace.",
};

export const ROUTES = {
  home: "/",
  login: "/login",
  getStarted: "/register",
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
