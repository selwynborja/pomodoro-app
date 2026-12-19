import Heatmap from './Heatmap.jsx';
import { formatDuration } from '../lib/format';

export default function StatsPanel({ stats, totals }) {
  const { today, week, max, weekTotal, streak, goal, goalProgress, heatmap } = stats;

  return (
    <section className="panel px-6 py-5 sm:px-6 sm:py-6">
      <div className="mb-4">
        <p className="mb-0.5 text-[10px] font-bold uppercase tracking-[0.12em] text-ink-muted">Your progress</p>
        <h2 className="font-display text-[21px] font-bold tracking-[-0.01em] text-ink">Statistics</h2>
      </div>

      <div className="rounded-[10px] border border-[var(--border-light)] bg-[var(--surface-alt)] px-3.5 py-3">
        <div className="mb-2 flex items-baseline justify-between">
          <span className="text-[12px] font-semibold text-ink-soft">Daily goal</span>
          <span className="text-[12px] font-bold tabular-nums text-accent">
            {today.pomodoros} / {goal}
          </span>
        </div>
        <div className="h-2 overflow-hidden rounded-full bg-[var(--dot-empty)]">
          <div
            className="h-full rounded-full bg-accent transition-all duration-300"
            style={{ width: `${goalProgress * 100}%` }}
          />
        </div>
        <p className="mt-1.5 text-[10px] text-ink-muted">
          {today.pomodoros >= goal ? 'Goal reached — nice work.' : `${Math.max(0, goal - today.pomodoros)} to go today.`}
        </p>
      </div>

      <div className="mt-3 grid grid-cols-3 gap-2">
        <Stat value={today.pomodoros} label="Today" />
        <Stat value={formatDuration(today.minutes)} label="Focused today" />
        <Stat value={streak} label="Day streak" />
      </div>

      <div className="mb-3 mt-5 flex items-baseline justify-between">
        <span className="text-[10px] font-bold uppercase tracking-[0.12em] text-ink-muted">Last 7 days</span>
        <span className="text-[11px] font-semibold text-ink-muted">
          {weekTotal} {weekTotal === 1 ? 'pomodoro' : 'pomodoros'}
        </span>
      </div>

      <div
        className="grid h-[104px] grid-cols-7 items-end gap-2"
        role="img"
        aria-label={`Pomodoros over the last seven days: ${week.map((day) => `${day.label} ${day.count}`).join(', ')}`}
      >
        {week.map((day) => (
          <div key={day.key} className="flex h-full flex-col items-center justify-end gap-1.5">
            <div
              className={`w-full max-w-7 min-h-[5px] rounded-t-[5px] transition-all duration-200 ${
                day.count === 0 ? 'bg-[var(--bar-empty)]' : day.isToday ? 'bg-accent-dark' : 'bg-[var(--bar-active)]'
              }`}
              style={{ height: `${day.count === 0 ? 5 : Math.max(12, (day.count / max) * 84)}%` }}
            />
            <span className={`text-[10px] font-bold ${day.isToday ? 'text-accent' : 'text-ink-muted'}`}>
              {day.label}
            </span>
          </div>
        ))}
      </div>

      <div className="mt-5 border-t border-[var(--border-light)] pt-4">
        <p className="mb-2 text-[10px] font-bold uppercase tracking-[0.12em] text-ink-muted">12-week activity</p>
        <Heatmap weeks={heatmap} />
      </div>

      <p className="mt-3.5 border-t border-[var(--border-light)] pt-3 text-center text-xs text-ink-muted">
        {totals.pomodoros} pomodoros · {formatDuration(totals.minutes)} focused all time
      </p>
    </section>
  );
}

function Stat({ value, label }) {
  return (
    <div className="rounded-[10px] border border-[var(--border-light)] bg-[var(--surface-alt)] px-2.5 py-3.5 text-center">
      <strong className="block font-display text-[22px] font-bold leading-tight tabular-nums text-accent">{value}</strong>
      <span className="mt-1 block text-[11px] text-ink-muted">{label}</span>
    </div>
  );
}
