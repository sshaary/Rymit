"use client";

import { useState } from "react";

type SortMode = "newest" | "oldest";
type ExtendedSortMode = SortMode | "most-liked";

export function useFeed() {
  const [sortMode, setSortModeState] = useState<ExtendedSortMode>("newest");

  const setSortMode = (mode: ExtendedSortMode) => {
    setSortModeState(mode);
  };

  return {
    sortMode,
    setSortMode,
  };
}
