"use client";

import { usePathname } from "next/navigation";
import { useTranslations } from "next-intl";
import { useCallback, useEffect, useRef, useState } from "react";

/**
 * Slim top progress bar that reacts immediately on internal link clicks and completes on route change.
 */
export function NavigationProgress() {
  const pathname = usePathname();
  const tCommon = useTranslations("common");
  const [visible, setVisible] = useState(false);
  const [progress, setProgress] = useState(0);
  const previousPathnameRef = useRef(pathname);
  const trickleTimerRef = useRef<number | null>(null);
  const finishTimerRef = useRef<number | null>(null);

  const clearTimers = useCallback(() => {
    if (trickleTimerRef.current !== null) {
      window.clearInterval(trickleTimerRef.current);
      trickleTimerRef.current = null;
    }
    if (finishTimerRef.current !== null) {
      window.clearTimeout(finishTimerRef.current);
      finishTimerRef.current = null;
    }
  }, []);

  const finishProgress = useCallback(() => {
    clearTimers();
    setProgress(100);
    finishTimerRef.current = window.setTimeout(() => {
      setVisible(false);
      setProgress(0);
    }, 220);
  }, [clearTimers]);

  const startProgress = useCallback(() => {
    clearTimers();
    setVisible(true);
    setProgress(22);

    trickleTimerRef.current = window.setInterval(() => {
      setProgress((current) => {
        if (current >= 88) {
          return current;
        }
        const step = current < 50 ? 14 : current < 75 ? 7 : 3;
        return Math.min(88, current + step);
      });
    }, 180);

    // Safety ceiling if navigation is canceled or stays on the same pathname
    finishTimerRef.current = window.setTimeout(() => {
      finishProgress();
    }, 8000);
  }, [clearTimers, finishProgress]);

  useEffect(() => {
    if (previousPathnameRef.current !== pathname) {
      previousPathnameRef.current = pathname;
      if (visible) {
        finishProgress();
      }
    }
  }, [pathname, visible, finishProgress]);

  useEffect(() => {
    const handleDocumentClick = (event: MouseEvent) => {
      if (
        event.defaultPrevented ||
        event.button !== 0 ||
        event.metaKey ||
        event.ctrlKey ||
        event.shiftKey ||
        event.altKey
      ) {
        return;
      }

      const target = event.target;
      if (!(target instanceof Element)) {
        return;
      }

      const anchor = target.closest("a");
      if (!anchor) {
        return;
      }

      const href = anchor.getAttribute("href");
      if (
        !href ||
        href.startsWith("#") ||
        anchor.hasAttribute("download") ||
        (anchor.target && anchor.target !== "_self")
      ) {
        return;
      }

      try {
        const nextUrl = new URL(anchor.href, window.location.href);
        if (nextUrl.origin !== window.location.origin) {
          return;
        }
        if (
          nextUrl.pathname === window.location.pathname &&
          nextUrl.search === window.location.search
        ) {
          return;
        }
        startProgress();
      } catch {
        // ignore invalid URLs
      }
    };

    const handlePopState = () => {
      startProgress();
    };

    document.addEventListener("click", handleDocumentClick, true);
    window.addEventListener("popstate", handlePopState);

    return () => {
      document.removeEventListener("click", handleDocumentClick, true);
      window.removeEventListener("popstate", handlePopState);
      clearTimers();
    };
  }, [startProgress, clearTimers]);

  if (!visible) {
    return null;
  }

  return (
    <div
      role="progressbar"
      aria-label={tCommon("loading")}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={progress}
      className="pointer-events-none fixed top-0 left-0 right-0 z-50 h-0.5 bg-transparent print:hidden"
    >
      <div
        className="h-full bg-primary transition-[width] duration-200 ease-out"
        style={{ width: `${progress}%` }}
      />
    </div>
  );
}
