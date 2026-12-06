import type { ReactNode } from 'react';

/** Keeps URLs, selectors and code reading left-to-right inside Hebrew text. */
export function Ltr({ children }: { children: ReactNode }) {
  return <bdi dir="ltr">{children}</bdi>;
}
