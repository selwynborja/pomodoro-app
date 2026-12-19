import { useCallback, useEffect, useMemo, useReducer, useRef } from 'react';
import { buildHeatmap, dateKey, lastNDays, todayKey } from '../lib/dates';
import { formatTime } from '../lib/format';
import { sendNotification } from '../lib/notifications';
import { loadState, saveState } from '../lib/storage';
import { playChime, unlockAudio } from '../lib/sound';
import { setAmbientVolume, startAmbient, stopAmbient } from '../lib/ambient';

export const DEFAULT_SETTINGS = {
  work: 25,
  shortBreak: 5,
  longBreak: 15,
  longBreakEvery: 4,
  dailyGoal: 4,
  autoStartBreaks: true,
  autoStartWork: false,
  sound: true,
  notifications: false,
  globalHotkeys: true,
  theme: 'light',
  ambient: 'off',
  ambientVolume: 0.35,
};

export const MODES = {
  work: { label: 'Focus', heading: 'Time to focus', action: 'Start focus' },
  short: { label: 'Short break', heading: 'Take a breather', action: 'Start break' },
  long: { label: 'Long break', heading: 'You earned a longer break', action: 'Start break' },
};

export const DEFAULT_PRESETS = [
  { id: 'classic', name: 'Classic 25/5', work: 25, shortBreak: 5, longBreak: 15, longBreakEvery: 4 },
  { id: 'deep', name: 'Deep work 50/10', work: 50, shortBreak: 10, longBreak: 20, longBreakEvery: 3 },
  { id: 'quick', name: 'Quick 15/3', work: 15, shortBreak: 3, longBreak: 10, longBreakEvery: 4 },
];

const MODE_KEYS = { work: 'work', short: 'shortBreak', long: 'longBreak' };
const LIMITS = {
  work: [1, 180],
  shortBreak: [1, 60],
  longBreak: [1, 90],
  longBreakEvery: [2, 8],
  dailyGoal: [1, 16],
};

export function durationMs(mode, settings) {
  return clamp(settings[MODE_KEYS[mode]], ...LIMITS[MODE_KEYS[mode]]) * 60_000;
}

function clamp(value, min, max) {
  const number = Math.round(Number(value));
  if (!Number.isFinite(number)) return min;
  return Math.min(max, Math.max(min, number));
}

function makeId() {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `id-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 9)}`;
}

function emptyDay() {
  return { pomodoros: 0, minutes: 0, tasks: 0 };
}

function sanitizeSettings(raw) {
  const merged = { ...DEFAULT_SETTINGS, ...(raw && typeof raw === 'object' ? raw : {}) };
  const result = {};
  Object.entries(LIMITS).forEach(([key, [min, max]]) => {
    result[key] = clamp(merged[key], min, max);
  });
  ['autoStartBreaks', 'autoStartWork', 'sound', 'notifications', 'globalHotkeys'].forEach((key) => {
    result[key] = Boolean(merged[key]);
  });
  result.theme = ['light', 'dark', 'system'].includes(merged.theme) ? merged.theme : 'light';
  result.ambient = ['off', 'rain', 'cafe', 'noise'].includes(merged.ambient) ? merged.ambient : 'off';
  const volume = Number(merged.ambientVolume);
  result.ambientVolume = Number.isFinite(volume) ? Math.min(1, Math.max(0, volume)) : 0.35;
  return result;
}

function sanitizeTasks(raw) {
  if (!Array.isArray(raw)) return [];
  return raw
    .filter((task) => task && typeof task.title === 'string')
    .map((task) => {
      const estimate = clamp(task.estimate, 1, 12);
      return {
        id: typeof task.id === 'string' ? task.id : makeId(),
        title: task.title.slice(0, 80),
        estimate,
        completed: clamp(task.completed, 0, estimate),
        done: Boolean(task.done),
        createdAt: task.createdAt || new Date().toISOString(),
      };
    });
}

function sanitizeHistory(raw) {
  if (!raw || typeof raw !== 'object') return {};
  return Object.fromEntries(
    Object.entries(raw)
      .filter(([key, value]) => /^\d{4}-\d{2}-\d{2}$/.test(key) && value && typeof value === 'object')
      .map(([key, value]) => [
        key,
        {
          pomodoros: Math.max(0, Number(value.pomodoros) || 0),
          minutes: Math.max(0, Number(value.minutes) || 0),
          tasks: Math.max(0, Number(value.tasks) || 0),
        },
      ]),
  );
}

function sanitizeSessions(raw) {
  if (!Array.isArray(raw)) return [];
  return raw
    .filter((session) => session && typeof session.at === 'string')
    .slice(0, 500)
    .map((session) => ({
      id: typeof session.id === 'string' ? session.id : makeId(),
      at: session.at,
      mode: MODES[session.mode] ? session.mode : 'work',
      minutes: Math.max(0, Number(session.minutes) || 0),
      taskId: typeof session.taskId === 'string' ? session.taskId : null,
      taskTitle: typeof session.taskTitle === 'string' ? session.taskTitle : '',
    }));
}

function sanitizePresets(raw) {
  const source = Array.isArray(raw) ? raw : DEFAULT_PRESETS;
  return source
    .filter((preset) => preset && typeof preset.name === 'string')
    .slice(0, 12)
    .map((preset) => ({
      id: typeof preset.id === 'string' ? preset.id : makeId(),
      name: preset.name.slice(0, 24),
      work: clamp(preset.work, ...LIMITS.work),
      shortBreak: clamp(preset.shortBreak, ...LIMITS.shortBreak),
      longBreak: clamp(preset.longBreak, ...LIMITS.longBreak),
      longBreakEvery: clamp(preset.longBreakEvery, ...LIMITS.longBreakEvery),
    }));
}

function withHistory(state, key) {
  if (state.history[key]) return state.history;
  return { ...state.history, [key]: emptyDay() };
}

function nextMode(mode, cycle, settings) {
  if (mode !== 'work') return 'work';
  return cycle % settings.longBreakEvery === 0 ? 'long' : 'short';
}

/** Finish the current session, record stats, and pick the next mode. */
function finalize(state, { count, silent = false, at = Date.now() }) {
  const { timer, settings } = state;
  let nextState = state;
  let extra = '';

  if (count && timer.mode === 'work') {
    const key = todayKey();
    const history = withHistory(state, key);
    const day = history[key];
    const minutes = clamp(settings.work, ...LIMITS.work);

    const tasks = state.tasks.map((task) => {
      if (task.id !== state.activeTaskId || task.done) return task;
      return { ...task, completed: Math.min(task.estimate, (task.completed || 0) + 1) };
    });
    const activeTask = tasks.find((task) => task.id === state.activeTaskId);
    if (activeTask && activeTask.completed >= activeTask.estimate) {
      extra = ` Goal reached for "${activeTask.title}".`;
    }

    const sessions = [
      {
        id: makeId(),
        at: new Date(at).toISOString(),
        mode: 'work',
        minutes,
        taskId: state.activeTaskId,
        taskTitle: activeTask?.title || '',
      },
      ...state.sessions,
    ].slice(0, 500);

    const historyEntry = {
      ...day,
      pomodoros: day.pomodoros + 1,
      minutes: day.minutes + minutes,
    };
    if (historyEntry.pomodoros === settings.dailyGoal) extra += ' Daily goal reached!';

    nextState = {
      ...state,
      tasks,
      sessions,
      history: { ...history, [key]: historyEntry },
      totalPomodoros: state.totalPomodoros + 1,
      totalMinutes: state.totalMinutes + minutes,
    };
  }

  const cycle = count && timer.mode === 'work' ? timer.cycle + 1 : timer.cycle;
  const mode = nextMode(timer.mode, cycle, settings);
  const newTimer = {
    ...timer,
    mode,
    cycle,
    sessions: count && timer.mode === 'work' ? timer.sessions + 1 : timer.sessions,
    remainingMs: durationMs(mode, settings),
    endsAt: null,
    running: false,
  };

  const shouldAutoStart =
    !silent &&
    ((mode === 'work' && settings.autoStartWork) || (mode !== 'work' && settings.autoStartBreaks));
  if (shouldAutoStart) {
    newTimer.running = true;
    newTimer.endsAt = at + newTimer.remainingMs;
  }

  const result = { ...nextState, timer: newTimer };

  if (count && !silent) {
    result.completion = {
      seq: state.completion.seq + 1,
      kind: mode === 'work' ? 'work' : 'break',
      message:
        timer.mode === 'work'
          ? `Focus complete. ${mode === 'long' ? 'Time for a long break' : 'Time for a short break'}.${extra}`
          : 'Break over. Ready for another focus session?',
    };
  }

  return result;
}

function createInitialState() {
  const saved = loadState();
  const settings = sanitizeSettings(saved?.settings);
  const tasks = sanitizeTasks(saved?.tasks);
  const savedTimer = saved?.timer;
  const mode = savedTimer && MODES[savedTimer.mode] ? savedTimer.mode : 'work';

  const base = {
    settings,
    tasks,
    presets: sanitizePresets(saved?.presets),
    sessions: sanitizeSessions(saved?.sessions),
    activeTaskId: tasks.some((task) => task.id === saved?.activeTaskId && !task.done)
      ? saved.activeTaskId
      : null,
    history: sanitizeHistory(saved?.history),
    totalPomodoros: Math.max(0, Number(saved?.totalPomodoros) || 0),
    totalMinutes: Math.max(0, Number(saved?.totalMinutes) || 0),
    completion: { seq: 0, kind: 'work', message: '' },
    timer: {
      mode,
      remainingMs: durationMs(mode, settings),
      running: false,
      endsAt: null,
      cycle: Math.max(0, Number(savedTimer?.cycle) || 0),
      sessions: Math.max(0, Number(savedTimer?.sessions) || 0),
    },
  };

  if (!savedTimer) return base;

  if (savedTimer.running && Number(savedTimer.endsAt)) {
    const left = Number(savedTimer.endsAt) - Date.now();
    if (left > 0) {
      return {
        ...base,
        timer: { ...base.timer, running: true, endsAt: Number(savedTimer.endsAt), remainingMs: left },
      };
    }
    base.timer.remainingMs = 0;
    return finalize(base, { count: true, silent: true, at: Number(savedTimer.endsAt) });
  }

  return {
    ...base,
    timer: {
      ...base.timer,
      remainingMs: clamp(
        Number(savedTimer.remainingMs) || durationMs(mode, settings),
        0,
        durationMs(mode, settings),
      ),
    },
  };
}

function reducer(state, action) {
  const { timer, settings } = state;
  const now = action.at ?? Date.now();

  switch (action.type) {
    case 'START': {
      const remainingMs = timer.remainingMs > 0 ? timer.remainingMs : durationMs(timer.mode, settings);
      return { ...state, timer: { ...timer, running: true, remainingMs, endsAt: now + remainingMs } };
    }

    case 'PAUSE': {
      if (!timer.running) return state;
      return {
        ...state,
        timer: {
          ...timer,
          running: false,
          remainingMs: Math.max(0, (timer.endsAt || now) - now),
          endsAt: null,
        },
      };
    }

    case 'TOGGLE':
      return timer.running
        ? reducer(state, { type: 'PAUSE', at: now })
        : reducer(state, { type: 'START', at: now });

    case 'RESET':
      return {
        ...state,
        timer: { ...timer, running: false, endsAt: null, remainingMs: durationMs(timer.mode, settings) },
      };

    case 'SET_MODE': {
      if (!MODES[action.mode]) return state;
      return {
        ...state,
        timer: {
          ...timer,
          mode: action.mode,
          running: false,
          endsAt: null,
          remainingMs: durationMs(action.mode, settings),
        },
      };
    }

    case 'TICK': {
      if (!timer.running || !timer.endsAt) return state;
      const remainingMs = timer.endsAt - now;
      if (remainingMs > 0) return { ...state, timer: { ...timer, remainingMs } };
      return finalize(state, { count: true, at: timer.endsAt });
    }

    case 'SKIP':
      return finalize(state, { count: false, at: now });

    case 'ADD_TASK': {
      const title = String(action.title || '').trim();
      if (!title) return state;
      const task = {
        id: makeId(),
        title: title.slice(0, 80),
        estimate: clamp(action.estimate, 1, 12),
        completed: 0,
        done: false,
        createdAt: now,
      };
      return {
        ...state,
        tasks: [task, ...state.tasks],
        activeTaskId: state.activeTaskId || task.id,
      };
    }

    case 'TOGGLE_TASK': {
      const task = state.tasks.find((entry) => entry.id === action.id);
      if (!task) return state;
      const key = todayKey();
      const history = withHistory(state, key);
      const day = history[key];
      const done = !task.done;
      const activeTaskId = done && state.activeTaskId === task.id ? null : state.activeTaskId;

      return {
        ...state,
        activeTaskId,
        tasks: state.tasks.map((entry) => (entry.id === task.id ? { ...entry, done } : entry)),
        history: {
          ...history,
          [key]: { ...day, tasks: Math.max(0, day.tasks + (done ? 1 : -1)) },
        },
      };
    }

    case 'SELECT_TASK': {
      const task = state.tasks.find((entry) => entry.id === action.id);
      if (!task || task.done) return state;
      return { ...state, activeTaskId: action.id };
    }

    case 'DELETE_TASK': {
      const tasks = state.tasks.filter((entry) => entry.id !== action.id);
      return {
        ...state,
        tasks,
        activeTaskId: state.activeTaskId === action.id ? null : state.activeTaskId,
      };
    }

    case 'CLEAR_DONE': {
      const tasks = state.tasks.filter((entry) => !entry.done);
      const activeTask = tasks.find((entry) => entry.id === state.activeTaskId);
      return { ...state, tasks, activeTaskId: activeTask ? state.activeTaskId : null };
    }

    case 'CLEAR_ACTIVE':
      return { ...state, activeTaskId: null };

    case 'UPDATE_SETTINGS': {
      const updated = sanitizeSettings({ ...settings, ...action.patch });
      const needsReset = !timer.running && action.patch[MODE_KEYS[timer.mode]] !== undefined;
      return {
        ...state,
        settings: updated,
        timer: needsReset ? { ...timer, remainingMs: durationMs(timer.mode, updated) } : timer,
      };
    }

    case 'RESET_SETTINGS': {
      const updated = sanitizeSettings(DEFAULT_SETTINGS);
      return {
        ...state,
        settings: updated,
        timer: timer.running ? timer : { ...timer, remainingMs: durationMs(timer.mode, updated) },
      };
    }

    case 'APPLY_PRESET': {
      const preset = state.presets.find((entry) => entry.id === action.id);
      if (!preset) return state;
      const updated = sanitizeSettings({
        ...settings,
        work: preset.work,
        shortBreak: preset.shortBreak,
        longBreak: preset.longBreak,
        longBreakEvery: preset.longBreakEvery,
      });
      return {
        ...state,
        settings: updated,
        timer: timer.running ? timer : { ...timer, remainingMs: durationMs(timer.mode, updated) },
      };
    }

    case 'SAVE_PRESET': {
      const name = String(action.name || '').trim().slice(0, 24);
      if (!name) return state;
      const preset = {
        id: makeId(),
        name,
        work: settings.work,
        shortBreak: settings.shortBreak,
        longBreak: settings.longBreak,
        longBreakEvery: settings.longBreakEvery,
      };
      return { ...state, presets: [...state.presets, preset].slice(-12) };
    }

    case 'DELETE_PRESET':
      return { ...state, presets: state.presets.filter((entry) => entry.id !== action.id) };

    case 'IMPORT_DATA': {
      const incoming = action.payload;
      if (!incoming || typeof incoming !== 'object') return state;
      const importedSettings = sanitizeSettings(incoming.settings);
      const tasks = sanitizeTasks(incoming.tasks);
      return {
        ...state,
        settings: importedSettings,
        tasks,
        presets: sanitizePresets(incoming.presets),
        sessions: sanitizeSessions(incoming.sessions),
        history: sanitizeHistory(incoming.history),
        totalPomodoros: Math.max(0, Number(incoming.totalPomodoros) || 0),
        totalMinutes: Math.max(0, Number(incoming.totalMinutes) || 0),
        activeTaskId: tasks.some((task) => task.id === incoming.activeTaskId && !task.done)
          ? incoming.activeTaskId
          : null,
        timer: {
          ...timer,
          running: false,
          endsAt: null,
          remainingMs: durationMs(timer.mode, importedSettings),
        },
      };
    }

    default:
      return state;
  }
}

export function usePomodoro({ onComplete } = {}) {
  const [state, dispatch] = useReducer(reducer, undefined, createInitialState);
  const onCompleteRef = useRef(onComplete);
  const lastCompletion = useRef(state.completion.seq);
  const ambientVolumeRef = useRef(state.settings.ambientVolume);

  useEffect(() => {
    onCompleteRef.current = onComplete;
  }, [onComplete]);

  useEffect(() => {
    document.body.dataset.mode = state.timer.mode;
  }, [state.timer.mode]);

  useEffect(() => {
    const root = document.documentElement;
    const media = window.matchMedia('(prefers-color-scheme: dark)');
    const apply = () => {
      root.dataset.theme =
        state.settings.theme === 'system'
          ? media.matches
            ? 'dark'
            : 'light'
          : state.settings.theme;
    };
    apply();
    if (state.settings.theme !== 'system') return undefined;
    media.addEventListener('change', apply);
    return () => media.removeEventListener('change', apply);
  }, [state.settings.theme]);

  useEffect(() => {
    if (!state.timer.running) return undefined;

    const tick = () => dispatch({ type: 'TICK', at: Date.now() });
    const interval = window.setInterval(tick, 250);
    document.addEventListener('visibilitychange', tick);
    window.addEventListener('focus', tick);

    return () => {
      window.clearInterval(interval);
      document.removeEventListener('visibilitychange', tick);
      window.removeEventListener('focus', tick);
    };
  }, [state.timer.running]);

  useEffect(() => {
    ambientVolumeRef.current = state.settings.ambientVolume;
    setAmbientVolume(state.settings.ambientVolume);
  }, [state.settings.ambientVolume]);

  useEffect(() => {
    const shouldPlay =
      state.settings.ambient !== 'off' && state.timer.running && state.timer.mode === 'work';
    if (!shouldPlay) {
      stopAmbient();
      return undefined;
    }
    startAmbient(state.settings.ambient, ambientVolumeRef.current);
    return () => stopAmbient();
  }, [state.settings.ambient, state.timer.running, state.timer.mode]);

  useEffect(() => {
    window.electronApp?.setGlobalHotkeys?.(state.settings.globalHotkeys);
  }, [state.settings.globalHotkeys]);

  useEffect(() => {
    const saved = {
      settings: state.settings,
      tasks: state.tasks,
      presets: state.presets,
      sessions: state.sessions,
      activeTaskId: state.activeTaskId,
      history: state.history,
      totalPomodoros: state.totalPomodoros,
      totalMinutes: state.totalMinutes,
      timer: {
        ...state.timer,
        remainingMs: Math.ceil(state.timer.remainingMs / 1000) * 1000,
      },
    };
    saveState(saved);
  }, [
    state.settings,
    state.tasks,
    state.presets,
    state.sessions,
    state.activeTaskId,
    state.history,
    state.totalPomodoros,
    state.totalMinutes,
    state.timer.mode,
    state.timer.running,
    state.timer.endsAt,
    state.timer.cycle,
    state.timer.sessions,
    Math.ceil(state.timer.remainingMs / 1000),
  ]);

  useEffect(() => {
    if (state.completion.seq <= lastCompletion.current) return;
    lastCompletion.current = state.completion.seq;

    const { completion, settings } = state;
    if (settings.sound) playChime(completion.kind === 'break' ? 'break' : 'work');
    if (settings.notifications) {
      sendNotification(completion.kind === 'break' ? 'Back to focus' : 'Break time', completion.message);
    }
    onCompleteRef.current?.(completion.message);
  }, [state.completion.seq]);

  useEffect(() => {
    const label = MODES[state.timer.mode].label;
    document.title = state.timer.running
      ? `${formatTime(state.timer.remainingMs)} · ${label} — Pomodoro`
      : 'Pomodoro — Focus with intention';
  }, [state.timer.running, state.timer.mode, Math.ceil(state.timer.remainingMs / 1000)]);

  useEffect(() => {
    if (!window.electronApp?.isElectron) return;
    const total = durationMs(state.timer.mode, state.settings);
    const progress =
      state.timer.running && total > 0
        ? Math.min(1, Math.max(0, 1 - state.timer.remainingMs / total))
        : -1;
    window.electronApp.setProgress(progress);
  }, [state.timer.running, state.timer.mode, state.timer.remainingMs, state.settings]);

  const stats = useMemo(() => {
    const key = todayKey();
    const today = state.history[key] || emptyDay();
    const days = lastNDays(7);
    const week = days.map((day) => ({
      ...day,
      count: Math.max(0, Number(state.history[day.key]?.pomodoros) || 0),
    }));
    const max = Math.max(1, ...week.map((day) => day.count));
    const weekTotal = week.reduce((sum, day) => sum + day.count, 0);
    const goal = state.settings.dailyGoal;

    const cursor = new Date();
    cursor.setHours(0, 0, 0, 0);
    if (!(Number(state.history[dateKey(cursor)]?.pomodoros) > 0)) {
      cursor.setDate(cursor.getDate() - 1);
    }
    let streak = 0;
    while (Number(state.history[dateKey(cursor)]?.pomodoros) > 0) {
      streak += 1;
      cursor.setDate(cursor.getDate() - 1);
    }

    return {
      today,
      week,
      max,
      weekTotal,
      streak,
      goal,
      goalProgress: Math.min(1, today.pomodoros / goal),
      heatmap: buildHeatmap(state.history, 12),
    };
  }, [state.history, state.settings.dailyGoal]);

  const actions = useMemo(
    () => ({
      toggle: () => {
        unlockAudio();
        dispatch({ type: 'TOGGLE', at: Date.now() });
      },
      reset: () => dispatch({ type: 'RESET', at: Date.now() }),
      skip: () => dispatch({ type: 'SKIP', at: Date.now() }),
      setMode: (mode) => dispatch({ type: 'SET_MODE', mode, at: Date.now() }),
      addTask: (title, estimate) => dispatch({ type: 'ADD_TASK', title, estimate, at: Date.now() }),
      toggleTask: (id) => dispatch({ type: 'TOGGLE_TASK', id, at: Date.now() }),
      selectTask: (id) => dispatch({ type: 'SELECT_TASK', id, at: Date.now() }),
      deleteTask: (id) => dispatch({ type: 'DELETE_TASK', id, at: Date.now() }),
      clearDone: () => dispatch({ type: 'CLEAR_DONE', at: Date.now() }),
      clearActive: () => dispatch({ type: 'CLEAR_ACTIVE', at: Date.now() }),
      updateSettings: (patch) => dispatch({ type: 'UPDATE_SETTINGS', patch, at: Date.now() }),
      resetSettings: () => dispatch({ type: 'RESET_SETTINGS', at: Date.now() }),
      applyPreset: (id) => dispatch({ type: 'APPLY_PRESET', id, at: Date.now() }),
      savePreset: (name) => dispatch({ type: 'SAVE_PRESET', name, at: Date.now() }),
      deletePreset: (id) => dispatch({ type: 'DELETE_PRESET', id, at: Date.now() }),
      importData: (payload) => dispatch({ type: 'IMPORT_DATA', payload, at: Date.now() }),
    }),
    [],
  );

  const exportData = useCallback(() => ({
    version: 1,
    exportedAt: new Date().toISOString(),
    settings: state.settings,
    presets: state.presets,
    tasks: state.tasks,
    activeTaskId: state.activeTaskId,
    history: state.history,
    totalPomodoros: state.totalPomodoros,
    totalMinutes: state.totalMinutes,
    sessions: state.sessions,
    timer: state.timer,
  }), [state]);

  return {
    ...state,
    actions,
    exportData,
    stats,
    activeTask: state.tasks.find((task) => task.id === state.activeTaskId) || null,
  };
}
