import "@testing-library/jest-dom/vitest";

// jsdom tidak punya IntersectionObserver (dipakai animasi whileInView framer-motion).
class IO {
  constructor(private cb: IntersectionObserverCallback) {}
  observe(el: Element) { this.cb([{ isIntersecting: true, target: el, intersectionRatio: 1 } as unknown as IntersectionObserverEntry], this as unknown as IntersectionObserver); }
  unobserve() {}
  disconnect() {}
  takeRecords() { return []; }
}
if (!("IntersectionObserver" in globalThis)) Object.assign(globalThis, { IntersectionObserver: IO });

// Suite berjalan paralel; render halaman lazy bisa >1 dtk di mesin sibuk.
import { configure } from "@testing-library/react";
configure({ asyncUtilTimeout: 4000 });
