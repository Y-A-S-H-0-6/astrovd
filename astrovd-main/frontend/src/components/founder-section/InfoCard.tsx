// InfoCard.tsx: rounded gold-bordered card with icon + title + body.
import * as React from 'react';

export type InfoCardData = { icon: React.ReactNode; title: string; body: string };

export function InfoCard({ icon, title, body }: InfoCardData) {
  return (
    <li className="fs-card">
      <span className="fs-card__icon">{icon}</span>
      <div className="fs-card__content">
        <h3 className="fs-card__title">{title}</h3>
        <p className="fs-card__body">{body}</p>
      </div>
    </li>
  );
}
