import { useRef, useState } from 'react';
import { dateKey } from '../lib/dates';

function formatSessionDate(iso) {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '';
  return date.toLocaleString(undefined, {
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });
}

export default function HistoryPanel({ sessions, exportData, onImport, onMessage }) {
  const [showAll, setShowAll] = useState(false);
  const fileRef = useRef(null);
  const visible = showAll ? sessions : sessions.slice(0, 8);

  const download = () => {
    const blob = new Blob([JSON.stringify(exportData(), null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `pomodoro-backup-${dateKey(new Date())}.json`;
    link.click();
    URL.revokeObjectURL(url);
    onMessage('Backup downloaded.');
  };

  const upload = async (event) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    if (!window.confirm('Replace your current tasks and statistics with this backup? This cannot be undone.')) {
      return;
    }
    try {
      const parsed = JSON.parse(await file.text());
      if (!parsed || typeof parsed !== 'object') throw new Error('Invalid backup');
      onImport(parsed);
      onMessage('Backup imported.');
    } catch {
      onMessage('That backup file could not be read.');
    }
  };

  return (
    <section className="panel px-6 py-5 sm:px-6 sm:py-6">
      <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="mb-0.5 text-[10px] font-bold uppercase tracking-[0.12em] text-ink-muted">Your record</p>
          <h2 className="font-display text-[21px] font-bold tracking-[-0.01em] text-ink">History &amp; backup</h2>
        </div>
        <span className="rounded-full border border-accent-line bg-accent-soft px-3 py-1 text-xs font-bold text-[var(--accent-on-soft)]">
          {sessions.length} sessions
        </span>
      </div>

      {sessions.length === 0 ? (
        <p className="rounded-[10px] border border-dashed border-[var(--input-border)] bg-[var(--surface-alt)] px-4 py-4 text-[13px] text-ink-muted">
          Completed focus sessions will appear here.
        </p>
      ) : (
        <>
          <ul className="grid gap-1.5">
            {visible.map((session) => (
              <li
                key={session.id}
                className="flex items-center gap-3 rounded-[9px] border border-[var(--border-light)] bg-[var(--surface-alt)] px-3 py-2"
              >
                <span className="text-base" aria-hidden="true">🍅</span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-[13px] font-semibold text-ink">
                    {session.taskTitle || 'Unassigned focus session'}
                  </span>
                  <span className="block text-[11px] text-ink-muted">{formatSessionDate(session.at)}</span>
                </span>
                <span className="shrink-0 text-[12px] font-bold tabular-nums text-accent">{session.minutes} min</span>
              </li>
            ))}
          </ul>
          {sessions.length > 8 && (
            <button type="button" onClick={() => setShowAll((value) => !value)} className="mt-2.5 rounded text-xs font-bold text-accent hover:underline">
              {showAll ? 'Show recent only' : `Show all ${sessions.length} sessions`}
            </button>
          )}
        </>
      )}

      <div className="mt-4 flex flex-wrap gap-2 border-t border-[var(--border-light)] pt-4">
        <button type="button" onClick={download} className="btn border-line bg-[var(--surface)] px-4 text-[13px] text-ink-soft hover:text-ink">
          Export JSON
        </button>
        <button type="button" onClick={() => fileRef.current?.click()} className="btn border-line bg-[var(--surface)] px-4 text-[13px] text-ink-soft hover:text-ink">
          Import JSON
        </button>
        <input ref={fileRef} type="file" accept="application/json,.json" onChange={upload} className="hidden" aria-label="Import backup file" />
      </div>
      <p className="mt-2 text-[11px] text-ink-muted">Backups include tasks, settings, presets, history, and sessions.</p>
    </section>
  );
}
