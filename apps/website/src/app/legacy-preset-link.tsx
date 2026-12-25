'use client';

import { useEffect } from 'react';

export function LegacyPresetLink() {
  useEffect(() => {
    // The playground previously owned the root URL and its fragments.
    if (location.hash) {
      location.replace('/playground' + location.search + location.hash);
    }
  }, []);
  return null;
}
