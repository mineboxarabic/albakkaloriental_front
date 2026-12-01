"use client";

import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { flushSync } from "react-dom";
import { useRouter } from "next/navigation";
import type { QuickAddIndex } from "@/lib/quick-add";
import {
  QuickAddContext,
  type QuickAddIndexState,
} from "@/components/pro/quick-add-context";
import { QuickAddSheet } from "@/components/pro/quick-add-sheet";

export const QUICK_ADD_ENDPOINT = "/api/pro/quick-add";

// Prices and stock move slowly; reading the catalogue once every few minutes
// keeps search instant without showing stale prices for long.
const INDEX_TTL_MS = 5 * 60_000;

let cached: { key: string; at: number; index: QuickAddIndex } | null = null;
let inflight: { key: string; promise: Promise<QuickAddIndex> } | null = null;

function fetchIndex(key: string): Promise<QuickAddIndex> {
  if (cached && cached.key === key && Date.now() - cached.at < INDEX_TTL_MS) {
    return Promise.resolve(cached.index);
  }
  if (inflight && inflight.key === key) return inflight.promise;
  const promise = fetch(QUICK_ADD_ENDPOINT, { cache: "no-store", credentials: "same-origin" })
    .then(async (response) => {
      if (!response.ok) throw new Error(`quick-add index ${response.status}`);
      const index = (await response.json()) as QuickAddIndex;
      cached = { key, at: Date.now(), index };
      return index;
    })
    .finally(() => {
      if (inflight?.promise === promise) inflight = null;
    });
  inflight = { key, promise };
  return promise;
}

/** Test hook: forget the module-level index cache. */
export function resetQuickAddCache() {
  cached = null;
  inflight = null;
}

function isQuickAddEntry(): boolean {
  const state = window.history.state as { quickAdd?: boolean } | null;
  return state?.quickAdd === true;
}

/**
 * Owns the quick-add sheet for the whole pro portal: any page can open it, and
 * the catalogue index it searches is fetched once and shared with the usual
 * products list. The sheet adds a history entry while open, so the phone's back
 * button closes it instead of leaving the page.
 */
export function QuickAddProvider({
  enabled,
  cacheKey,
  children,
}: {
  enabled: boolean;
  /** Who the index belongs to; a different client never reuses it. */
  cacheKey: string;
  children: ReactNode;
}) {
  const router = useRouter();
  const [isOpen, setIsOpen] = useState(false);
  const [indexState, setIndexState] = useState<QuickAddIndexState>(() =>
    cached && cached.key === cacheKey && Date.now() - cached.at < INDEX_TTL_MS
      ? { status: "ready", index: cached.index }
      : { status: "idle", index: null },
  );
  const inputRef = useRef<HTMLInputElement | null>(null);
  const pushedRef = useRef(false);
  const loadingRef = useRef(false);

  const loadIndex = useCallback(() => {
    if (!enabled || loadingRef.current) return;
    const fresh = cached && cached.key === cacheKey && Date.now() - cached.at < INDEX_TTL_MS;
    if (fresh) {
      setIndexState((prev) =>
        prev.status === "ready" && prev.index === cached!.index
          ? prev
          : { status: "ready", index: cached!.index },
      );
      return;
    }
    loadingRef.current = true;
    setIndexState((prev) => (prev.status === "ready" ? prev : { status: "loading", index: null }));
    fetchIndex(cacheKey)
      .then((index) => setIndexState({ status: "ready", index }))
      .catch(() =>
        setIndexState((prev) => (prev.status === "ready" ? prev : { status: "error", index: null })),
      )
      .finally(() => {
        loadingRef.current = false;
      });
  }, [enabled, cacheKey]);

  const open = useCallback(() => {
    if (!enabled) return;
    // Render the sheet now and focus inside the tap itself: phones only raise
    // the keyboard for a focus that happens during the user's gesture.
    flushSync(() => setIsOpen(true));
    inputRef.current?.focus();
    if (!pushedRef.current) {
      window.history.pushState({ ...(window.history.state ?? {}), quickAdd: true }, "");
      pushedRef.current = true;
    }
    loadIndex();
  }, [enabled, loadIndex]);

  const close = useCallback(() => {
    if (pushedRef.current && isQuickAddEntry()) {
      window.history.back(); // the popstate listener closes the sheet
      return;
    }
    pushedRef.current = false;
    setIsOpen(false);
  }, []);

  const leaveTo = useCallback(
    (href: string) => {
      const replace = pushedRef.current && isQuickAddEntry();
      pushedRef.current = false;
      setIsOpen(false);
      if (replace) router.replace(href);
      else router.push(href);
    },
    [router],
  );

  useEffect(() => {
    const onPopState = () => {
      if (pushedRef.current && !isQuickAddEntry()) {
        pushedRef.current = false;
        setIsOpen(false);
      }
    };
    window.addEventListener("popstate", onPopState);
    return () => window.removeEventListener("popstate", onPopState);
  }, []);

  useEffect(() => {
    if (!isOpen) return;
    const root = document.documentElement;
    const previous = root.style.overflow;
    root.style.overflow = "hidden";
    return () => {
      root.style.overflow = previous;
    };
  }, [isOpen]);

  const value = useMemo(
    () => ({ enabled, isOpen, indexState, loadIndex, open, close, leaveTo, inputRef }),
    [enabled, isOpen, indexState, loadIndex, open, close, leaveTo],
  );

  return (
    <QuickAddContext.Provider value={value}>
      {children}
      {enabled && <QuickAddSheet />}
    </QuickAddContext.Provider>
  );
}
