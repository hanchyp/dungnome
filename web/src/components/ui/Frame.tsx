// Panel pixel berornamen: bingkai batu berlapis, paku emas di sudut, dan
// papan judul (plaque) merah opsional di atas.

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
