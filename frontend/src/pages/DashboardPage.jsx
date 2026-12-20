import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  FolderKanban,
  Activity,
  CheckSquare,
  Clock,
  CheckCircle2,
  AlertTriangle,
  Bug,
  ArrowRight,
} from 'lucide-react';
import { dashboardService } from '../services/dashboardService';
import { useAuth } from '../hooks/useAuth';
import { useToast } from '../hooks/useToast';
import { StatCard } from '../components/data-display/StatCard';
import { PriorityBadge, StatusBadge } from '../components/data-display/Badges';
import { StatusDistributionChart } from '../components/dashboard/StatusDistributionChart';
import { LoadingSpinner } from '../components/common/LoadingSpinner';
import { formatDate, formatRelativeTime, getErrorMessage } from '../utils/formatters';

export function DashboardPage() {
  const [summary, setSummary] = useState(null);
  const [loading, setLoading] = useState(true);
  const { user } = useAuth();
  const toast = useToast();

  useEffect(() => {
    let active = true;
    async function load() {
      try {
        const res = await dashboardService.getSummary();
        if (active) setSummary(res.data);
      } catch (err) {
        toast.error(getErrorMessage(err, 'Failed to load dashboard metrics'));
      } finally {
        if (active) setLoading(false);
      }
    }
    load();
    return () => {
      active = false;
    };
  }, [toast]);

  if (loading) return <LoadingSpinner label="Loading dashboard metrics..." />;

  const metrics = summary?.metrics || {};
  const distribution = summary?.taskStatusDistribution || [];
  const overdueTasks = summary?.overdueTaskList || [];
  const recentActivities = summary?.recentActivities || [];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Welcome back, {user?.name}</h1>
          <p className="mt-1 text-sm text-slate-500">
            Live overview of your projects, tasks, bugs, and recent team activity.
          </p>
        </div>
        <div className="flex gap-2">
          <Link
            to="/projects"
            className="rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
          >
            View Projects
          </Link>
          <Link
            to="/tasks"
            className="rounded-lg bg-indigo-600 px-3.5 py-2 text-sm font-medium text-white hover:bg-indigo-700"
          >
            View Tasks
          </Link>
        </div>
      </div>

      {/* KPI cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Total Projects"
          value={metrics.totalProjects ?? 0}
          subtitle={`${metrics.activeProjects ?? 0} active`}
          icon={FolderKanban}
          accent="indigo"
        />
        <StatCard
          label="Total Tasks"
          value={metrics.totalTasks ?? 0}
          subtitle={`${metrics.pendingTasks ?? 0} to do • ${metrics.inProgressTasks ?? 0} in progress`}
          icon={CheckSquare}
          accent="sky"
        />
        <StatCard
          label="Completed Tasks"
          value={metrics.completedTasks ?? 0}
          subtitle={`${metrics.inReviewTasks ?? 0} in review`}
          icon={CheckCircle2}
          accent="emerald"
        />
        <StatCard
          label="Overdue Tasks"
          value={metrics.overdueTasks ?? 0}
          subtitle={`${metrics.openBugs ?? 0} open bugs (${metrics.criticalBugs ?? 0} critical)`}
          icon={metrics.overdueTasks > 0 ? AlertTriangle : Bug}
          accent={metrics.overdueTasks > 0 ? 'rose' : 'amber'}
        />
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="lg:col-span-1">
          <StatusDistributionChart
            distribution={distribution}
            totalTasks={metrics.totalTasks ?? 0}
          />
        </div>

        {/* Overdue Tasks */}
        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm lg:col-span-2">
          <div className="flex items-center justify-between">
            <h2 className="flex items-center gap-2 text-sm font-semibold text-slate-900">
              <Clock className="h-4 w-4 text-rose-500" />
              Overdue Tasks
            </h2>
            <Link
              to="/tasks?overdue=true"
              className="inline-flex items-center gap-1 text-xs font-medium text-indigo-600 hover:text-indigo-700"
            >
              View all <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          {overdueTasks.length === 0 ? (
            <p className="mt-6 text-center text-sm text-slate-500">
              Great work — no overdue tasks right now.
            </p>
          ) : (
            <div className="mt-4 divide-y divide-slate-100">
              {overdueTasks.map((task) => (
                <Link
                  key={task._id}
                  to={`/tasks/${task._id}`}
                  className="flex flex-wrap items-center justify-between gap-2 py-3 hover:bg-slate-50 -mx-2 px-2 rounded-lg transition-colors"
                >
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium text-slate-900">
                      <span className="mr-2 font-mono text-xs text-slate-500">{task.taskKey}</span>
                      {task.title}
                    </p>
                    <p className="text-xs text-slate-500">
                      {task.project?.name} • Due {formatDate(task.dueDate)}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <PriorityBadge value={task.priority} />
                    <StatusBadge value={task.status} />
                  </div>
                </Link>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Recent Activities */}
      <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
        <h2 className="flex items-center gap-2 text-sm font-semibold text-slate-900">
          <Activity className="h-4 w-4 text-indigo-600" />
          Recent Activity
        </h2>

        {recentActivities.length === 0 ? (
          <p className="mt-6 text-center text-sm text-slate-500">
            No activities logged yet. Create a project or task to get started.
          </p>
        ) : (
          <ul className="mt-4 divide-y divide-slate-100">
            {recentActivities.map((item) => (
              <li key={item._id} className="flex items-start justify-between gap-4 py-3 text-sm">
                <div className="min-w-0">
                  <p className="text-slate-800">{item.summary}</p>
                  <p className="mt-0.5 text-xs text-slate-500">
                    {item.project?.projectKey ? `${item.project.projectKey} • ` : ''}
                    {item.actor?.role}
                  </p>
                </div>
                <span className="shrink-0 text-xs text-slate-400">
                  {formatRelativeTime(item.createdAt)}
                </span>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
