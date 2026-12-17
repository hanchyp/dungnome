"use client";

// Holds the app until the network is chosen (mainnet when the Dungnome realm
// is live there, otherwise onyx), so no page or wallet ever queries the wrong
// chain. The probe takes one RPC round trip and runs once per tab.

import { useParams } from "next/navigation";
import { Suspense, useEffect, useState, type ReactNode } from "react";
import { resolveNetwork } from "@/lib/network";

// While the gate holds, the page tree is not rendered, so at build time Next.js
// cannot see that a route like /hero/[addr] depends on its params and fails the
// prerender. Reading the params here, inside <Suspense>, marks such routes as
// partially dynamic; static routes stay static, and on the client it renders nothing.
function RouteParamsProbe() {
  useParams();
  return null;
}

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
        <Suspense fallback={null}>
          <RouteParamsProbe />
        </Suspense>
      </div>
    );
  }
  return <>{children}</>;
}
