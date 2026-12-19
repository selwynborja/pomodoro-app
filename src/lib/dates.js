export function dateKey(date) {
  const d = date instanceof Date ? date : new Date(date);
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function todayKey() {
  return dateKey(new Date());
}

export function lastNDays(count) {
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  return Array.from({ length: count }, (_, index) => {
    const date = new Date(today);
    date.setDate(today.getDate() - (count - 1 - index));
    return {
      key: dateKey(date),
      label: date.toLocaleDateString(undefined, { weekday: 'narrow' }),
      isToday: index === count - 1,
    };
  });
}

/** Weeks of Monday-to-Sunday days, ending with the current week. */
export function buildHeatmap(history, weeks = 12) {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const mondayOffset = (today.getDay() + 6) % 7;

  const start = new Date(today);
  start.setDate(today.getDate() - mondayOffset - (weeks - 1) * 7);

  return Array.from({ length: weeks }, (_, week) =>
    Array.from({ length: 7 }, (_, day) => {
      const date = new Date(start);
      date.setDate(start.getDate() + week * 7 + day);
      const key = dateKey(date);
      return {
        key,
        count: Math.max(0, Number(history[key]?.pomodoros) || 0),
        isToday: key === dateKey(today),
        isFuture: date > today,
        month: date.getMonth(),
      };
    }),
  );
}
