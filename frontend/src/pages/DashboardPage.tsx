import { useEffect, useState } from "react";
import { api, ApiError, type LessonDto, type ReminderDto } from "../lib/api";

export default function DashboardPage() {
  const [lesson, setLesson] = useState<LessonDto | null>(null);
  const [reminders, setReminders] = useState<ReminderDto[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [regenerating, setRegenerating] = useState(false);

  async function load() {
    setLoading(true);
    setError(null);
    try {
      const [l, r] = await Promise.all([api.todayLesson(), api.todayReminders()]);
      setLesson(l);
      setReminders(r);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Failed to load today's lesson.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load();
  }, []);

  async function handleRegenerate() {
    setRegenerating(true);
    try {
      const l = await api.regenerateLesson();
      setLesson(l);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Failed to regenerate lesson.");
    } finally {
      setRegenerating(false);
    }
  }

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="h-40 animate-pulse rounded-2xl bg-brand-100" />
        <div className="h-24 animate-pulse rounded-2xl bg-brand-100" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="rounded-2xl border border-red-200 bg-red-50 p-6 text-sm text-red-700">
        {error}
      </div>
    );
  }

  if (!lesson) return null;

  return (
    <div className="space-y-8">
      <section className="overflow-hidden rounded-2xl bg-white shadow-sm ring-1 ring-brand-200/70">
        <div className="bg-gradient-to-r from-brand-600 to-brand-500 px-8 py-6">
          <p className="text-xs font-medium uppercase tracking-wide text-brand-100">
            {new Date(lesson.lessonDate).toLocaleDateString(undefined, {
              weekday: "long",
              month: "long",
              day: "numeric",
            })}
          </p>
          <h1 className="mt-1 font-display text-2xl text-white">{lesson.theme}</h1>
          <p className="mt-1 text-sm font-medium text-brand-100">{lesson.primaryReference}</p>
        </div>

        <div className="space-y-6 px-8 py-6">
          <p className="text-stone-700">{lesson.summary}</p>

          {lesson.bullets.length > 0 && (
            <ul className="space-y-2">
              {lesson.bullets.map((b, i) => (
                <li key={i} className="flex gap-2 text-sm text-stone-700">
                  <span className="mt-1 h-1.5 w-1.5 flex-none rounded-full bg-brand-400" />
                  {b}
                </li>
              ))}
            </ul>
          )}

          {lesson.reflectionQuestions.length > 0 && (
            <div>
              <h2 className="text-sm font-semibold text-stone-900">Reflect</h2>
              <ul className="mt-2 space-y-2">
                {lesson.reflectionQuestions.map((q, i) => (
                  <li key={i} className="text-sm italic text-stone-600">
                    {q}
                  </li>
                ))}
              </ul>
            </div>
          )}

          {lesson.prayer && (
            <div className="rounded-xl bg-brand-50 p-4">
              <h2 className="text-sm font-semibold text-brand-800">Prayer</h2>
              <p className="mt-1 text-sm text-stone-700">{lesson.prayer}</p>
            </div>
          )}

          {lesson.actionStep && (
            <div>
              <h2 className="text-sm font-semibold text-stone-900">Today's action</h2>
              <p className="mt-1 text-sm text-stone-700">{lesson.actionStep}</p>
            </div>
          )}

          {lesson.supportingReferences.length > 0 && (
            <div className="flex flex-wrap gap-2 pt-2">
              {lesson.supportingReferences.map((ref) => (
                <span
                  key={ref}
                  className="rounded-full bg-stone-100 px-3 py-1 text-xs font-medium text-stone-600"
                >
                  {ref}
                </span>
              ))}
            </div>
          )}

          <button
            onClick={handleRegenerate}
            disabled={regenerating}
            className="text-sm font-medium text-brand-700 hover:text-brand-800 disabled:opacity-60"
          >
            {regenerating ? "Regenerating…" : "Regenerate today's lesson"}
          </button>
        </div>
      </section>

      <section>
        <h2 className="font-display text-lg text-stone-900">Today's reminders</h2>
        {reminders.length === 0 ? (
          <p className="mt-2 text-sm text-stone-500">No reminders scheduled for today yet.</p>
        ) : (
          <ul className="mt-3 space-y-2">
            {reminders.map((r) => (
              <li
                key={r.id}
                className="flex items-center justify-between rounded-xl bg-white px-4 py-3 shadow-sm ring-1 ring-stone-100"
              >
                <div>
                  <p className="text-sm font-medium text-stone-900">{r.title}</p>
                  <p className="text-xs text-stone-500">
                    {new Date(r.scheduledAt).toLocaleTimeString(undefined, {
                      hour: "numeric",
                      minute: "2-digit",
                    })}{" "}
                    · {r.channel}
                  </p>
                </div>
                <StatusBadge status={r.status} />
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}

function StatusBadge({ status }: { status: string }) {
  const styles: Record<string, string> = {
    PENDING: "bg-amber-100 text-amber-700",
    SENT: "bg-green-100 text-green-700",
    FAILED: "bg-red-100 text-red-700",
  };
  return (
    <span className={`rounded-full px-2.5 py-1 text-xs font-medium ${styles[status] ?? "bg-stone-100 text-stone-600"}`}>
      {status}
    </span>
  );
}
