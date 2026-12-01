"use client";

import { createContext, useContext, useEffect, type RefObject } from "react";
import type { QuickAddIndex } from "@/lib/quick-add";

export type QuickAddIndexState =
  | { status: "idle" | "loading" | "error"; index: null }
  | { status: "ready"; index: QuickAddIndex };

export type QuickAddContextValue = {
  /** Quick add needs a signed-in client: their prices and their orders. */
  enabled: boolean;
  isOpen: boolean;
  indexState: QuickAddIndexState;
  loadIndex: () => void;
  open: () => void;
  close: () => void;
  /** Leaves the sheet for another page, without an extra history entry. */
  leaveTo: (href: string) => void;
  inputRef: RefObject<HTMLInputElement | null>;
};

export const QuickAddContext = createContext<QuickAddContextValue | null>(null);

export function useQuickAdd(): QuickAddContextValue | null {
  return useContext(QuickAddContext);
}

/** The quick-add catalogue index, loaded (once) as soon as a component needs it. */
export function useQuickAddIndex(): QuickAddIndexState {
  const quickAdd = useContext(QuickAddContext);
  const loadIndex = quickAdd?.loadIndex;
  const enabled = quickAdd?.enabled ?? false;
  useEffect(() => {
    if (enabled) loadIndex?.();
  }, [enabled, loadIndex]);
  return quickAdd?.indexState ?? { status: "idle", index: null };
}
