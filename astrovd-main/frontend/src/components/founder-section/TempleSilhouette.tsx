// TempleSilhouette.tsx: faint line-art temple cluster, bottom-right. Colour = currentColor.
import * as React from 'react';

export function TempleSilhouette() {
  return (
    <div className="fs-temples" aria-hidden="true">
      <svg viewBox="0 0 184 170" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinejoin="round" strokeLinecap="round">
        {/* tall shikhara, centre */}
        <path d="M84 170V92h34v78" />
        <path d="M80 92c2-20 8-36 21-50 13 14 19 30 21 50Z" />
        <path d="M90 92c1-14 5-26 11-36 6 10 10 22 11 36" />
        <path d="M101 42V22" />
        <circle cx="101" cy="19" r="3" />
        <path d="M92 170v-24c0-10 18-10 18 0v24" />
        <path d="M84 120h34M84 106h34" />
        {/* left small temple */}
        <path d="M30 170v-52h38v52" />
        <path d="M26 118c2-12 8-22 23-30 15 8 21 18 23 30Z" />
        <path d="M49 88V74" />
        <circle cx="49" cy="72" r="2.2" />
        <path d="M40 170v-18c0-8 18-8 18 0v18" />
        {/* right small temple */}
        <path d="M128 170v-44h40v44" />
        <path d="M124 126c2-10 9-18 24-24 15 6 22 14 24 24Z" />
        <path d="M148 102V90" />
        <circle cx="148" cy="88" r="2.2" />
        <path d="M139 170v-14c0-8 18-8 18 0v14" />
        {/* pennants */}
        <path d="M101 22l12 4-12 4" />
        {/* ground steps */}
        <path d="M6 170h178M14 164h160" />
      </svg>
    </div>
  );
}
