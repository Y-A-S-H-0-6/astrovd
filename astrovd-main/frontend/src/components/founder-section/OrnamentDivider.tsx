// OrnamentDivider.tsx: horizontal fading gold line with a centre diamond.
import * as React from 'react';

export function OrnamentDivider() {
  return (
    <div className="fs-orn" aria-hidden="true">
      <span className="fs-orn__line fs-orn__line--l" />
      <svg viewBox="0 0 14 14">
        <path d="M7 0l7 7-7 7-7-7 7-7Z" fill="#D9A04A" stroke="#B07A32" strokeWidth="1" />
      </svg>
      <span className="fs-orn__line fs-orn__line--r" />
    </div>
  );
}
