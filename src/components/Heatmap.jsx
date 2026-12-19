const LABELS = ['M', '', 'W', '', 'F', '', ''];

export default function Heatmap({ weeks }) {
  const monthLabels = weeks.map((week, index) => {
    const month = week[0].month;
    return index === 0 || month !== weeks[index - 1][0].month
      ? new Date(2000, month, 1).toLocaleDateString(undefined, { month: 'short' })
      : '';
  });

  return (
    <div>
      <div className="mb-1.5 grid grid-cols-[16px_1fr] gap-2">
        <span />
        <div className="grid grid-cols-12 gap-1 text-[9px] text-ink-muted">
          {monthLabels.map((label, index) => (
            <span key={index}>{label}</span>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-[16px_1fr] gap-2">
        <div className="grid grid-rows-7 gap-1">
          {LABELS.map((label, index) => (
            <span key={index} className="text-[9px] leading-[11px] text-ink-muted">{label}</span>
          ))}
        </div>
        <div className="grid grid-flow-col grid-rows-7 gap-1">
          {weeks.flat().map((day) => (
            <span
              key={day.key}
              title={`${day.key}: ${day.count} ${day.count === 1 ? 'pomodoro' : 'pomodoros'}`}
              className={`h-[11px] w-[11px] rounded-[3px] ${
                day.isToday ? 'ring-1 ring-accent ring-offset-1 ring-offset-[var(--surface)]' : ''
              }`}
              style={{
                backgroundColor:
                  day.count === 0
                    ? 'var(--bar-empty)'
                    : `color-mix(in srgb, var(--color-accent) ${Math.min(100, 28 + day.count * 18)}%, var(--bar-empty))`,
                opacity: day.isFuture ? 0.35 : 1,
              }}
            />
          ))}
        </div>
      </div>

      <div className="mt-2 flex items-center justify-end gap-1.5 text-[10px] text-ink-muted">
        <span>Less</span>
        {[0, 1, 3, 6].map((count) => (
          <span
            key={count}
            className="h-[10px] w-[10px] rounded-[3px]"
            style={{
              backgroundColor:
                count === 0
                  ? 'var(--bar-empty)'
                  : `color-mix(in srgb, var(--color-accent) ${Math.min(100, 28 + count * 18)}%, var(--bar-empty))`,
            }}
          />
        ))}
        <span>More</span>
      </div>
    </div>
  );
}
