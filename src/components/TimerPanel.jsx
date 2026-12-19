import { durationMs, MODES } from '../hooks/usePomodoro';
import { formatTime } from '../lib/format';

const RADIUS = 116;
const CIRCUMFERENCE = 2 * Math.PI * RADIUS;

function PlayIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d="M8 5.5v13l11-6.5z" />
    </svg>
  );
}

function PauseIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d="M7 5h3.5v14H7zM13.5 5H17v14h-3.5z" />
    </svg>
  );
}

export default function TimerPanel({ timer, settings, activeTask, actions, cycleLength, onClearActive, onFocusMode }) {
  const { mode, remainingMs, running, cycle } = timer;
  const total = durationMs(mode, settings);
  const progress = total > 0 ? Math.min(1, Math.max(0, 1 - remainingMs / total)) : 0;
  const filledDots = mode === 'long' ? cycleLength : cycle % cycleLength;
  const startLabel = running ? 'Pause' : remainingMs < total ? 'Resume' : MODES[mode].action;

  return (
    <section className="panel px-6 py-6 sm:px-7 sm:py-7">
      <div role="tablist" aria-label="Timer mode" className="grid grid-cols-3 gap-1 rounded-xl bg-[var(--tab-bg)] p-1">
        {Object.entries(MODES).map(([key, item]) => (
          <button
            key={key}
            type="button"
            role="tab"
            aria-selected={mode === key}
            onClick={() => actions.setMode(key)}
            className={`rounded-lg px-2 py-2 text-[13px] font-bold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--mode-accent)] ${
              mode === key
                ? 'bg-[var(--surface)] text-[var(--mode-accent)] shadow-sm'
                : 'text-ink-muted hover:text-ink'
            }`}
          >
            {item.label}
          </button>
        ))}
      </div>

      <div className="mt-7 flex flex-col items-center">
        <div className="relative aspect-square w-[min(280px,78vw)]">
          <svg viewBox="0 0 260 260" className="h-full w-full -rotate-90" aria-hidden="true">
            <circle cx="130" cy="130" r={RADIUS} className="fill-none stroke-[var(--ring-track)] stroke-[9]" />
            <circle
              cx="130"
              cy="130"
              r={RADIUS}
              className="ring-progress fill-none stroke-[var(--mode-accent)] stroke-[9]"
              strokeDasharray={CIRCUMFERENCE}
              strokeDashoffset={CIRCUMFERENCE * (1 - progress)}
              strokeLinecap="round"
            />
          </svg>
          <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
            <p className="mb-1.5 text-[11px] font-bold uppercase tracking-[0.14em] text-[var(--mode-accent)]">
              {MODES[mode].heading}
            </p>
            <p className="font-display text-[clamp(52px,11vw,70px)] font-bold leading-none tracking-[-0.04em] tabular-nums text-ink" aria-live="off">
              {formatTime(remainingMs)}
            </p>
            <p className="mt-2.5 text-[13px] text-ink-muted">
              {mode === 'work'
                ? `Session ${(cycle % cycleLength) + 1} of ${cycleLength}`
                : 'Breathe. Stretch. Step away.'}
            </p>
          </div>
        </div>

        <div className="mt-5 flex gap-2" aria-label="Sessions until long break">
          {Array.from({ length: cycleLength }, (_, index) => (
            <span
              key={index}
              className={`h-2.5 w-2.5 rounded-full transition-all duration-200 ${
                index < filledDots ? 'scale-110 bg-[var(--mode-accent)]' : 'bg-[var(--dot-empty)]'
              }`}
            />
          ))}
        </div>

        {activeTask && (
          <div className="mt-5 flex max-w-full items-center gap-2 rounded-full bg-[var(--mode-soft)] px-3 py-1.5 text-[13px] text-ink-soft">
            <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-[var(--mode-accent)]" />
            <span className="text-ink-muted">Working on</span>
            <strong className="max-w-[190px] truncate font-bold text-ink">{activeTask.title}</strong>
            <button
              type="button"
              onClick={onClearActive}
              aria-label="Clear active task"
              className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-[17px] leading-none text-ink-muted hover:bg-black/5 hover:text-ink"
            >
              &times;
            </button>
          </div>
        )}

        <div className="mt-6 flex w-full max-w-[330px] gap-2.5">
          <button
            type="button"
            onClick={actions.toggle}
            className="btn flex-1 bg-[var(--mode-accent)] text-white shadow-[0_3px_8px_rgba(0,0,0,0.18)] hover:brightness-95 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--mode-accent)]"
          >
            {running ? <PauseIcon /> : <PlayIcon />}
            <span>{startLabel}</span>
          </button>
          <button type="button" onClick={actions.reset} aria-label="Reset timer" title="Reset timer (R)" className="btn w-[46px] shrink-0 border-line bg-[var(--surface)] px-0 text-ink-soft hover:bg-[var(--surface-alt)] hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--mode-accent)]">
            <svg width="17" height="17" viewBox="0 0 24 24" fill="none" aria-hidden="true">
              <path d="M4 11a8 8 0 1 1 2.3 6.1" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" />
              <path d="M4 5v6h6" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </button>
          <button type="button" onClick={actions.skip} aria-label="Skip session" title="Skip session (S)" className="btn w-[46px] shrink-0 border-line bg-[var(--surface)] px-0 text-ink-soft hover:bg-[var(--surface-alt)] hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--mode-accent)]">
            <svg width="17" height="17" viewBox="0 0 24 24" fill="none" aria-hidden="true">
              <path d="M5 5.5v13l9-6.5z" stroke="currentColor" strokeWidth="1.9" strokeLinejoin="round" />
              <path d="M18 5v14" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" />
            </svg>
          </button>
          <button type="button" onClick={onFocusMode} aria-label="Enter focus mode" title="Focus mode (F)" className="btn w-[46px] shrink-0 border-line bg-[var(--surface)] px-0 text-ink-soft hover:bg-[var(--surface-alt)] hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--mode-accent)]">
            <svg width="17" height="17" viewBox="0 0 24 24" fill="none" aria-hidden="true">
              <path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </button>
        </div>

        <p className="mt-4 text-center text-[11px] text-[var(--faint)]">
          <kbd className="rounded border border-[var(--kbd-border)] bg-[var(--surface)] px-1.5 py-0.5 text-[10px] font-bold text-ink-soft">Space</kbd> start / pause
          <span className="mx-1.5">·</span>
          <kbd className="rounded border border-[var(--kbd-border)] bg-[var(--surface)] px-1.5 py-0.5 text-[10px] font-bold text-ink-soft">R</kbd> reset
          <span className="mx-1.5">·</span>
          <kbd className="rounded border border-[var(--kbd-border)] bg-[var(--surface)] px-1.5 py-0.5 text-[10px] font-bold text-ink-soft">S</kbd> skip
          <span className="mx-1.5">·</span>
          <kbd className="rounded border border-[var(--kbd-border)] bg-[var(--surface)] px-1.5 py-0.5 text-[10px] font-bold text-ink-soft">F</kbd> focus mode
        </p>
      </div>
    </section>
  );
}
