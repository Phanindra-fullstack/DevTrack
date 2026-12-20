const BAR_COLORS = {
  'To Do': 'bg-slate-400',
  'In Progress': 'bg-blue-500',
  'In Review': 'bg-indigo-500',
  Completed: 'bg-emerald-500',
};

export function StatusDistributionChart({ distribution = [], totalTasks = 0 }) {
  return (
    <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
      <div className="flex items-center justify-between">
        <h2 className="text-sm font-semibold text-slate-900">Task Status Distribution</h2>
        <span className="text-xs text-slate-500">{totalTasks} total</span>
      </div>

      {/* Stacked bar */}
      <div className="mt-4 flex h-3 w-full overflow-hidden rounded-full bg-slate-100">
        {totalTasks > 0 &&
          distribution.map(({ status, count }) => {
            const pct = (count / totalTasks) * 100;
            if (pct === 0) return null;
            return (
              <div
                key={status}
                className={`${BAR_COLORS[status] || 'bg-slate-400'} transition-all duration-300`}
                style={{ width: `${pct}%` }}
                title={`${status}: ${count}`}
              />
            );
          })}
      </div>

      {/* Detailed breakdown rows */}
      <div className="mt-5 space-y-3">
        {distribution.map(({ status, count }) => {
          const pct = totalTasks > 0 ? Math.round((count / totalTasks) * 100) : 0;
          return (
            <div key={status} className="flex items-center justify-between text-sm">
              <div className="flex items-center gap-2">
                <span className={`h-2.5 w-2.5 rounded-full ${BAR_COLORS[status] || 'bg-slate-400'}`} />
                <span className="text-slate-700">{status}</span>
              </div>
              <div className="flex items-center gap-3">
                <span className="font-semibold text-slate-900">{count}</span>
                <span className="w-10 text-right text-xs text-slate-500">{pct}%</span>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
