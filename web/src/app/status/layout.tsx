import type { Metadata } from "next";
import type { ReactNode } from "react";

// The page itself is a client component, so its title lives here.
export const metadata: Metadata = {
  title: "Tower status",
  description: "Tower summary, your hero card and the realm's statistics, read live from the chain.",
};

export default function Layout({ children }: { children: ReactNode }) {
  return children;
}
