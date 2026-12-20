import { useEffect, useState } from 'react';
import { Modal } from '../common/Modal';
import { Select } from '../common/Select';
import { TextArea } from '../common/TextArea';
import { Button } from '../common/Button';
import { PriorityBadge, StatusBadge } from '../data-display/Badges';
import { BUG_STATUSES } from '../../utils/constants';
import { formatDate } from '../../utils/formatters';

export function BugDetailModal({
  bug,
  onClose,
  onUpdate,
  onDelete,
  canManage = false,
  currentUserId,
  loading = false,
}) {
  const [status, setStatus] = useState('Open');
  const [assignedTo, setAssignedTo] = useState('');
  const [resolutionNotes, setResolutionNotes] = useState('');

  useEffect(() => {
    if (!bug) return;
    setStatus(bug.status);
    setAssignedTo(bug.assignedTo?._id || '');
    setResolutionNotes(bug.resolutionNotes || '');
  }, [bug]);

  if (!bug) return null;

  const isAssignee = bug.assignedTo?._id === currentUserId;
  const canUpdate = canManage || isAssignee;
  const statusOptions = canManage ? BUG_STATUSES : BUG_STATUSES.filter((s) => s !== 'Closed');
  const memberOptions = (bug.project?.members || []).map((m) => ({
    value: m._id,
    label: `${m.name} (${m.role})`,
  }));

  const handleSubmit = (e) => {
    e.preventDefault();
    const payload = { status, resolutionNotes };
    if (canManage) {
      payload.assignedTo = assignedTo || null;
    }
    onUpdate(bug._id, payload);
  };

  return (
    <Modal
      isOpen={Boolean(bug)}
      onClose={onClose}
      title={`${bug.bugKey} — ${bug.title}`}
      maxWidth="max-w-xl"
    >
      <div className="space-y-4">
        <div className="flex flex-wrap items-center gap-2">
          <PriorityBadge value={bug.severity} />
          <StatusBadge value={bug.status} />
          <span className="text-xs text-slate-500">
            Reported by {bug.reportedBy?.name} on {formatDate(bug.reportedDate)}
          </span>
        </div>

        <div className="rounded-lg bg-slate-50 p-3 text-sm text-slate-700 whitespace-pre-wrap">
          {bug.description}
        </div>

        {canUpdate ? (
          <form onSubmit={handleSubmit} className="space-y-4 border-t border-slate-100 pt-4">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <Select
                label="Status"
                options={statusOptions}
                value={status}
                onChange={(e) => setStatus(e.target.value)}
              />
              {canManage && (
                <Select
                  label="Assigned To"
                  placeholder="Unassigned"
                  options={memberOptions}
                  value={assignedTo}
                  onChange={(e) => setAssignedTo(e.target.value)}
                />
              )}
            </div>

            <TextArea
              label="Resolution Notes"
              rows={3}
              placeholder="Document root cause and fix details..."
              value={resolutionNotes}
              onChange={(e) => setResolutionNotes(e.target.value)}
            />

            <div className="flex flex-wrap items-center justify-between gap-2 pt-2">
              <div>
                {canManage && (
                  <Button variant="danger" size="sm" onClick={() => onDelete(bug)} disabled={loading}>
                    Delete bug
                  </Button>
                )}
              </div>
              <div className="flex gap-2">
                <Button variant="secondary" onClick={onClose} disabled={loading}>
                  Close
                </Button>
                <Button type="submit" loading={loading}>
                  Save update
                </Button>
              </div>
            </div>
          </form>
        ) : (
          <div className="space-y-2 border-t border-slate-100 pt-3 text-sm">
            <p className="text-slate-600">
              <strong>Assigned to:</strong> {bug.assignedTo?.name || 'Unassigned'}
            </p>
            {bug.resolutionNotes && (
              <p className="text-slate-600">
                <strong>Resolution:</strong> {bug.resolutionNotes}
              </p>
            )}
          </div>
        )}
      </div>
    </Modal>
  );
}
