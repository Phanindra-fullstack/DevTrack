import { useCallback, useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { CheckSquare, Plus, Search, AlertTriangle } from 'lucide-react';
import { taskService } from '../services/taskService';
import { projectService } from '../services/projectService';
import { useAuth } from '../hooks/useAuth';
import { useToast } from '../hooks/useToast';
import { useDebounce } from '../hooks/useDebounce';
import { Button } from '../components/common/Button';
import { Select } from '../components/common/Select';
import { Pagination } from '../components/common/Pagination';
import { EmptyState } from '../components/common/EmptyState';
import { LoadingSpinner } from '../components/common/LoadingSpinner';
import { PriorityBadge, StatusBadge } from '../components/data-display/Badges';
import { ProgressBar } from '../components/data-display/ProgressBar';
import { TaskFormModal } from '../components/tasks/TaskFormModal';
import { TASK_PRIORITIES, TASK_STATUSES } from '../utils/constants';
import { formatDate, getErrorMessage, isOverdue } from '../utils/formatters';

export function TasksPage() {
  const [searchParams] = useSearchParams();
  const [tasks, setTasks] = useState([]);
  const [projects, setProjects] = useState([]);
  const [pagination, setPagination] = useState(null);
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('');
  const [priority, setPriority] = useState('');
  const [projectFilter, setProjectFilter] = useState('');
  const [assigneeFilter, setAssigneeFilter] = useState('');
  const [dueAfter, setDueAfter] = useState('');
  const [dueBefore, setDueBefore] = useState('');
  const [overdueOnly, setOverdueOnly] = useState(searchParams.get('overdue') === 'true');
  const [sortBy, setSortBy] = useState('createdAt');
  const [order, setOrder] = useState('desc');
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [saving, setSaving] = useState(false);

  const debouncedSearch = useDebounce(search, 350);
  const { canManageProjects } = useAuth();
  const toast = useToast();

  useEffect(() => {
    projectService
      .list({ limit: 50 })
      .then((res) => setProjects(res.data.projects || []))
      .catch(() => {});
  }, []);

  const loadTasks = useCallback(async () => {
    setLoading(true);
    try {
      const res = await taskService.list({
        page,
        limit: 12,
        search: debouncedSearch || undefined,
        status: status || undefined,
        priority: priority || undefined,
        project: projectFilter || undefined,
        assignee: assigneeFilter || undefined,
        dueAfter: dueAfter || undefined,
        dueBefore: dueBefore || undefined,
        overdue: overdueOnly ? 'true' : undefined,
        sortBy,
        order,
      });
      setTasks(res.data.tasks || []);
      setPagination(res.pagination);
    } catch (err) {
      toast.error(getErrorMessage(err, 'Failed to load tasks'));
    } finally {
      setLoading(false);
    }
  }, [
    page,
    debouncedSearch,
    status,
    priority,
    projectFilter,
    assigneeFilter,
    dueAfter,
    dueBefore,
    overdueOnly,
    sortBy,
    order,
    toast,
  ]);

  useEffect(() => {
    loadTasks();
  }, [loadTasks]);

  const handleCreate = async (payload) => {
    setSaving(true);
    try {
      await taskService.create(payload);
      toast.success('Task created and assigned');
      setModalOpen(false);
      setPage(1);
      loadTasks();
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  // Collect unique project teammates for assignee filter dropdown
  const assigneeOptions = (() => {
    const map = new Map();
    for (const p of projects) {
      for (const m of p.members || []) {
        if (m?._id && !map.has(m._id)) {
          map.set(m._id, { value: m._id, label: m.name });
        }
      }
    }
    return [{ value: 'me', label: 'Assigned to me' }, ...Array.from(map.values())];
  })();

  const hasActiveFilters = Boolean(
    search || status || priority || projectFilter || assigneeFilter || dueAfter || dueBefore || overdueOnly
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Tasks</h1>
          <p className="mt-1 text-sm text-slate-500">
            Search, filter, prioritize, and track development tasks across projects.
          </p>
        </div>
        {canManageProjects && (
          <Button onClick={() => setModalOpen(true)}>
            <Plus className="h-4 w-4" />
            New Task
          </Button>
        )}
      </div>

      {/* Filters toolbar */}
      <div className="space-y-3 rounded-xl border border-slate-200 bg-white p-4">
        <div className="relative">
          <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
          <input
            type="text"
            placeholder="Search by task key, title, or description..."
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
            aria-label="Filter by status"
            placeholder="All statuses"
            options={TASK_STATUSES}
            value={status}
            onChange={(e) => {
              setStatus(e.target.value);
              setPage(1);
            }}
          />
          <Select
            aria-label="Filter by priority"
            placeholder="All priorities"
            options={TASK_PRIORITIES}
            value={priority}
            onChange={(e) => {
              setPriority(e.target.value);
              setPage(1);
            }}
          />
          <Select
            aria-label="Filter by assignee"
            placeholder="Anyone"
            options={assigneeOptions}
            value={assigneeFilter}
            onChange={(e) => {
              setAssigneeFilter(e.target.value);
              setPage(1);
            }}
          />
          <Select
            aria-label="Sort tasks"
            options={[
              { value: 'createdAt:desc', label: 'Newest first' },
              { value: 'createdAt:asc', label: 'Oldest first' },
              { value: 'dueDate:asc', label: 'Due soonest' },
              { value: 'dueDate:desc', label: 'Due latest' },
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

        <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
          <div className="flex flex-wrap items-center gap-4">
            <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-medium text-slate-700">
              <input
                type="checkbox"
                checked={overdueOnly}
                onChange={(e) => {
                  setOverdueOnly(e.target.checked);
                  setPage(1);
                }}
                className="rounded border-slate-300 text-rose-600 focus:ring-rose-500"
              />
              Overdue only
            </label>
            <div className="flex items-center gap-2 text-xs text-slate-600">
              <span>Due from</span>
              <input
                type="date"
                aria-label="Due date from"
                value={dueAfter}
                disabled={overdueOnly}
                onChange={(e) => {
                  setDueAfter(e.target.value);
                  setPage(1);
                }}
                className="rounded-md border border-slate-300 px-2 py-1 text-xs disabled:bg-slate-100"
              />
              <span>to</span>
              <input
                type="date"
                aria-label="Due date to"
                value={dueBefore}
                disabled={overdueOnly}
                onChange={(e) => {
                  setDueBefore(e.target.value);
                  setPage(1);
                }}
                className="rounded-md border border-slate-300 px-2 py-1 text-xs disabled:bg-slate-100"
              />
            </div>
          </div>
          {hasActiveFilters && (
            <button
              type="button"
              onClick={() => {
                setSearch('');
                setStatus('');
                setPriority('');
                setProjectFilter('');
                setAssigneeFilter('');
                setDueAfter('');
                setDueBefore('');
                setOverdueOnly(false);
                setPage(1);
              }}
              className="text-xs font-medium text-indigo-600 hover:text-indigo-700"
            >
              Clear filters
            </button>
          )}
        </div>
      </div>

      {loading ? (
        <LoadingSpinner label="Loading tasks..." />
      ) : tasks.length === 0 ? (
        <EmptyState
          icon={CheckSquare}
          title="No tasks found"
          description="No tasks match your current filters."
        />
      ) : (
        <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[780px] text-left text-sm">
              <thead className="border-b border-slate-200 bg-slate-50 text-xs uppercase text-slate-500">
                <tr>
                  <th className="px-4 py-3">Task</th>
                  <th className="px-4 py-3">Project</th>
                  <th className="px-4 py-3">Assignee</th>
                  <th className="px-4 py-3">Priority</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3 w-36">Progress</th>
                  <th className="px-4 py-3">Due Date</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {tasks.map((task) => {
                  const overdue = isOverdue(task.dueDate, task.status);
                  return (
                    <tr key={task._id} className="hover:bg-slate-50">
                      <td className="px-4 py-3">
                        <Link
                          to={`/tasks/${task._id}`}
                          className="font-medium text-slate-900 hover:text-indigo-600"
                        >
                          <span className="mr-2 font-mono text-xs text-slate-500">
                            {task.taskKey}
                          </span>
                          {task.title}
                        </Link>
                      </td>
                      <td className="px-4 py-3 text-slate-600">{task.project?.projectKey}</td>
                      <td className="px-4 py-3 text-slate-600">{task.assignee?.name}</td>
                      <td className="px-4 py-3">
                        <PriorityBadge value={task.priority} />
                      </td>
                      <td className="px-4 py-3">
                        <StatusBadge value={task.status} />
                      </td>
                      <td className="px-4 py-3">
                        <ProgressBar value={task.progress} />
                      </td>
                      <td className="px-4 py-3">
                        <span
                          className={`inline-flex items-center gap-1 whitespace-nowrap ${
                            overdue ? 'font-medium text-rose-600' : 'text-slate-600'
                          }`}
                        >
                          {overdue && <AlertTriangle className="h-3.5 w-3.5" />}
                          {formatDate(task.dueDate)}
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          <Pagination pagination={pagination} onPageChange={setPage} />
        </div>
      )}

      <TaskFormModal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        onSubmit={handleCreate}
        projects={projects}
        loading={saving}
      />
    </div>
  );
}
