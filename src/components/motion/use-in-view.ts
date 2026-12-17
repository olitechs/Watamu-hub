"use client";

import {
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
  type RefObject,
} from "react";

export interface UseInViewOptions {
  /** One threshold or a list of visibility ratios. Defaults to 0.1. */
  threshold?: number | number[];
  /** IntersectionObserver rootMargin. Defaults to "0px". */
  rootMargin?: string;
  /** Stop observing after the first intersection. Defaults to false. */
  once?: boolean;
}

export interface UseInViewResult<T extends Element> {
  ref: RefObject<T | null>;
  /** Element currently intersects the viewport. */
  inView: boolean;
  /** Document is visible (tab not hidden / backgrounded). */
  pageVisible: boolean;
  /** True only when in view AND the tab is visible — pause when false. */
  active: boolean;
}

const DEFAULT_THRESHOLD = 0.1;
const DEFAULT_ROOT_MARGIN = "0px";

function subscribeVisibility(callback: () => void): () => void {
  document.addEventListener("visibilitychange", callback);
  return () => document.removeEventListener("visibilitychange", callback);
}

function getPageVisible(): boolean {
  return !document.hidden;
}

function getServerPageVisible(): boolean {
  return true;
}

/**
 * IntersectionObserver + Page Visibility in one small hook. Motion components
 * use `active` to pause CSS animations / rAF loops when offscreen or when the
 * tab is hidden.
 */
export function useInView<T extends Element = HTMLElement>({
  threshold = DEFAULT_THRESHOLD,
  rootMargin = DEFAULT_ROOT_MARGIN,
  once = false,
}: UseInViewOptions = {}): UseInViewResult<T> {
  const ref = useRef<T>(null);
  const [inView, setInView] = useState(false);
  const pageVisible = useSyncExternalStore(
    subscribeVisibility,
    getPageVisible,
    getServerPageVisible,
  );

  useEffect(() => {
    const el = ref.current;
    if (!el) return;

    if (typeof IntersectionObserver === "undefined") {
      // Very old browser fallback: assume visible after paint. Deferred so we
      // never call setState synchronously inside the effect.
      const id = window.requestAnimationFrame(() => setInView(true));
      return () => window.cancelAnimationFrame(id);
    }

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            setInView(true);
            if (once) observer.disconnect();
          } else if (!once) {
            setInView(false);
          }
        }
      },
      { threshold, rootMargin },
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, [once, rootMargin, threshold]);

  return {
    ref,
    inView,
    pageVisible,
    active: inView && pageVisible,
  };
}
