import { useEffect, useState } from 'react';
import FocusMode from './components/FocusMode.jsx';
import HistoryPanel from './components/HistoryPanel.jsx';
import SettingsPanel from './components/SettingsPanel.jsx';
import StatsPanel from './components/StatsPanel.jsx';
import TasksPanel from './components/TasksPanel.jsx';
import TimerPanel from './components/TimerPanel.jsx';
import Toast from './components/Toast.jsx';
import { usePomodoro } from './hooks/usePomodoro.js';
import { useToast } from './hooks/useToast.js';

export default function App() {
  const { toast, showToast } = useToast();
  const [focusMode, setFocusMode] = useState(false);
  const {
    timer,
    settings,
    tasks,
    presets,
    sessions,
    activeTaskId,
    activeTask,
    stats,
    totalPomodoros,
    totalMinutes,
    actions,
    exportData,
  } = usePomodoro({ onComplete: showToast });

  useEffect(() => {
    const handleKeyDown = (event) => {
      if (event.key === 'Escape' && focusMode) {
        setFocusMode(false);
        return;
      }
      const tag = event.target?.tagName;
      if (
        ['INPUT', 'TEXTAREA', 'SELECT'].includes(tag) ||
        event.target?.isContentEditable ||
        event.metaKey ||
        event.ctrlKey ||
        event.altKey
      ) {
        return;
      }

      if (event.code === 'Space') {
        event.preventDefault();
        actions.toggle();
      } else if (event.key.toLowerCase() === 'r') {
        actions.reset();
      } else if (event.key.toLowerCase() === 's') {
        actions.skip();
      } else if (event.key.toLowerCase() === 'f') {
        setFocusMode((value) => !value);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [actions, focusMode]);

  useEffect(() => {
    const bridge = window.electronApp;
    if (!bridge?.onCommand) return undefined;
    return bridge.onCommand((command) => {
      if (command === 'toggle') actions.toggle();
      else if (command === 'reset') actions.reset();
      else if (command === 'skip') actions.skip();
      else if (command === 'focus') setFocusMode((value) => !value);
      else if (command === 'focus-off') setFocusMode(false);
    });
  }, [actions]);

  useEffect(() => {
    window.electronApp?.sendState?.({ running: timer.running, mode: timer.mode, focusMode });
  }, [timer.running, timer.mode, focusMode]);

  useEffect(() => {
    window.electronApp?.setFocusMode?.(focusMode);
  }, [focusMode]);

  return (
    <div className="app-bg relative min-h-screen overflow-hidden text-ink">
      <div className="pointer-events-none absolute -right-32 top-40 h-[400px] w-[400px] rounded-full bg-[var(--blob-a)] opacity-40" aria-hidden="true" />
      <div className="pointer-events-none absolute -left-24 bottom-[4%] h-[280px] w-[280px] rounded-full bg-[var(--blob-b)] opacity-50" aria-hidden="true" />

      <main className="relative z-10 mx-auto max-w-[1120px] px-4 py-8 sm:px-6 sm:py-10">
        <header className="mb-6 flex flex-wrap items-end justify-between gap-5 px-0.5 pt-1">
          <div>
            <p className="mb-2.5 text-xs font-bold uppercase tracking-[0.13em] text-accent">Pomodoro technique</p>
            <h1 className="font-display text-[clamp(30px,4.5vw,44px)] font-bold leading-[1.12] tracking-[-0.03em] text-ink">
              Focus, one session at a time.
            </h1>
            <p className="mt-2.5 max-w-[590px] text-[15px] leading-[1.7] text-ink-muted">
              Work in focused sprints, take real breaks, and watch the progress add up. Everything is saved on this computer.
            </p>
          </div>
          <div className="inline-flex items-center gap-2.5 rounded-full border border-line bg-[var(--surface)] px-4 py-2.5 text-sm text-ink-soft shadow-sm">
            <span aria-hidden="true">🍅</span>
            <span>
              <strong className="font-display text-[17px] text-accent">{stats.today.pomodoros}</strong> / {settings.dailyGoal} today
            </span>
          </div>
        </header>

        <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1.02fr)_minmax(340px,0.98fr)]">
          <TimerPanel
            timer={timer}
            settings={settings}
            activeTask={activeTask}
            actions={actions}
            cycleLength={settings.longBreakEvery}
            onClearActive={actions.clearActive}
            onFocusMode={() => setFocusMode(true)}
          />

          <aside className="grid items-start gap-5 md:grid-cols-2 lg:grid-cols-1">
            <TasksPanel tasks={tasks} activeTaskId={activeTaskId} actions={actions} />
            <SettingsPanel settings={settings} presets={presets} actions={actions} onMessage={showToast} />
            <div className="md:col-span-2 lg:col-span-1">
              <StatsPanel stats={stats} totals={{ pomodoros: totalPomodoros, minutes: totalMinutes }} />
            </div>
            <div className="md:col-span-2 lg:col-span-1">
              <HistoryPanel
                sessions={sessions}
                exportData={exportData}
                onImport={actions.importData}
                onMessage={showToast}
              />
            </div>
          </aside>
        </div>

        <footer className="px-1 pt-6 text-center text-xs text-ink-muted">
          Focus for 25 minutes, break for 5. After four sessions, take a longer break. <span aria-hidden="true">🍅</span>
        </footer>
      </main>

      {focusMode && (
        <FocusMode
          timer={timer}
          settings={settings}
          activeTask={activeTask}
          actions={actions}
          cycleLength={settings.longBreakEvery}
          onExit={() => setFocusMode(false)}
        />
      )}

      <Toast message={toast} />
    </div>
  );
}
