// Ornate pixel panel: a layered stone frame, gold studs in the corners, and
// an optional red title plaque on top.

import type { ReactNode } from "react";

export function Frame({ title, className = "", children }: { title?: string; className?: string; children: ReactNode }) {
  return (
    <div className={`frame ${className}`}>
      <span className="corner tl" />
      <span className="corner tr" />
      <span className="corner bl" />
      <span className="corner br" />
      {title && <span className="plaque font-pixel">{title}</span>}
      {children}
    </div>
  );
}
