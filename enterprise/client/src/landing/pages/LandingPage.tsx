import Hero from "../sections/Hero";
import Institutions from "../sections/Institutions";
import Features from "../sections/Features";
import Ecosystem from "../sections/Ecosystem";
import Roles from "../sections/Roles";
import Why from "../sections/Why";
import HowItWorks from "../sections/HowItWorks";
import Security from "../sections/Security";
import FinalCTA from "../sections/FinalCTA";

export default function LandingPage() {
  return (
    <main>
      <Hero />
      <Institutions />
      <Features />
      <Ecosystem />
      <Roles />
      <Why />
      <HowItWorks />
      <Security />
      <FinalCTA />
    </main>
  );
}
