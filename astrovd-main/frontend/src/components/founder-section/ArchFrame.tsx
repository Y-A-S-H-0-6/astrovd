// ArchFrame.tsx: the portrait arch image with aspect-ratio 4/5, flanked by ornamental vertical gold lines & consecrated golden lotus.
import * as React from 'react';
import { SideOrnament } from './SideOrnament';

type Props = { src?: string; alt?: string };

export function ArchFrame({ src = '/guruji-mughal-arch.png', alt = 'Dr. Pandit Vishal Dubey' }: Props) {
  return (
    <div className="fs-arch relative w-full h-full flex items-center justify-center">
      {/* Vertical ornamental gold lines flanking both sides of the image frame */}
      <SideOrnament className="fs-side fs-side--l" />
      <img
        src={src}
        alt={alt}
        className="fs-arch__img w-full h-full object-contain drop-shadow-[0_14px_26px_rgba(140,90,40,0.22)]"
      />
      <SideOrnament className="fs-side fs-side--r" />
    </div>
  );
}
