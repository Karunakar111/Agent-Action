"use client";

/**
 * The page shell for views without the queue rail.
 *
 * The top bar carries where-you-are and the links now, so this is only a
 * measure and a title — the console's chrome is one line, not two.
 */
export function ConsoleMain({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  return (
    <main className="min-h-0 flex-1 overflow-y-auto">
      <div className="mx-auto w-full max-w-[72rem] px-5 py-4">
        <h1 className="mb-3 text-xs uppercase tracking-[0.18em] text-dim">{title}</h1>
        {children}
      </div>
    </main>
  );
}
