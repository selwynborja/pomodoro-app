import { useEffect, useState } from 'react';
import { requestNotificationPermission } from '../lib/notifications';

const DURATION_FIELDS = [
  { key: 'work', label: 'Focus', suffix: 'min' },
  { key: 'shortBreak', label: 'Short break', suffix: 'min' },
  { key: 'longBreak', label: 'Long break', suffix: 'min' },
  { key: 'longBreakEvery', label: 'Long break every', suffix: 'sessions' },
];

const inputClass =
  'block w-full min-w-0 rounded-[9px] border border-[var(--input-border)] bg-[var(--surface-alt)] px-3 py-2.5 text-sm outline-none transition placeholder:text-ink-muted hover:border-[var(--input-hover)] focus:border-accent focus:bg-[var(--surface)] focus:ring-[3px] focus:ring-accent/10';

const sectionTitle = 'mb-2.5 text-[10px] font-bold uppercase tracking-[0.12em] text-ink-muted';

export default function SettingsPanel({ settings, presets, actions, onMessage }) {
  const [drafts, setDrafts] = useState(() =>
    Object.fromEntries(DURATION_FIELDS.map(({ key }) => [key, String(settings[key])])),
  );
  const [presetName, setPresetName] = useState('');

  useEffect(() => {
    setDrafts(Object.fromEntries(DURATION_FIELDS.map(({ key }) => [key, String(settings[key])])));
  }, [settings.work, settings.shortBreak, settings.longBreak, settings.longBreakEvery]);

  const commit = (key) => {
    const value = Number(drafts[key]);
    if (Number.isFinite(value) && value > 0) {
      actions.updateSettings({ [key]: value });
    } else {
      setDrafts((current) => ({ ...current, [key]: String(settings[key]) }));
    }
  };

  const toggleNotifications = async (checked) => {
    if (checked) {
      const result = await requestNotificationPermission();
      if (result !== 'granted' && result !== 'unsupported') {
        onMessage('Notifications are blocked in your browser settings.');
        return;
      }
    }
    actions.updateSettings({ notifications: checked });
  };

  return (
    <section className="panel px-6 py-5 sm:px-6 sm:py-6">
      <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="mb-0.5 text-[10px] font-bold uppercase tracking-[0.12em] text-ink-muted">Make it yours</p>
          <h2 className="font-display text-[21px] font-bold tracking-[-0.01em] text-ink">Settings</h2>
        </div>
        <button type="button" onClick={actions.resetSettings} className="rounded text-xs font-bold text-accent hover:text-accent-dark hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent">
          Restore defaults
        </button>
      </div>

      <p className={sectionTitle}>Timers</p>
      <div className="grid grid-cols-2 gap-x-4 gap-y-3.5">
        {DURATION_FIELDS.map(({ key, label, suffix }) => (
          <label key={key} className="block min-w-0">
            <span className="mb-1.5 inline-block text-[13px] font-semibold text-ink-soft">{label}</span>
            <span className="relative block">
              <input
                type="number"
                min={key === 'longBreakEvery' ? 2 : 1}
                max={key === 'work' ? 180 : key === 'shortBreak' ? 60 : key === 'longBreak' ? 90 : 8}
                value={drafts[key]}
                onChange={(event) => setDrafts((current) => ({ ...current, [key]: event.target.value }))}
                onBlur={() => commit(key)}
                onKeyDown={(event) => {
                  if (event.key === 'Enter') event.currentTarget.blur();
                }}
                className={`${inputClass} pr-16`}
              />
              <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-[11px] text-ink-muted">
                {suffix}
              </span>
            </span>
          </label>
        ))}
      </div>

      <div className="mt-4 grid grid-cols-2 gap-4 border-t border-[var(--border-light)] pt-4">
        <label className="block">
          <span className="mb-1.5 inline-block text-[13px] font-semibold text-ink-soft">Daily goal</span>
          <span className="relative block">
            <input
              type="number"
              min="1"
              max="16"
              value={settings.dailyGoal}
              onChange={(event) => actions.updateSettings({ dailyGoal: event.target.value })}
              className={`${inputClass} pr-14`}
            />
            <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-[11px] text-ink-muted">pomos</span>
          </span>
        </label>
        <div>
          <span className="mb-1.5 inline-block text-[13px] font-semibold text-ink-soft">Appearance</span>
          <div className="flex rounded-[9px] border border-[var(--input-border)] bg-[var(--surface-alt)] p-1">
            {['light', 'dark', 'system'].map((theme) => (
              <button
                key={theme}
                type="button"
                onClick={() => actions.updateSettings({ theme })}
                aria-pressed={settings.theme === theme}
                className={`flex-1 rounded-md px-1 py-1.5 text-[11px] font-bold capitalize transition-colors ${
                  settings.theme === theme
                    ? 'bg-accent text-white'
                    : 'text-ink-muted hover:text-ink'
                }`}
              >
                {theme}
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="mt-4 border-t border-[var(--border-light)] pt-4">
        <p className={sectionTitle}>Timer presets</p>
        <div className="flex flex-wrap gap-2">
          {presets.map((preset) => (
            <span key={preset.id} className="inline-flex items-center rounded-full border border-[var(--input-border)] bg-[var(--surface-alt)] pl-3 pr-1.5 py-1 text-[11px] font-semibold text-ink-soft">
              <button type="button" onClick={() => actions.applyPreset(preset.id)} title={`${preset.work}/${preset.shortBreak}/${preset.longBreak}`} className="hover:text-accent">
                {preset.name}
              </button>
              <button type="button" onClick={() => actions.deletePreset(preset.id)} aria-label={`Delete preset ${preset.name}`} className="ml-1.5 flex h-4 w-4 items-center justify-center rounded-full text-[13px] text-ink-muted hover:bg-accent-soft hover:text-accent">
                &times;
              </button>
            </span>
          ))}
        </div>
        <form
          className="mt-2.5 flex gap-2"
          onSubmit={(event) => {
            event.preventDefault();
            if (!presetName.trim()) return;
            actions.savePreset(presetName);
            setPresetName('');
            onMessage('Preset saved.');
          }}
        >
          <input
            type="text"
            value={presetName}
            onChange={(event) => setPresetName(event.target.value)}
            maxLength={24}
            placeholder="Save current timers as…"
            className={inputClass}
          />
          <button type="submit" className="btn border-line bg-[var(--surface)] px-4 text-ink-soft hover:text-ink">Save</button>
        </form>
      </div>

      <div className="mt-4 border-t border-[var(--border-light)] pt-4">
        <p className={sectionTitle}>Ambient sound</p>
        <div className="grid grid-cols-[minmax(0,1fr)_120px] items-center gap-3">
          <select
            value={settings.ambient}
            onChange={(event) => actions.updateSettings({ ambient: event.target.value })}
            className={inputClass}
          >
            <option value="off">Off</option>
            <option value="rain">Rain</option>
            <option value="cafe">Café murmur</option>
            <option value="noise">White noise</option>
          </select>
          <label className="flex items-center gap-2 text-[11px] font-semibold text-ink-muted">
            <input
              type="range"
              min="0"
              max="100"
              value={Math.round(settings.ambientVolume * 100)}
              onChange={(event) => actions.updateSettings({ ambientVolume: Number(event.target.value) / 100 })}
              className="w-full"
              aria-label="Ambient volume"
            />
            <span className="w-7 tabular-nums">{Math.round(settings.ambientVolume * 100)}</span>
          </label>
        </div>
        <p className="mt-1.5 text-[11px] text-ink-muted">Plays only while a focus session is running.</p>
      </div>

      <div className="mt-4 grid gap-0.5 border-t border-[var(--border-light)] pt-1.5">
        <ToggleRow label="Auto-start breaks" hint="Begin the break when focus ends" checked={settings.autoStartBreaks} onChange={(checked) => actions.updateSettings({ autoStartBreaks: checked })} />
        <ToggleRow label="Auto-start focus" hint="Begin focusing when a break ends" checked={settings.autoStartWork} onChange={(checked) => actions.updateSettings({ autoStartWork: checked })} />
        <ToggleRow label="Sound alert" hint="Chime when a session finishes" checked={settings.sound} onChange={(checked) => actions.updateSettings({ sound: checked })} />
        <ToggleRow label="Desktop notifications" hint="Native notification when a session finishes" checked={settings.notifications} onChange={toggleNotifications} />
        <ToggleRow label="Global hotkeys" hint="Control the timer from any app" checked={settings.globalHotkeys} onChange={(checked) => actions.updateSettings({ globalHotkeys: checked })} />
      </div>

      {settings.globalHotkeys && (
        <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 rounded-lg bg-[var(--surface-alt)] px-3 py-2 text-[10px] font-semibold text-ink-muted">
          <span>Ctrl+Alt+P start/pause</span>
          <span>Ctrl+Alt+R reset</span>
          <span>Ctrl+Alt+S skip</span>
          <span>Ctrl+Alt+F focus mode</span>
        </div>
      )}
    </section>
  );
}

function ToggleRow({ label, hint, checked, onChange }) {
  return (
    <label className="flex cursor-pointer items-center justify-between gap-3 py-2">
      <span className="block">
        <strong className="block text-[13px] font-semibold text-ink-soft">{label}</strong>
        <small className="mt-0.5 block text-[11px] text-ink-muted">{hint}</small>
      </span>
      <input type="checkbox" className="toggle-input" checked={checked} onChange={(event) => onChange(event.target.checked)} />
      <span className="toggle-switch" aria-hidden="true" />
    </label>
  );
}
