import { MotionConfig } from "framer-motion";
import { useEffect } from "react";

import About from "./components/About";
import Background from "./components/Background";
import BuChat from "./components/bu/BuChat";
import Contact from "./components/Contact";
import Experience from "./components/Experience";
import Footer from "./components/Footer";
import Hero from "./components/Hero";
import Marquee from "./components/Marquee";
import Nav from "./components/Nav";
import Projects from "./components/Projects";
import Skills from "./components/Skills";
import { pointer, scrollToId, updateScrollState } from "./lib/scroll";

// Old multi-page URLs (/about, /projects, /contact) now land on their section.
const LEGACY_ROUTES = { "/about": "about", "/projects": "projects", "/contact": "contact" };

const usePageScroll = () => {
  useEffect(() => {
    // Native scrolling: the smooth-scroll library added a lag behind the finger and wheel.
    window.addEventListener("scroll", updateScrollState, { passive: true });
    window.addEventListener("resize", updateScrollState);
    updateScrollState();

    const onPointer = (e) => {
      pointer.x = (e.clientX / window.innerWidth) * 2 - 1;
      pointer.y = -((e.clientY / window.innerHeight) * 2 - 1);
    };
    window.addEventListener("pointermove", onPointer, { passive: true });

    // The page always opens at the top. The browser no longer puts back the old
    // scroll spot on reload, and a #section left in the address (from an earlier
    // visit) is dropped instead of scrolling the page down to it. Only the old
    // multi-page addresses (/contact and so on) still land on their section.
    if ("scrollRestoration" in history) history.scrollRestoration = "manual";
    const legacy = LEGACY_ROUTES[window.location.pathname.replace(/\/$/, "")];
    if (legacy || window.location.hash) history.replaceState(null, "", "/");
    window.scrollTo(0, 0);
    const t = legacy ? setTimeout(() => scrollToId(legacy), 350) : 0;

    return () => {
      clearTimeout(t);
      window.removeEventListener("scroll", updateScrollState);
      window.removeEventListener("resize", updateScrollState);
      window.removeEventListener("pointermove", onPointer);
    };
  }, []);
};

const App = () => {
  usePageScroll();
  return (
    <MotionConfig reducedMotion='user'>
      <a href='#projects' className='skip-link'>
        Skip to content
      </a>
      <Background />
      <Nav />
      <main className='relative z-10'>
        <Hero />
        <Marquee />
        <Projects />
        <About />
        <Experience />
        <Skills />
        <Contact />
      </main>
      <Footer />
      <BuChat />
    </MotionConfig>
  );
};

export default App;
