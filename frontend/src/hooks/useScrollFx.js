import { useEffect } from "react";

// Reveals [data-reveal] elements, and writes scroll progress into CSS variables.
export function useScrollFx(rootRef) {
  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;

    const io = new IntersectionObserver(
      (entries) =>
        entries.forEach((e) => {
          if (e.isIntersecting) {
            e.target.classList.add("in");
            io.unobserve(e.target);
          }
        }),
      { threshold: 0.2 }
    );
    root.querySelectorAll("[data-reveal]").forEach((el) => io.observe(el));

    const clamp = (n) => Math.min(1, Math.max(0, n));
    let frame = 0;
    const update = () => {
      frame = 0;
      const vh = window.innerHeight;
      const max = document.documentElement.scrollHeight - vh;
      root.style.setProperty("--page", max > 0 ? clamp(window.scrollY / max) : 0);
      root.style.setProperty("--tilt", clamp(window.scrollY / 420));

      const line = root.querySelector("[data-timeline]");
      if (!line) return;
      const box = line.getBoundingClientRect();
      // At the page bottom everything counts as done.
      const p = window.scrollY >= max - 2 ? 1 : clamp((vh * 0.7 - box.top) / box.height);
      line.style.setProperty("--fill", p);
      const steps = line.querySelectorAll("[data-step]");
      steps.forEach((el, i) => el.classList.toggle("done", p > (i + 0.3) / steps.length));
    };
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };

    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      io.disconnect();
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, [rootRef]);
}