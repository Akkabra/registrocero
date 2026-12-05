import { useEffect, useState } from 'react';

export interface FormattedDateInfo {
  fullDate: string;
  isoDate: string;
  timeShort: string;
  greeting: string;
}

function computeDateInfo(now: Date): FormattedDateInfo {
  const hour = now.getHours();
  let greeting = 'Observación nocturna';
  if (hour >= 5 && hour < 12) {
    greeting = 'Buenos días';
  } else if (hour >= 12 && hour < 19) {
    greeting = 'Buenas tardes';
  } else {
    greeting = 'Buenas noches';
  }

  const weekday = new Intl.DateTimeFormat('es-ES', { weekday: 'long' }).format(now);
  const day = new Intl.DateTimeFormat('es-ES', { day: '2-digit' }).format(now);
  const month = new Intl.DateTimeFormat('es-ES', { month: 'long' }).format(now);
  const year = now.getFullYear();

  const capitalizedWeekday = weekday.charAt(0).toUpperCase() + weekday.slice(1);
  const fullDate = `${capitalizedWeekday}, ${day} de ${month} de ${year}`;

  const mm = String(now.getMonth() + 1).padStart(2, '0');
  const dd = String(now.getDate()).padStart(2, '0');
  const isoDate = `${year}.${mm}.${dd}`;

  const hh = String(hour).padStart(2, '0');
  const min = String(now.getMinutes()).padStart(2, '0');
  const timeShort = `${hh}:${min}`;

  return { fullDate, isoDate, timeShort, greeting };
}

export function useCurrentDate(): FormattedDateInfo {
  const [info, setInfo] = useState<FormattedDateInfo>(() => computeDateInfo(new Date()));

  useEffect(() => {
    const interval = window.setInterval(() => {
      setInfo(computeDateInfo(new Date()));
    }, 30000);
    return () => window.clearInterval(interval);
  }, []);

  return info;
}
