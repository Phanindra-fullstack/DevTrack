import { useCallback, useEffect, useState } from 'react';
import { Bug, Plus, Search } from 'lucide-react';
import { bugService } from '../services/bugService';
import { projectService } from '../services/projectService';
import { useAuth } from '../hooks/useAuth';
import { useToast } from '../hooks/useToast';
import { useDebounce } from '../hooks/useDebounce';
import { Button } from '../components/common/Button';
import { Select } from '../components/common/Select';
import { Pagination } from '../components/common/Pagination';
import { EmptyState } from '../components/common/EmptyState';
import { LoadingSpinner } from '../components/common/LoadingSpinner';
import { ConfirmDialog } from '../components/common/ConfirmDialog';
import { PriorityBadge, StatusBadge } from '../components/data-display/Badges';
import { BugFormModal } from '../components/bugs/BugFormModal';
import { BugDetailModal } from '../components/bugs/BugDetailModal';
import { BUG_SEVERITIES, BUG_STATUSES } from '../utils/constants';
import { formatDate, getErrorMessage } from '../utils/formatters';

export function BugsPage() {
  const [bugs, setBugs] = useState([]);
  const [projects, setProjects] = useState([]);
  const [pagination, setPagination] = useState(null);
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('');
  const [severity, setSeverity] = useState('');
  const [projectFilter, setProjectFilter] = useState('');
  const [assignedToFilter, setAssignedToFilter] = useState('');
  const [sortBy, setSortBy] = useState('reportedDate');
  const [order, setOrder] = useState('desc');
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [reportOpen, setReportOpen] = useState(false);
  const [selectedBug, setSelectedBug] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [saving, setSaving] = useState(false);

  const debouncedSearch = useDebounce(search, 350);
  const { user, isAdmin, canManageProjects } = useAuth();
  const toast = useToast();

  useEffect(() => {
    projectService
      .list({ limit: 50 })
      .then((res) => setProjects(res.data.projects || []))
      .catch(() => {});
  }, []);

  const loadBugs = useCallback(async () => {
    setLoading(true);
    try {
      const res = await bugService.list({
        page,
        limit: 12,
        search: debouncedSearch || undefined,
        status: status || undefined,
        severity: severity || undefined,
        project: projectFilter || undefined,
        assignedTo: assignedToFilter || undefined,
        sortBy,
        order,
      });
      setBugs(res.data.bugs || []);
      setPagination(res.pagination);
    } catch (err) {
      toast.error(getErrorMessage(err, 'Failed to load bugs'));
    } finally {
      setLoading(false);
    }
  }, [page, debouncedSearch, status, severity, projectFilter, assignedToFilter, sortBy, order, toast]);

  useEffect(() => {
    loadBugs();
  }, [loadBugs]);

  const handleReport = async (payload) => {
    setSaving(true);
    try {
      await bugService.create(payload);
      toast.success('Bug reported successfully');
      setReportOpen(false);
      setPage(1);
      loadBugs();
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const handleUpdate = async (bugId, payload) => {
    setSaving(true);
    try {
      await bugService.update(bugId, payload);
      toast.success('Bug updated');
      setSelectedBug(null);
      loadBugs();
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setSaving(true);
    try {
      await bugService.remove(deleteTarget._id);
      toast.success('Bug deleted');
      setDeleteTarget(null);
      setSelectedBug(null);
      loadBugs();
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const canManageSelected =
    isAdmin ||
    selectedBug?.project?.projectManager === user?._id ||
    selectedBug?.project?.projectManager?._id === user?._id;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Bug Tracker</h1>
          <p className="mt-1 text-sm text-slate-500">
            Report issues, assign owners, and track resolutions through closure.
          </p>
        </div>
        <Button onClick={() => setReportOpen(true)}>
          <Plus className="h-4 w-4" />
          Report Bug
        </Button>
      </div>

      <div className="space-y-3 rounded-xl border border-slate-200 bg-white p-4">
        <div className="relative">
          <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
          <input
            type="text"
            placeholder="Search bugs by key, title, or description..."
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            className="w-full rounded-lg border border-slate-300 py-2 pl-9 pr-3 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
          />
        </div>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5">
          <Select
            aria-label="Filter by project"
            placeholder="All projects"
            options={projects.map((p) => ({ value: p._id, label: `${p.projectKey} — ${p.name}` }))}
            value={projectFilter}
            onChange={(e) => {
              setProjectFilter(e.target.value);
              setPage(1);
            }}
          />
          <Select
            aria-label="Filter by severity"
            placeholder="All severities"
            options={BUG_SEVERITIES}
            value={severity}
            onChange={(e) => {
              setSeverity(e.target.value);
              setPage(1);
            }}
          />
          <Select
            aria-label="Filter by status"
            placeholder="All statuses"
            options={BUG_STATUSES}
            value={status}
            onChange={(e) => {
              setStatus(e.target.value);
              setPage(1);
            }}
          />
          <Select
            aria-label="Filter by assignee"
            placeholder="Anyone"
            options={[{ value: 'me', label: 'Assigned to me' }]}
            value={assignedToFilter}
            onChange={(e) => {
              setAssignedToFilter(e.target.value);
              setPage(1);
            }}
          />
          <Select
            aria-label="Sort bugs"
            options={[
              { value: 'reportedDate:desc', label: 'Newest reported' },
              { value: 'reportedDate:asc', label: 'Oldest reported' },
              { value: 'severity:desc', label: 'By severity' },
            ]}
            value={`${sortBy}:${order}`}
            onChange={(e) => {
              const [field, dir] = e.target.value.split(':');
              setSortBy(field);
              setOrder(dir);
              setPage(1);
            }}
          />
        </div>
      </div>

      {loading ? (
        <LoadingSpinner label="Loading bugs..." />
      ) : bugs.length === 0 ? (
        <EmptyState
          icon={Bug}
          title="No bugs found"
          description="No reported issues match your current filters."
        />
      ) : (
        <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[740px] text-left text-sm">
              <thead className="border-b border-slate-200 bg-slate-50 text-xs uppercase text-slate-500">
                <tr>
                  <th className="px-4 py-3">Bug</th>
                  <th className="px-4 py-3">Project</th>
                  <th className="px-4 py-3">Severity</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3">Assigned To</th>
                  <th className="px-4 py-3">Reported</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {bugs.map((bug) => (
                  <tr
                    key={bug._id}
                    onClick={() => setSelectedBug(bug)}
                    className="cursor-pointer hover:bg-slate-50"
                  >
                    <td className="px-4 py-3 font-medium text-slate-900">
                      <span className="mr-2 font-mono text-xs text-slate-500">{bug.bugKey}</span>
                      {bug.title}
                    </td>
                    <td className="px-4 py-3 text-slate-600">{bug.project?.projectKey}</td>
                    <td className="px-4 py-3">
                      <PriorityBadge value={bug.severity} />
                    </td>
                    <td className="px-4 py-3">
                      <StatusBadge value={bug.status} />
                    </td>
                    <td className="px-4 py-3 text-slate-600">
                      {bug.assignedTo?.name || 'Unassigned'}
                    </td>
                    <td className="px-4 py-3 text-slate-600">{formatDate(bug.reportedDate)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <Pagination pagination={pagination} onPageChange={setPage} />
        </div>
      )}

      <BugFormModal
        isOpen={reportOpen}
        onClose={() => setReportOpen(false)}
        onSubmit={handleReport}
        projects={projects}
        canAssign={canManageProjects}
        loading={saving}
      />

      <BugDetailModal
        bug={selectedBug}
        onClose={() => setSelectedBug(null)}
        onUpdate={handleUpdate}
        onDelete={(bug) => setDeleteTarget(bug)}
        canManage={canManageSelected}
        currentUserId={user?._id}
        loading={saving}
      />

      <ConfirmDialog
        isOpen={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        title="Delete Bug"
        message={`Delete "${deleteTarget?.bugKey}: ${deleteTarget?.title}"?`}
        confirmLabel="Delete Bug"
        loading={saving}
      />
    </div>
  );
}
