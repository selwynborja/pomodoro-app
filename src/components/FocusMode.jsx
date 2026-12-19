import { durationMs, MODES } from '../hooks/usePomodoro';
import { formatTime } from '../lib/format';

const RADIUS = 180;
const CIRCUMFERENCE = 2 * Math.PI * RADIUS;

export default function FocusMode({ timer, settings, activeTask, actions, cycleLength, onExit }) {
  const { mode, remainingMs, running, cycle } = timer;
  const total = durationMs(mode, settings);
  const progress = total > 0 ? Math.min(1, Math.max(0, 1 - remainingMs / total)) : 0;
  const filledDots = mode === 'long' ? cycleLength : cycle % cycleLength;

  return (
    <div className="focus-overlay fixed inset-0 z-[80] flex flex-col items-center justify-center px-6 text-ink">
      <button
        type="button"
        onClick={onExit}
        className="absolute right-6 top-6 rounded-lg border border-line bg-[var(--surface)] px-4 py-2 text-sm font-bold text-ink-soft shadow-sm transition hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--mode-accent)]"
      >
        Exit focus mode <span className="ml-1 text-ink-muted">(Esc)</span>
      </button>

      <p className="mb-4 text-xs font-bold uppercase tracking-[0.2em] text-[var(--mode-accent)]">
        {MODES[mode].heading}
      </p>

      <div className="relative aspect-square w-[min(520px,80vw)]">
        <svg viewBox="0 0 400 400" className="h-full w-full -rotate-90" aria-hidden="true">
          <circle cx="200" cy="200" r={RADIUS} className="fill-none stroke-[var(--ring-track)] stroke-[7]" />
          <circle
            cx="200"
            cy="200"
            r={RADIUS}
            className="ring-progress fill-none stroke-[var(--mode-accent)] stroke-[7]"
            strokeDasharray={CIRCUMFERENCE}
            strokeDashoffset={CIRCUMFERENCE * (1 - progress)}
            strokeLinecap="round"
          />
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
          <p className="font-display text-[clamp(76px,16vw,140px)] font-bold leading-none tracking-[-0.05em] tabular-nums">
            {formatTime(remainingMs)}
          </p>
          <p className="mt-4 text-sm font-medium text-ink-muted">
            {mode === 'work' ? `Focus session ${(cycle % cycleLength) + 1} of ${cycleLength}` : 'Take a proper break'}
          </p>
        </div>
      </div>

      <div className="mt-4 flex gap-2" aria-hidden="true">
        {Array.from({ length: cycleLength }, (_, index) => (
          <span
            key={index}
            className={`h-2.5 w-2.5 rounded-full ${index < filledDots ? 'bg-[var(--mode-accent)]' : 'bg-[var(--dot-empty)]'}`}
          />
        ))}
      </div>

      <div className="mt-6 min-h-[24px] text-center text-sm">
        {activeTask ? (
          <span className="rounded-full bg-[var(--mode-soft)] px-4 py-1.5">
            <span className="text-ink-muted">Working on </span>
            <strong className="font-bold">{activeTask.title}</strong>
          </span>
        ) : (
          <span className="text-ink-muted">No task selected</span>
        )}
      </div>

      <div className="mt-7 flex items-center gap-3">
        <button
          type="button"
          onClick={actions.toggle}
          className="btn min-w-[170px] bg-[var(--mode-accent)] text-white hover:brightness-95 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--mode-accent)]"
        >
          {running ? 'Pause' : remainingMs < total ? 'Resume' : MODES[mode].action}
        </button>
        <button type="button" onClick={actions.reset} className="btn border-line bg-[var(--surface)] text-ink-soft hover:text-ink">Reset</button>
        <button type="button" onClick={actions.skip} className="btn border-line bg-[var(--surface)] text-ink-soft hover:text-ink">Skip</button>
      </div>
    </div>
  );
}
