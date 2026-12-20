export function ProgressBar({ value = 0, showLabel = true }) {
  const safeValue = Math.max(0, Math.min(100, Math.round(value)));
  const barColor =
    safeValue === 100
      ? 'bg-emerald-500'
      : safeValue >= 50
        ? 'bg-indigo-600'
        : 'bg-sky-500';

  return (
    <div className="flex items-center gap-2.5">
      <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100">
        <div
          className={`h-full rounded-full transition-all duration-300 ${barColor}`}
          style={{ width: `${safeValue}%` }}
        />
      </div>
      {showLabel && (
        <span className="w-9 text-right text-xs font-medium text-slate-600">{safeValue}%</span>
      )}
    </div>
  );
}
