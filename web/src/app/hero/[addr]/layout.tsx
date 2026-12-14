import type { Metadata } from "next";
import type { ReactNode } from "react";

// The page itself is a client component, so its title lives here.
export const metadata: Metadata = {
  title: "Hero card",
  description: "A Dungnome hero card: level, XP, badges and certificates, read straight from the realm.",
};

export default function Layout({ children }: { children: ReactNode }) {
  return children;
}
