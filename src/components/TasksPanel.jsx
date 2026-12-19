import { useState } from 'react';

const inputClass =
  'block w-full min-w-0 rounded-[9px] border border-[var(--input-border)] bg-[var(--surface-alt)] px-3 py-2.5 text-sm outline-none transition placeholder:text-ink-muted hover:border-[var(--input-hover)] focus:border-accent focus:bg-[var(--surface)] focus:ring-[3px] focus:ring-accent/10';

export default function TasksPanel({ tasks, activeTaskId, actions }) {
  const [title, setTitle] = useState('');
  const [estimate, setEstimate] = useState('1');
  const [error, setError] = useState('');

  const submit = (event) => {
    event.preventDefault();
    const name = title.trim();
    if (!name) {
      setError('Give your task a name first.');
      return;
    }
    actions.addTask(name, estimate);
    setTitle('');
    setEstimate('1');
    setError('');
  };

  const doneCount = tasks.filter((task) => task.done).length;

  return (
    <section className="panel px-6 py-5 sm:px-6 sm:py-6">
      <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="mb-0.5 text-[10px] font-bold uppercase tracking-[0.12em] text-ink-muted">Your focus list</p>
          <h2 className="font-display text-[21px] font-bold tracking-[-0.01em] text-ink">Tasks</h2>
        </div>
        <span className="rounded-full border border-accent-line bg-accent-soft px-3 py-1 text-xs font-bold text-[var(--accent-on-soft)]">
          {tasks.length} {tasks.length === 1 ? 'task' : 'tasks'}
        </span>
      </div>

      <form onSubmit={submit} className="grid grid-cols-[minmax(0,1fr)_66px_auto] gap-2 max-[420px]:grid-cols-[minmax(0,1fr)_60px]">
        <label className="sr-only" htmlFor="task-title">Task name</label>
        <input
          id="task-title"
          type="text"
          value={title}
          onChange={(event) => {
            setTitle(event.target.value);
            if (error) setError('');
          }}
          maxLength={80}
          placeholder="What are you working on?"
          autoComplete="off"
          className={inputClass}
        />
        <label className="sr-only" htmlFor="task-estimate">Estimated pomodoros</label>
        <input
          id="task-estimate"
          type="number"
          min="1"
          max="12"
          value={estimate}
          onChange={(event) => setEstimate(event.target.value)}
          aria-label="Estimated pomodoros"
          title="Estimated pomodoros"
          className={`${inputClass} text-center`}
        />
        <button type="submit" className="btn bg-accent px-4 text-white hover:bg-accent-dark focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent max-[420px]:col-span-2">
          Add
        </button>
      </form>
      {error && <p role="alert" className="mt-1.5 text-xs font-semibold text-accent">{error}</p>}

      {tasks.length > 0 ? (
        <ul className="mt-3 grid max-h-[288px] gap-2 overflow-y-auto pr-0.5">
          {tasks.map((task) => {
            const active = task.id === activeTaskId;
            return (
              <li
                key={task.id}
                className={`flex items-center gap-2.5 rounded-[10px] border px-3 py-2.5 transition-colors ${
                  active ? 'border-accent-line bg-accent-soft' : 'border-[var(--border-light)] bg-[var(--surface-alt)] hover:border-[var(--input-border)]'
                }`}
              >
                <input
                  type="checkbox"
                  checked={task.done}
                  onChange={() => actions.toggleTask(task.id)}
                  aria-label={`Mark ${task.title} as ${task.done ? 'not done' : 'done'}`}
                  className="task-check focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
                />
                <button
                  type="button"
                  onClick={() => actions.selectTask(task.id)}
                  disabled={task.done}
                  className="min-w-0 flex-1 text-left disabled:cursor-default focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
                >
                  <span className={`block truncate text-sm font-semibold ${task.done ? 'text-ink-muted line-through' : 'text-ink'}`}>
                    {task.title}
                  </span>
                  <span className="mt-0.5 block text-[11px] tabular-nums text-ink-muted">
                    {task.completed}/{task.estimate} pomodoros
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => actions.selectTask(task.id)}
                  disabled={task.done}
                  className={`shrink-0 rounded-[7px] border px-2 py-1 text-[11px] font-bold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent disabled:opacity-50 ${
                    active
                      ? 'border-accent bg-accent text-white'
                      : 'border-[var(--input-border)] bg-[var(--surface)] text-ink-muted hover:border-accent-line hover:text-accent'
                  }`}
                >
                  {active ? 'Active' : 'Focus'}
                </button>
                <button
                  type="button"
                  onClick={() => actions.deleteTask(task.id)}
                  aria-label={`Delete ${task.title}`}
                  className="flex h-[30px] w-[30px] shrink-0 items-center justify-center rounded-[7px] text-ink-muted transition-colors hover:bg-accent-soft hover:text-accent focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
                >
                  <svg width="15" height="15" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                    <path d="M5 7h14" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
                    <path d="M9 7V5h6v2" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
                    <path d="M7 7l1 12h8l1-12" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" />
                    <path d="M10 11v5M14 11v5" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
                  </svg>
                </button>
              </li>
            );
          })}
        </ul>
      ) : (
        <div className="mt-3 flex items-center gap-3 rounded-[10px] border border-dashed border-[var(--input-border)] bg-[var(--surface-alt)] px-4 py-4">
          <span className="text-xl text-accent" aria-hidden="true">✦</span>
          <p className="text-[13px] leading-relaxed text-ink-muted">
            Add a task, then select it to track pomodoros against your goal.
          </p>
        </div>
      )}

      <div className="mt-3 flex min-h-[18px] justify-end">
        {doneCount > 0 && (
          <button type="button" onClick={actions.clearDone} className="rounded text-xs font-bold text-accent hover:text-accent-dark hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent">
            Clear completed
          </button>
        )}
      </div>
    </section>
  );
}
