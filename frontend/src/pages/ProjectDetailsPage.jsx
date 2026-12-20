import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Edit3, Trash2, Calendar, Users, CheckSquare, Bug, Activity, Plus } from 'lucide-react';
import { projectService } from '../services/projectService';
import { taskService } from '../services/taskService';
import { bugService } from '../services/bugService';
import { activityService } from '../services/activityService';
import { userService } from '../services/userService';
import { useAuth } from '../hooks/useAuth';
import { useToast } from '../hooks/useToast';
import { Button } from '../components/common/Button';
import { ConfirmDialog } from '../components/common/ConfirmDialog';
import { LoadingSpinner } from '../components/common/LoadingSpinner';
import { PriorityBadge, RoleBadge, StatusBadge } from '../components/data-display/Badges';
import { ProgressBar } from '../components/data-display/ProgressBar';
import { ProjectFormModal } from '../components/projects/ProjectFormModal';
import { TaskFormModal } from '../components/tasks/TaskFormModal';
import { BugFormModal } from '../components/bugs/BugFormModal';
import { formatDate, formatRelativeTime, getErrorMessage } from '../utils/formatters';

export function ProjectDetailsPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user, isAdmin, canManageProjects } = useAuth();
  const toast = useToast();

  const [tab, setTab] = useState('overview');
  const [project, setProject] = useState(null);
  const [metrics, setMetrics] = useState({});
  const [tasks, setTasks] = useState([]);
  const [bugs, setBugs] = useState([]);
  const [activities, setActivities] = useState([]);
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [editOpen, setEditOpen] = useState(false);
  const [taskModalOpen, setTaskModalOpen] = useState(false);
  const [bugModalOpen, setBugModalOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [saving, setSaving] = useState(false);

  const loadAll = useCallback(async () => {
    setLoading(true);
    try {
      const [projRes, taskRes, bugRes, actRes] = await Promise.all([
        projectService.getById(id),
        taskService.list({ project: id, limit: 50 }),
        bugService.list({ project: id, limit: 50 }),
        activityService.list({ project: id, limit: 25 }),
      ]);
      setProject(projRes.data.project);
      setMetrics(projRes.data.metrics || {});
      setTasks(taskRes.data.tasks || []);
      setBugs(bugRes.data.bugs || []);
      setActivities(actRes.data.activities || []);
    } catch (err) {
      toast.error(getErrorMessage(err, 'Failed to load project details'));
      navigate('/projects');
    } finally {
      setLoading(false);
    }
  }, [id, navigate, toast]);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  useEffect(() => {
    if (!canManageProjects) return;
    userService
      .list({ limit: 100, isActive: true })
      .then((res) => setUsers(res.data.users))
      .catch(() => {});
  }, [canManageProjects]);

  const canEdit =
    isAdmin ||
    (user && project?.projectManager?._id === user._id) ||
    (user && project?.createdBy?._id === user._id);

  const handleUpdate = async (payload) => {
    setSaving(true);
    try {
      await projectService.update(id, payload);
      toast.success('Project updated');
      setEditOpen(false);
      loadAll();
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const handleCreateTask = async (payload) => {
    setSaving(true);
    try {
      await taskService.create(payload);
      toast.success('Task created');
      setTaskModalOpen(false);
      loadAll();
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const handleReportBug = async (payload) => {
    setSaving(true);
    try {
      await bugService.create(payload);
      toast.success('Bug reported');
      setBugModalOpen(false);
      loadAll();
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    setSaving(true);
    try {
      await projectService.remove(id);
      toast.success('Project deleted');
      navigate('/projects');
    } catch (err) {
      toast.error(getErrorMessage(err));
      setDeleteOpen(false);
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <LoadingSpinner label="Loading project..." />;
  if (!project) return null;

  const tabs = [
    { key: 'overview', label: 'Overview & Team', icon: Users },
    { key: 'tasks', label: `Tasks (${tasks.length})`, icon: CheckSquare },
    { key: 'bugs', label: `Bugs (${bugs.length})`, icon: Bug },
    { key: 'activity', label: 'Activity', icon: Activity },
  ];

  return (
    <div className="space-y-6">
      <div>
        <Link
          to="/projects"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-indigo-600"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Projects
        </Link>

        <div className="mt-3 flex flex-wrap items-start justify-between gap-4">
          <div>
            <div className="flex flex-wrap items-center gap-2.5">
              <span className="rounded-md bg-indigo-50 px-2.5 py-0.5 font-mono text-xs font-semibold text-indigo-700">
                {project.projectKey}
              </span>
              <StatusBadge value={project.status} />
            </div>
            <h1 className="mt-2 text-2xl font-bold text-slate-900">{project.name}</h1>
            <p className="mt-1 max-w-3xl text-sm text-slate-600">
              {project.description || 'No description provided.'}
            </p>
          </div>

          <div className="flex gap-2">
            {canEdit && (
              <Button variant="secondary" onClick={() => setEditOpen(true)}>
                <Edit3 className="h-4 w-4" />
                Edit
              </Button>
            )}
            {isAdmin && (
              <Button variant="danger" onClick={() => setDeleteOpen(true)}>
                <Trash2 className="h-4 w-4" />
                Delete
              </Button>
            )}
          </div>
        </div>
      </div>

      {/* Summary bar */}
      <div className="grid grid-cols-1 gap-4 rounded-xl border border-slate-200 bg-white p-5 sm:grid-cols-4">
        <div>
          <p className="text-xs font-medium uppercase text-slate-500">Progress</p>
          <div className="mt-2">
            <ProgressBar value={project.progress} />
          </div>
        </div>
        <div>
          <p className="text-xs font-medium uppercase text-slate-500">Timeline</p>
          <p className="mt-2 flex items-center gap-1.5 text-sm font-medium text-slate-800">
            <Calendar className="h-4 w-4 text-slate-400" />
            {formatDate(project.startDate)} – {formatDate(project.endDate)}
          </p>
        </div>
        <div>
          <p className="text-xs font-medium uppercase text-slate-500">Tasks Completed</p>
          <p className="mt-2 text-lg font-bold text-slate-900">
            {metrics.completedTaskCount ?? 0} / {metrics.taskCount ?? 0}
          </p>
        </div>
        <div>
          <p className="text-xs font-medium uppercase text-slate-500">Open Bugs</p>
          <p className="mt-2 text-lg font-bold text-rose-600">{metrics.openBugCount ?? 0}</p>
        </div>
      </div>

      {/* Tabs */}
      <div className="border-b border-slate-200">
        <nav className="-mb-px flex gap-4 overflow-x-auto">
          {tabs.map(({ key, label, icon: Icon }) => (
            <button
              key={key}
              type="button"
              onClick={() => setTab(key)}
              className={`inline-flex items-center gap-2 whitespace-nowrap border-b-2 px-1 py-3 text-sm font-medium transition-colors ${
                tab === key
                  ? 'border-indigo-600 text-indigo-600'
                  : 'border-transparent text-slate-500 hover:border-slate-300 hover:text-slate-700'
              }`}
            >
              <Icon className="h-4 w-4" />
              {label}
            </button>
          ))}
        </nav>
      </div>

      {tab === 'overview' && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          <div className="rounded-xl border border-slate-200 bg-white p-5">
            <h2 className="text-sm font-semibold text-slate-900">Project Manager</h2>
            <div className="mt-3 flex items-center justify-between rounded-lg bg-slate-50 p-3">
              <div>
                <p className="text-sm font-semibold text-slate-900">
                  {project.projectManager?.name}
                </p>
                <p className="text-xs text-slate-500">{project.projectManager?.email}</p>
              </div>
              <RoleBadge value={project.projectManager?.role} />
            </div>
          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-5">
            <h2 className="text-sm font-semibold text-slate-900">
              Team Members ({project.members?.length || 0})
            </h2>
            <ul className="mt-3 divide-y divide-slate-100">
              {(project.members || []).map((member) => (
                <li key={member._id} className="flex items-center justify-between py-2.5 text-sm">
                  <div>
                    <p className="font-medium text-slate-900">{member.name}</p>
                    <p className="text-xs text-slate-500">{member.email}</p>
                  </div>
                  <RoleBadge value={member.role} />
                </li>
              ))}
            </ul>
          </div>
        </div>
      )}

      {tab === 'tasks' && (
        <div className="space-y-3">
          {canEdit && (
            <div className="flex justify-end">
              <Button size="sm" onClick={() => setTaskModalOpen(true)}>
                <Plus className="h-4 w-4" />
                New Task
              </Button>
            </div>
          )}
          <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white">
            {tasks.length === 0 ? (
              <p className="p-8 text-center text-sm text-slate-500">No tasks in this project yet.</p>
            ) : (
              <table className="w-full min-w-[640px] text-left text-sm">
                <thead className="border-b border-slate-200 bg-slate-50 text-xs uppercase text-slate-500">
                  <tr>
                    <th className="px-4 py-3">Task</th>
                    <th className="px-4 py-3">Assignee</th>
                    <th className="px-4 py-3">Priority</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3">Due Date</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {tasks.map((task) => (
                    <tr key={task._id} className="hover:bg-slate-50">
                      <td className="px-4 py-3">
                        <Link
                          to={`/tasks/${task._id}`}
                          className="font-medium text-slate-900 hover:text-indigo-600"
                        >
                          <span className="mr-2 font-mono text-xs text-slate-500">{task.taskKey}</span>
                          {task.title}
                        </Link>
                      </td>
                      <td className="px-4 py-3 text-slate-600">{task.assignee?.name}</td>
                      <td className="px-4 py-3">
                        <PriorityBadge value={task.priority} />
                      </td>
                      <td className="px-4 py-3">
                        <StatusBadge value={task.status} />
                      </td>
                      <td className="px-4 py-3 text-slate-600">{formatDate(task.dueDate)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </div>
      )}

      {tab === 'bugs' && (
        <div className="space-y-3">
          <div className="flex justify-end">
            <Button size="sm" onClick={() => setBugModalOpen(true)}>
              <Plus className="h-4 w-4" />
              Report Bug
            </Button>
          </div>
          <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white">
            {bugs.length === 0 ? (
              <p className="p-8 text-center text-sm text-slate-500">No bugs reported for this project.</p>
            ) : (
              <table className="w-full min-w-[640px] text-left text-sm">
                <thead className="border-b border-slate-200 bg-slate-50 text-xs uppercase text-slate-500">
                  <tr>
                    <th className="px-4 py-3">Bug</th>
                    <th className="px-4 py-3">Severity</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3">Assigned To</th>
                    <th className="px-4 py-3">Reported</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {bugs.map((bug) => (
                    <tr key={bug._id} className="hover:bg-slate-50">
                      <td className="px-4 py-3 font-medium text-slate-900">
                        <span className="mr-2 font-mono text-xs text-slate-500">{bug.bugKey}</span>
                        {bug.title}
                      </td>
                      <td className="px-4 py-3">
                        <PriorityBadge value={bug.severity} />
                      </td>
                      <td className="px-4 py-3">
                        <StatusBadge value={bug.status} />
                      </td>
                      <td className="px-4 py-3 text-slate-600">{bug.assignedTo?.name || 'Unassigned'}</td>
                      <td className="px-4 py-3 text-slate-600">{formatDate(bug.reportedDate)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </div>
      )}

      {tab === 'activity' && (
        <div className="rounded-xl border border-slate-200 bg-white p-5">
          {activities.length === 0 ? (
            <p className="py-6 text-center text-sm text-slate-500">No activity recorded yet.</p>
          ) : (
            <ul className="divide-y divide-slate-100">
              {activities.map((item) => (
                <li key={item._id} className="flex items-start justify-between gap-4 py-3 text-sm">
                  <span className="text-slate-800">{item.summary}</span>
                  <span className="shrink-0 text-xs text-slate-400">
                    {formatRelativeTime(item.createdAt)}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}

      <ProjectFormModal
        isOpen={editOpen}
        onClose={() => setEditOpen(false)}
        onSubmit={handleUpdate}
        initialData={project}
        users={users}
        isAdmin={isAdmin}
        loading={saving}
      />

      <TaskFormModal
        isOpen={taskModalOpen}
        onClose={() => setTaskModalOpen(false)}
        onSubmit={handleCreateTask}
        projects={[project]}
        defaultProjectId={project._id}
        loading={saving}
      />

      <BugFormModal
        isOpen={bugModalOpen}
        onClose={() => setBugModalOpen(false)}
        onSubmit={handleReportBug}
        projects={[project]}
        defaultProjectId={project._id}
        canAssign={canEdit}
        loading={saving}
      />

      <ConfirmDialog
        isOpen={deleteOpen}
        onClose={() => setDeleteOpen(false)}
        onConfirm={handleDelete}
        title="Delete Project"
        message={`Delete "${project.name}"? Projects with existing tasks or bugs cannot be deleted and should be archived instead.`}
        confirmLabel="Delete Project"
        loading={saving}
      />
    </div>
  );
}
