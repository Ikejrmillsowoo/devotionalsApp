import { useEffect, useState } from "react";
import { api, ApiError, type PreferencesDto } from "../lib/api";

const TRANSLATIONS = ["ESV", "NIV", "KJV", "NLT", "NASB"];
const CHANNELS = ["EMAIL", "PUSH", "SMS"];

export default function PreferencesPage() {
  const [prefs, setPrefs] = useState<PreferencesDto | null>(null);
  const [topicsInput, setTopicsInput] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    api
      .getPreferences()
      .then((p) => {
        setPrefs(p);
        setTopicsInput(p.topics.join(", "));
      })
      .catch((err) => setError(err instanceof ApiError ? err.message : "Failed to load preferences."))
      .finally(() => setLoading(false));
  }, []);

  function update<K extends keyof PreferencesDto>(key: K, value: PreferencesDto[K]) {
    setPrefs((p) => (p ? { ...p, [key]: value } : p));
    setSaved(false);
  }

  function toggleChannel(channel: string) {
    if (!prefs) return;
    const has = prefs.deliveryChannels.includes(channel);
    update(
      "deliveryChannels",
      has ? prefs.deliveryChannels.filter((c) => c !== channel) : [...prefs.deliveryChannels, channel],
    );
  }

  async function handleSave() {
    if (!prefs) return;
    setSaving(true);
    setError(null);
    setSaved(false);
    try {
      const topics = topicsInput
        .split(",")
        .map((t) => t.trim())
        .filter(Boolean);
      const updated = await api.updatePreferences({ ...prefs, topics });
      setPrefs(updated);
      setSaved(true);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Failed to save preferences.");
    } finally {
      setSaving(false);
    }
  }

  if (loading) return <div className="h-64 animate-pulse rounded-2xl bg-brand-100" />;
  if (!prefs) return <div className="text-sm text-red-600">{error ?? "Preferences unavailable."}</div>;

  return (
    <div className="space-y-8">
      <div>
        <h1 className="font-display text-2xl text-stone-900">Preferences</h1>
        <p className="mt-1 text-sm text-stone-500">
          Tune your timezone, translation, topics, and when reminders land.
        </p>
      </div>

      <div className="space-y-6 rounded-2xl bg-white p-6 shadow-sm ring-1 ring-stone-100">
        <Field label="Timezone">
          <input
            type="text"
            value={prefs.timezone}
            onChange={(e) => update("timezone", e.target.value)}
            className="input"
            placeholder="America/New_York"
          />
        </Field>

        <Field label="Bible translation">
          <select
            value={prefs.translation}
            onChange={(e) => update("translation", e.target.value)}
            className="input"
          >
            {TRANSLATIONS.map((t) => (
              <option key={t} value={t}>
                {t}
              </option>
            ))}
          </select>
        </Field>

        <Field label="Topics" hint="Comma-separated, e.g. anxiety, gratitude, purpose">
          <input
            type="text"
            value={topicsInput}
            onChange={(e) => setTopicsInput(e.target.value)}
            className="input"
            placeholder="anxiety, gratitude, purpose"
          />
        </Field>

        <div className="grid grid-cols-2 gap-4">
          <Field label="Reminder window start">
            <input
              type="time"
              value={prefs.reminderStartTime}
              onChange={(e) => update("reminderStartTime", e.target.value)}
              className="input"
            />
          </Field>
          <Field label="Reminder window end">
            <input
              type="time"
              value={prefs.reminderEndTime}
              onChange={(e) => update("reminderEndTime", e.target.value)}
              className="input"
            />
          </Field>
        </div>

        <Field label={`Reminders per day: ${prefs.remindersPerDay}`}>
          <input
            type="range"
            min={1}
            max={10}
            value={prefs.remindersPerDay}
            onChange={(e) => update("remindersPerDay", Number(e.target.value))}
            className="w-full accent-brand-600"
          />
        </Field>

        <Field label="Delivery channels">
          <div className="flex gap-2">
            {CHANNELS.map((c) => {
              const active = prefs.deliveryChannels.includes(c);
              return (
                <button
                  key={c}
                  type="button"
                  onClick={() => toggleChannel(c)}
                  className={`rounded-full px-4 py-1.5 text-sm font-medium transition-colors ${
                    active ? "bg-brand-600 text-white" : "bg-stone-100 text-stone-600 hover:bg-stone-200"
                  }`}
                >
                  {c}
                </button>
              );
            })}
          </div>
        </Field>

        {error && <p className="text-sm text-red-600">{error}</p>}

        <div className="flex items-center gap-4 pt-2">
          <button
            onClick={handleSave}
            disabled={saving}
            className="rounded-lg bg-brand-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-brand-700 disabled:opacity-60"
          >
            {saving ? "Saving…" : "Save changes"}
          </button>
          {saved && <span className="text-sm text-green-700">Saved</span>}
        </div>
      </div>
    </div>
  );
}

function Field({ label, hint, children }: { label: string; hint?: string; children: React.ReactNode }) {
  return (
    <label className="block">
      <span className="text-sm font-medium text-stone-700">{label}</span>
      {hint && <span className="ml-2 text-xs text-stone-400">{hint}</span>}
      <div className="mt-1">{children}</div>
    </label>
  );
}
