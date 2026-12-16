"use client";

// Holds the app until the network is chosen (mainnet when the Dungnome realm
// is live there, otherwise onyx), so no page or wallet ever queries the wrong
// chain. The probe takes one RPC round trip and runs once per tab.

import { useEffect, useState, type ReactNode } from "react";
import { resolveNetwork } from "@/lib/network";

export function NetworkGate({ children }: { children: ReactNode }) {
  const [ready, setReady] = useState(false);

  useEffect(() => {
    let alive = true;
    resolveNetwork().finally(() => alive && setReady(true));
    return () => {
      alive = false;
    };
  }, []);

  if (!ready) {
    return (
      <div className="flex flex-1 items-center justify-center bg-night">
        <p className="font-pixel animate-pulse text-[10px] text-gold">LIGHTING THE TORCHES…</p>
      </div>
    );
  }
  return <>{children}</>;
}
