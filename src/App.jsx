import { MotionConfig } from "framer-motion";
import Lenis from "lenis";
import { useEffect } from "react";

import About from "./components/About";
import Background from "./components/Background";
import BuChat from "./components/bu/BuChat";
import BuGreeter from "./components/bu/BuGreeter";
import BuTour from "./components/bu/BuTour";
import Contact from "./components/Contact";
import Experience from "./components/Experience";
import Footer from "./components/Footer";
import Hero from "./components/Hero";
import Marquee from "./components/Marquee";
import Nav from "./components/Nav";
import Projects from "./components/Projects";
import Skills from "./components/Skills";
import { pointer, prefersReducedMotion, scrollToId, setLenis, updateScrollState } from "./lib/scroll";

// Old multi-page URLs (/about, /projects, /contact) now land on their section.
const LEGACY_ROUTES = { "/about": "about", "/projects": "projects", "/contact": "contact" };

const useSmoothScroll = () => {
  useEffect(() => {
    let lenis = null;
    let raf = 0;
    if (!prefersReducedMotion()) {
      lenis = new Lenis({ lerp: 0.1, smoothWheel: true });
      setLenis(lenis);
      lenis.on("scroll", updateScrollState);
      const loop = (t) => {
        lenis.raf(t);
        raf = requestAnimationFrame(loop);
      };
      raf = requestAnimationFrame(loop);
    }
    // With smooth scrolling on, Lenis already reports every scroll; listening to both did the work twice.
    if (!lenis) window.addEventListener("scroll", updateScrollState, { passive: true });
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
    lenis?.scrollTo(0, { immediate: true });
    const t = legacy ? setTimeout(() => scrollToId(legacy), 350) : 0;

    return () => {
      clearTimeout(t);
      cancelAnimationFrame(raf);
      lenis?.destroy();
      setLenis(null);
      window.removeEventListener("scroll", updateScrollState);
      window.removeEventListener("resize", updateScrollState);
      window.removeEventListener("pointermove", onPointer);
    };
  }, []);
};

const App = () => {
  useSmoothScroll();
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
      <BuGreeter />
      <BuTour />
      <BuChat />
    </MotionConfig>
  );
};

export default App;
