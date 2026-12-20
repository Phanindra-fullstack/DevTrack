import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Trash2, Edit3, MessageSquare, Send, Calendar } from 'lucide-react';
import { taskService } from '../services/taskService';
import { commentService } from '../services/commentService';
import { projectService } from '../services/projectService';
import { useAuth } from '../hooks/useAuth';
import { useToast } from '../hooks/useToast';
import { Button } from '../components/common/Button';
import { Select } from '../components/common/Select';
import { TextArea } from '../components/common/TextArea';
import { ConfirmDialog } from '../components/common/ConfirmDialog';
import { LoadingSpinner } from '../components/common/LoadingSpinner';
import { PriorityBadge, RoleBadge, StatusBadge } from '../components/data-display/Badges';
import { ProgressBar } from '../components/data-display/ProgressBar';
import { TaskFormModal } from '../components/tasks/TaskFormModal';
import { TASK_STATUSES } from '../utils/constants';
import { formatDate, formatRelativeTime, getErrorMessage, getInitials } from '../utils/formatters';

export function TaskDetailsPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user, isAdmin } = useAuth();
  const toast = useToast();

  const [task, setTask] = useState(null);
  const [comments, setComments] = useState([]);
  const [projects, setProjects] = useState([]);
  const [newComment, setNewComment] = useState('');
  const [progressDraft, setProgressDraft] = useState(0);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [commenting, setCommenting] = useState(false);
  const [editOpen, setEditOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [taskRes, commentRes] = await Promise.all([
        taskService.getById(id),
        commentService.listByTask(id),
      ]);
      setTask(taskRes.data.task);
      setProgressDraft(taskRes.data.task.progress);
      setComments(commentRes.data.comments || []);
    } catch (err) {
      toast.error(getErrorMessage(err, 'Failed to load task details'));
      navigate('/tasks');
    } finally {
      setLoading(false);
    }
  }, [id, navigate, toast]);

  useEffect(() => {
    loadData();
    projectService
      .list({ limit: 50 })
      .then((res) => setProjects(res.data.projects || []))
      .catch(() => {});
  }, [loadData]);

  if (loading) return <LoadingSpinner label="Loading task..." />;
  if (!task) return null;

  const canManage =
    isAdmin ||
    task.project?.projectManager === user?._id ||
    task.project?.projectManager?._id === user?._id;
  const canUpdateStatus = canManage || task.assignee?._id === user?._id;

  const handleStatusChange = async (newStatus) => {
    setSaving(true);
    try {
      const res = await taskService.update(id, { status: newStatus });
      setTask(res.data.task);
      setProgressDraft(res.data.task.progress);
      toast.success(`Status updated to ${newStatus}`);
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const handleProgressSave = async () => {
    setSaving(true);
    try {
      const res = await taskService.update(id, { progress: Number(progressDraft) });
      setTask(res.data.task);
      toast.success('Progress saved');
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const handleEdit = async (payload) => {
    setSaving(true);
    try {
      const res = await taskService.update(id, payload);
      setTask(res.data.task);
      setProgressDraft(res.data.task.progress);
      setEditOpen(false);
      toast.success('Task updated');
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    setSaving(true);
    try {
      await taskService.remove(id);
      toast.success('Task deleted');
      navigate('/tasks');
    } catch (err) {
      toast.error(getErrorMessage(err));
      setDeleteOpen(false);
    } finally {
      setSaving(false);
    }
  };

  const handleCommentSubmit = async (e) => {
    e.preventDefault();
    if (!newComment.trim()) return;
    setCommenting(true);
    try {
      const res = await commentService.create({ task: id, content: newComment.trim() });
      setComments((prev) => [...prev, res.data.comment]);
      setNewComment('');
      toast.success('Comment posted');
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setCommenting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <Link
          to="/tasks"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-indigo-600"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Tasks
        </Link>

        <div className="mt-3 flex flex-wrap items-start justify-between gap-4">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded-md bg-slate-100 px-2.5 py-0.5 font-mono text-xs font-semibold text-slate-700">
                {task.taskKey}
              </span>
              <PriorityBadge value={task.priority} />
              <StatusBadge value={task.status} />
            </div>
            <h1 className="mt-2 text-2xl font-bold text-slate-900">{task.title}</h1>
          </div>

          {canManage && (
            <div className="flex gap-2">
              <Button variant="secondary" onClick={() => setEditOpen(true)}>
                <Edit3 className="h-4 w-4" /> Edit
              </Button>
              <Button variant="danger" onClick={() => setDeleteOpen(true)}>
                <Trash2 className="h-4 w-4" /> Delete
              </Button>
            </div>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        {/* Main content & comments */}
        <div className="space-y-6 lg:col-span-2">
          <div className="rounded-xl border border-slate-200 bg-white p-5">
            <h2 className="text-sm font-semibold text-slate-900">Description</h2>
            <p className="mt-2 whitespace-pre-wrap text-sm leading-relaxed text-slate-700">
              {task.description || 'No description provided.'}
            </p>
          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-5">
            <h2 className="flex items-center gap-2 text-sm font-semibold text-slate-900">
              <MessageSquare className="h-4 w-4 text-indigo-600" />
              Comments ({comments.length})
            </h2>

            <div className="mt-4 space-y-4">
              {comments.length === 0 ? (
                <p className="text-sm text-slate-500">No comments yet. Start the discussion below.</p>
              ) : (
                comments.map((comment) => (
                  <div key={comment._id} className="flex gap-3 rounded-lg bg-slate-50 p-3">
                    <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-indigo-100 text-xs font-bold text-indigo-700">
                      {getInitials(comment.author?.name)}
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-sm font-semibold text-slate-900">
                          {comment.author?.name}
                        </span>
                        <RoleBadge value={comment.author?.role} />
                        <span className="text-xs text-slate-400">
                          {formatRelativeTime(comment.createdAt)}
                        </span>
                      </div>
                      <p className="mt-1 whitespace-pre-wrap text-sm text-slate-700">
                        {comment.content}
                      </p>
                    </div>
                  </div>
                ))
              )}
            </div>

            <form onSubmit={handleCommentSubmit} className="mt-5 space-y-3 border-t border-slate-100 pt-4">
              <TextArea
                name="comment"
                rows={3}
                placeholder="Write a comment or progress update..."
                value={newComment}
                onChange={(e) => setNewComment(e.target.value)}
              />
              <div className="flex justify-end">
                <Button type="submit" loading={commenting} disabled={!newComment.trim()}>
                  <Send className="h-4 w-4" /> Post comment
                </Button>
              </div>
            </form>
          </div>
        </div>

        {/* Right sidebar metadata & controls */}
        <div className="space-y-4">
          <div className="rounded-xl border border-slate-200 bg-white p-5 space-y-4">
            <h2 className="text-sm font-semibold text-slate-900">Task Details</h2>

            <div className="space-y-3 text-sm">
              <div>
                <p className="text-xs text-slate-500">Project</p>
                <Link
                  to={`/projects/${task.project?._id}`}
                  className="font-medium text-indigo-600 hover:underline"
                >
                  {task.project?.projectKey} — {task.project?.name}
                </Link>
              </div>
              <div>
                <p className="text-xs text-slate-500">Assignee</p>
                <p className="font-medium text-slate-900">{task.assignee?.name}</p>
              </div>
              <div>
                <p className="text-xs text-slate-500">Created By</p>
                <p className="font-medium text-slate-900">{task.createdBy?.name}</p>
              </div>
              <div>
                <p className="text-xs text-slate-500">Due Date</p>
                <p className="flex items-center gap-1.5 font-medium text-slate-900">
                  <Calendar className="h-3.5 w-3.5 text-slate-400" />
                  {formatDate(task.dueDate)}
                </p>
              </div>
            </div>

            <div className="border-t border-slate-100 pt-4 space-y-3">
              <Select
                label="Status"
                options={TASK_STATUSES}
                disabled={!canUpdateStatus || saving}
                value={task.status}
                onChange={(e) => handleStatusChange(e.target.value)}
              />

              <div className="space-y-2">
                <div className="flex items-center justify-between text-xs font-medium text-slate-700">
                  <span>Progress</span>
                  <span>{progressDraft}%</span>
                </div>
                {canUpdateStatus ? (
                  <>
                    <input
                      type="range"
                      min={0}
                      max={100}
                      step={5}
                      value={progressDraft}
                      onChange={(e) => setProgressDraft(Number(e.target.value))}
                      className="w-full accent-indigo-600"
                    />
                    <Button
                      size="sm"
                      variant="secondary"
                      className="w-full"
                      loading={saving}
                      disabled={progressDraft === task.progress}
                      onClick={handleProgressSave}
                    >
                      Save progress
                    </Button>
                  </>
                ) : (
                  <ProgressBar value={task.progress} />
                )}
              </div>
            </div>
          </div>
        </div>
      </div>

      <TaskFormModal
        isOpen={editOpen}
        onClose={() => setEditOpen(false)}
        onSubmit={handleEdit}
        projects={projects}
        initialData={task}
        loading={saving}
      />

      <ConfirmDialog
        isOpen={deleteOpen}
        onClose={() => setDeleteOpen(false)}
        onConfirm={handleDelete}
        title="Delete Task"
        message={`Delete "${task.taskKey}: ${task.title}"? All linked comments will also be removed.`}
        confirmLabel="Delete Task"
        loading={saving}
      />
    </div>
  );
}
