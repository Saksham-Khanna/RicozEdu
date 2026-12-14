# RicozEdu — Premium Animated Landing Page

**Smarter Education. Simplified Management.** · *Learn. Manage. Grow.*

A responsive, animated marketing site for RicozEdu, an enterprise education management platform for schools,
colleges, universities and coaching institutes.

**Stack:** React 19 · Vite · Tailwind CSS v4 (CSS-first `@theme`) · Motion for React (`motion/react`) ·
Lucide icons · React Router. No backend, no Next.js.

## Run it

```bash
npm install
npm run dev        # local dev server
npm run build      # production build → dist/
npm run preview    # preview the production build
```

## Project structure

```
src/
  config/site.ts            Brand copy, nav links, ROUTES (placeholder Login / Get Started targets)
  hooks/                    useSectionNav (smooth scroll), useActiveSection, useFinePointer
  components/
    layout/                 Navbar (sticky, scroll progress, active link), Footer
    ui/                     Button, Logo, Reveal, SectionHeading, CountUp, Avatar, Charts (SVG area/bars/donut)
    mockups/                DashboardMockup (hero), MiniDashboard (hub), RoleDashboards
  sections/                 Hero, Institutions, Features (+ features/Previews), Ecosystem, Roles,
                            Why, HowItWorks, Security, FinalCTA
  pages/                    LandingPage, PlaceholderPage
  App.tsx                   MotionConfig (reduced motion), routes, page transitions
  main.tsx                  HashRouter entry
```

Design tokens (colors, fonts, keyframes) live in `src/index.css` under `@theme`:
burgundy `#720D2C`, maroon `#A51C48`, gold `#D5A53B`, soft `#F5F2F3`, ink `#25212A`.

## Integrating into the existing MERN app

1. Copy `src/{components,sections,pages,hooks,config,utils}` and the `@theme` + base styles from `src/index.css`.
2. Install: `npm i motion lucide-react react-router-dom clsx tailwind-merge`.
3. Mount `<LandingPage />` (plus `Navbar` / `Footer`) on your public route, e.g. `/`.
4. Edit `ROUTES` in `src/config/site.ts` so **Login** and **Get Started** point to your real auth / onboarding routes
   (they currently open clearly-marked placeholder pages).
5. Swap `HashRouter` in `main.tsx` for `BrowserRouter` if your host supports history fallback.

## Animation notes

- Scroll-triggered reveals, staggered hero dashboard, animated charts, role-switch transitions, and the
  Connected Education Ecosystem (animated SVG paths, moving dots, orbit rings, hover-highlighted connections).
- `prefers-reduced-motion` is honored via `<MotionConfig reducedMotion="user">` plus a global CSS rule; SVG moving dots
  are not rendered when reduced motion is requested.
- Mobile: the ecosystem switches to a lightweight stacked layout, 3D tilt is pointer-device only, and decorative
  floating elements are hidden on small screens.

## Content policy

All dashboard figures are clearly labelled sample UI data. The site contains no invented customers, testimonials,
statistics, pricing, certifications or contact details (the footer contact block is a marked placeholder).
