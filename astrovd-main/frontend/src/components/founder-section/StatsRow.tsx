// StatsRow.tsx: icon + big number + label in 1fr 1fr grid matching the cards above.
import * as React from 'react';
import { CountUp } from './CountUp';

export type StatData = { icon: React.ReactNode; value: number; suffix?: string; label: string };

export function StatsRow({ stats }: { stats: StatData[] }) {
  return (
    <div className="fs__stats">
      {stats.map((s) => (
        <div className="fs-stat" key={s.label}>
          <span className="fs-stat__icon">{s.icon}</span>
          <div className="fs-stat__body">
            <span className="fs-stat__num">
              <CountUp value={s.value} />
              {s.suffix && <span className="fs-stat__plus">{s.suffix}</span>}
            </span>
            <span className="fs-stat__label">{s.label}</span>
          </div>
        </div>
      ))}
    </div>
  );
}
