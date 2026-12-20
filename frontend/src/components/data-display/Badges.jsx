import { PRIORITY_COLORS, ROLE_COLORS, STATUS_COLORS } from '../../utils/constants';

export function StatusBadge({ value }) {
  const color = STATUS_COLORS[value] || 'bg-slate-100 text-slate-700 border-slate-200';
  return (
    <span className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-medium whitespace-nowrap ${color}`}>
      {value}
    </span>
  );
}

export function PriorityBadge({ value }) {
  const color = PRIORITY_COLORS[value] || 'bg-slate-100 text-slate-700 border-slate-200';
  return (
    <span className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-medium whitespace-nowrap ${color}`}>
      {value}
    </span>
  );
}

export function RoleBadge({ value }) {
  const color = ROLE_COLORS[value] || 'bg-slate-100 text-slate-700 border-slate-200';
  return (
    <span className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-medium whitespace-nowrap ${color}`}>
      {value}
    </span>
  );
}
