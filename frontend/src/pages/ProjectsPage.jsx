import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { FolderKanban, Plus, Search, Calendar, Users } from 'lucide-react';
import { projectService } from '../services/projectService';
import { userService } from '../services/userService';
import { useAuth } from '../hooks/useAuth';
import { useToast } from '../hooks/useToast';
import { useDebounce } from '../hooks/useDebounce';
import { Button } from '../components/common/Button';
import { Input } from '../components/common/Input';
import { Select } from '../components/common/Select';
import { Pagination } from '../components/common/Pagination';
import { EmptyState } from '../components/common/EmptyState';
import { LoadingSpinner } from '../components/common/LoadingSpinner';
import { StatusBadge } from '../components/data-display/Badges';
import { ProgressBar } from '../components/data-display/ProgressBar';
import { ProjectFormModal } from '../components/projects/ProjectFormModal';
import { PROJECT_STATUSES } from '../utils/constants';
import { formatDate, getErrorMessage } from '../utils/formatters';

export function ProjectsPage() {
  const [projects, setProjects] = useState([]);
  const [pagination, setPagination] = useState(null);
  const [users, setUsers] = useState([]);
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('');
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [saving, setSaving] = useState(false);

  const debouncedSearch = useDebounce(search, 350);
  const { isAdmin, canManageProjects } = useAuth();
  const toast = useToast();

  const loadProjects = useCallback(async () => {
    setLoading(true);
    try {
      const res = await projectService.list({
        page,
        limit: 9,
        search: debouncedSearch || undefined,
        status: status || undefined,
      });
      setProjects(res.data.projects);
      setPagination(res.pagination);
    } catch (err) {
      toast.error(getErrorMessage(err, 'Failed to load projects'));
    } finally {
      setLoading(false);
    }
  }, [page, debouncedSearch, status, toast]);

  useEffect(() => {
    loadProjects();
  }, [loadProjects]);

  useEffect(() => {
    if (!canManageProjects) return;
    userService
      .list({ limit: 100, isActive: true })
      .then((res) => setUsers(res.data.users))
      .catch(() => {});
  }, [canManageProjects]);

  const handleCreate = async (payload) => {
    setSaving(true);
    try {
      await projectService.create(payload);
      toast.success('Project created successfully');
      setModalOpen(false);
      setPage(1);
      loadProjects();
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Projects</h1>
          <p className="mt-1 text-sm text-slate-500">
            Track milestones, progress, and team membership across projects.
          </p>
        </div>
        {canManageProjects && (
          <Button onClick={() => setModalOpen(true)}>
            <Plus className="h-4 w-4" />
            New Project
          </Button>
        )}
      </div>

      {/* Filters */}
      <div className="flex flex-col gap-3 rounded-xl border border-slate-200 bg-white p-4 sm:flex-row sm:items-end">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
          <input
            type="text"
            placeholder="Search projects by name, key, or description..."
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            className="w-full rounded-lg border border-slate-300 py-2 pl-9 pr-3 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
          />
        </div>
        <div className="w-full sm:w-48">
          <Select
            aria-label="Filter by status"
            placeholder="All statuses"
            options={PROJECT_STATUSES}
            value={status}
            onChange={(e) => {
              setStatus(e.target.value);
              setPage(1);
            }}
          />
        </div>
      </div>

      {loading ? (
        <LoadingSpinner label="Loading projects..." />
      ) : projects.length === 0 ? (
        <EmptyState
          icon={FolderKanban}
          title="No projects found"
          description={
            search || status
              ? 'Try clearing your search or status filter.'
              : 'Create your first project to begin assigning tasks and tracking bugs.'
          }
          action={
            canManageProjects && !search && !status ? (
              <Button onClick={() => setModalOpen(true)}>
                <Plus className="h-4 w-4" /> Create Project
              </Button>
            ) : null
          }
        />
      ) : (
        <>
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
            {projects.map((project) => (
              <Link
                key={project._id}
                to={`/projects/${project._id}`}
                className="flex flex-col rounded-xl border border-slate-200 bg-white p-5 shadow-sm transition-shadow hover:shadow-md"
              >
                <div className="flex items-start justify-between gap-2">
                  <span className="rounded-md bg-indigo-50 px-2 py-0.5 font-mono text-xs font-semibold text-indigo-700">
                    {project.projectKey}
                  </span>
                  <StatusBadge value={project.status} />
                </div>

                <h2 className="mt-3 text-base font-semibold text-slate-900">{project.name}</h2>
                <p className="mt-1 line-clamp-2 flex-1 text-sm text-slate-500">
                  {project.description || 'No description provided.'}
                </p>

                <div className="mt-4">
                  <ProgressBar value={project.progress} />
                </div>

                <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3 text-xs text-slate-500">
                  <span className="flex items-center gap-1">
                    <Users className="h-3.5 w-3.5" />
                    {project.members?.length || 0} member(s)
                  </span>
                  <span className="flex items-center gap-1">
                    <Calendar className="h-3.5 w-3.5" />
                    {formatDate(project.endDate)}
                  </span>
                </div>
              </Link>
            ))}
          </div>

          <div className="rounded-xl border border-slate-200 bg-white">
            <Pagination pagination={pagination} onPageChange={setPage} />
          </div>
        </>
      )}

      <ProjectFormModal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        onSubmit={handleCreate}
        users={users}
        isAdmin={isAdmin}
        loading={saving}
      />
    </div>
  );
}
