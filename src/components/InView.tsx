"use client";

import { useEffect, useRef, useState } from "react";

export function useInView<T extends HTMLElement>(options?: IntersectionObserverInit) {
  const ref = useRef<T | null>(null);
  const [inView, setInView] = useState(false);

  useEffect(() => {
    if (!ref.current || inView) return;
    const ob = new IntersectionObserver(
      (entries) => {
        const e = entries[0];
        if (e.isIntersecting) {
          setInView(true);
          ob.disconnect();
        }
      },
      { root: null, rootMargin: "0px", threshold: 0.1, ...(options || {}) }
    );
    ob.observe(ref.current);
    return () => ob.disconnect();
  }, [inView, options]);

  return { ref, inView } as const;
}