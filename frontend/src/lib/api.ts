import { auth } from "./firebase";

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL ?? "http://localhost:8080";

export class ApiError extends Error {
  status: number;

  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const token = auth.currentUser ? await auth.currentUser.getIdToken() : null;
  if (!token) throw new ApiError(401, "Not signed in");

  const res = await fetch(`${API_BASE_URL}${path}`, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
      ...options.headers,
    },
  });

  if (!res.ok) {
    let message = res.statusText;
    try {
      const body = await res.json();
      message = body.error ?? message;
    } catch {
      // ignore non-JSON error bodies
    }
    throw new ApiError(res.status, message);
  }

  if (res.status === 204) return undefined as T;
  return res.json() as Promise<T>;
}

export interface LessonDto {
  id: string;
  lessonDate: string;
  theme: string;
  primaryReference: string;
  summary: string;
  bullets: string[];
  reflectionQuestions: string[];
  prayer: string | null;
  actionStep: string | null;
  supportingReferences: string[];
}

export interface ReminderDto {
  id: string;
  scheduledAt: string;
  channel: string;
  title: string;
  message: string;
  supportingReference: string | null;
  status: string;
}

export interface PreferencesDto {
  timezone: string;
  translation: string;
  topics: string[];
  reminderStartTime: string;
  reminderEndTime: string;
  remindersPerDay: number;
  deliveryChannels: string[];
}

export const api = {
  todayLesson: () => request<LessonDto>("/api/lessons/today"),
  regenerateLesson: () => request<LessonDto>("/api/lessons/today/regenerate", { method: "POST" }),
  lessonHistory: (from: string, to: string) =>
    request<LessonDto[]>(`/api/lessons?from=${from}&to=${to}`),
  todayReminders: () => request<ReminderDto[]>("/api/reminders/today"),
  getPreferences: () => request<PreferencesDto>("/api/preferences"),
  updatePreferences: (dto: PreferencesDto) =>
    request<PreferencesDto>("/api/preferences", { method: "PUT", body: JSON.stringify(dto) }),
};
