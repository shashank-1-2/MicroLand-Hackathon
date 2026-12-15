/** Friendly empty state: icon, title, short text, optional action. */
export function EmptyState({ icon: IconC, title, text, action }) {
  return (
    <div className="flex flex-col items-center gap-3 px-4 pt-8 pb-6 text-center">
      {IconC && (
        <div className="flex size-18 items-center justify-center rounded-full bg-primary-soft text-on-primary-soft">
          <IconC className="size-9" aria-hidden="true" size={36} />
        </div>
      )}
      <h2 className="text-title font-bold">{title}</h2>
      {text && <p className="max-w-sm text-body-lg text-ink-muted">{text}</p>}
      {action && <div className="mt-2 w-full max-w-sm">{action}</div>}
    </div>
  );
}
