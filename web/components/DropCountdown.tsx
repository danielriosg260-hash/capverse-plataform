"use client";

import { useEffect, useState } from "react";

export function DropCountdown({ target }: { target: number }) {
  const [now, setNow] = useState<number>();
  useEffect(() => {
    const tick = () => { const time = Date.now(); setNow(time); return time < target; };
    if (!tick()) return;
    const interval = window.setInterval(() => { if (!tick()) window.clearInterval(interval); }, 1000);
    return () => window.clearInterval(interval);
  }, [target]);
  if (now === undefined) return null;
  const seconds = Math.max(0, Math.floor((target - now) / 1000));
  if (now >= target) return <p>La fecha programada ya llegó.</p>;
  const units = [
    [Math.floor(seconds / 86400), "días"], [Math.floor(seconds / 3600) % 24, "horas"],
    [Math.floor(seconds / 60) % 60, "minutos"], [seconds % 60, "segundos"],
  ] as const;
  return <div className="drop-countdown" role="timer" aria-label="Tiempo hasta el lanzamiento">
    {units.map(([value, label]) => <div key={label}><strong>{String(value).padStart(2, "0")}</strong><span>{label}</span></div>)}
  </div>;
}
