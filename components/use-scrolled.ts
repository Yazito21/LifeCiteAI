"use client";

import { useEffect, useState } from "react";

// True once the page has scrolled past the top. It switches on at 72px and off at 12px, so it does not flicker
// when the pinned header changes height. Used to fold a header's secondary rows away on phones.
export function useScrolled() {
  const [scrolled, setScrolled] = useState(false);
  useEffect(() => {
    const onScroll = () => setScrolled((was) => (was ? window.scrollY > 12 : window.scrollY > 72));
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);
  return scrolled;
}
