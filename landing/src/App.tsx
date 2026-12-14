import { useEffect, type ReactNode } from "react";
import { Route, Routes, useLocation } from "react-router-dom";
import { AnimatePresence, MotionConfig, motion } from "motion/react";
import Navbar from "./components/layout/Navbar";
import Footer from "./components/layout/Footer";
import LandingPage from "./pages/LandingPage";
import PlaceholderPage from "./pages/PlaceholderPage";
import { ROUTES } from "./config/site";

function PageTransition({ children }: { children: ReactNode }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -8 }}
      transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
    >
      {children}
    </motion.div>
  );
}

function ScrollToTop() {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "auto" });
  }, [pathname]);
  return null;
}

export default function App() {
  const location = useLocation();
  return (
    // "user" honors the OS-level prefers-reduced-motion setting for all Motion transforms/layout animations.
    <MotionConfig reducedMotion="user">
      <ScrollToTop />
      <Navbar />
      <AnimatePresence mode="wait" initial={false}>
        <Routes location={location} key={location.pathname}>
          <Route
            path={ROUTES.home}
            element={
              <PageTransition>
                <LandingPage />
              </PageTransition>
            }
          />
          <Route
            path={ROUTES.login}
            element={
              <PageTransition>
                <PlaceholderPage
                  title="Login"
                  note="This is a placeholder. Point this route to the RicozEdu authentication screen in your MERN application."
                />
              </PageTransition>
            }
          />
          <Route
            path={ROUTES.getStarted}
            element={
              <PageTransition>
                <PlaceholderPage
                  title="Get Started"
                  note="This is a placeholder. Point this route to the institution registration / onboarding flow in your MERN application."
                />
              </PageTransition>
            }
          />
          <Route
            path="*"
            element={
              <PageTransition>
                <PlaceholderPage title="Page not found" note="The page you are looking for does not exist." />
              </PageTransition>
            }
          />
        </Routes>
      </AnimatePresence>
      <Footer />
    </MotionConfig>
  );
}
