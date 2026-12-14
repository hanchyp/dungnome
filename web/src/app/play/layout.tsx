import type { Metadata } from "next";
import type { ReactNode } from "react";

// The page itself is a client component, so its title lives here.
export const metadata: Metadata = {
  title: "Play",
  description: "Walk the tower, learn each floor and deploy your realm. The chain tests your code.",
};

export default function Layout({ children }: { children: ReactNode }) {
  return children;
}
