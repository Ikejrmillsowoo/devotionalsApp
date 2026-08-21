import { type ReactNode } from "react";

export default function AuthShell({
  title,
  subtitle,
  children,
}: {
  title: string;
  subtitle: string;
  children: ReactNode;
}) {
  return (
    <div className="grid min-h-screen lg:grid-cols-2">
      <div className="relative hidden overflow-hidden bg-gradient-to-br from-brand-600 via-brand-500 to-brand-800 lg:flex lg:flex-col lg:justify-between lg:p-12">
        <div
          className="pointer-events-none absolute inset-0 opacity-20"
          style={{
            backgroundImage:
              "radial-gradient(circle at 20% 20%, white 0, transparent 35%), radial-gradient(circle at 80% 70%, white 0, transparent 40%)",
          }}
        />
        <div className="relative font-display text-2xl text-white">Daily Focus</div>
        <div className="relative">
          <p className="font-display text-3xl leading-snug text-white">
            "Trust in the Lord with all your heart, and lean not on your own understanding."
          </p>
          <p className="mt-4 text-sm text-brand-100">Proverbs 3:5</p>
        </div>
        <div className="relative text-sm text-brand-100">
          A short lesson, a moment of reflection, and gentle reminders — every day.
        </div>
      </div>

      <div className="flex items-center justify-center px-6 py-12">
        <div className="w-full max-w-sm">
          <div className="mb-8 lg:hidden">
            <div className="font-display text-2xl text-brand-800">Daily Focus</div>
          </div>
          <h1 className="font-display text-2xl text-stone-900">{title}</h1>
          <p className="mt-1 text-sm text-stone-500">{subtitle}</p>
          <div className="mt-8">{children}</div>
        </div>
      </div>
    </div>
  );
}
