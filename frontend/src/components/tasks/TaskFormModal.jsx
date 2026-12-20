import { useEffect, useState } from 'react';
import { Modal } from '../common/Modal';
import { Input } from '../common/Input';
import { Select } from '../common/Select';
import { TextArea } from '../common/TextArea';
import { Button } from '../common/Button';
import { TASK_PRIORITIES, TASK_STATUSES } from '../../utils/constants';
import { toDateInputValue } from '../../utils/formatters';

export function TaskFormModal({
  isOpen,
  onClose,
  onSubmit,
  projects = [],
  defaultProjectId = '',
  initialData = null,
  loading = false,
}) {
  const isEditing = Boolean(initialData);
  const [form, setForm] = useState({
    project: '',
    title: '',
    description: '',
    status: 'To Do',
    priority: 'Medium',
    dueDate: '',
    assignee: '',
  });

  useEffect(() => {
    if (!isOpen) return;
    if (initialData) {
      setForm({
        project: initialData.project?._id || initialData.project || '',
        title: initialData.title || '',
        description: initialData.description || '',
        status: initialData.status || 'To Do',
        priority: initialData.priority || 'Medium',
        dueDate: toDateInputValue(initialData.dueDate),
        assignee: initialData.assignee?._id || '',
      });
    } else {
      const defaultProject = defaultProjectId || projects[0]?._id || '';
      setForm({
        project: defaultProject,
        title: '',
        description: '',
        status: 'To Do',
        priority: 'Medium',
        dueDate: '',
        assignee: '',
      });
    }
  }, [isOpen, initialData, projects, defaultProjectId]);

  const selectedProject = projects.find((p) => p._id === form.project);
  const memberOptions = (selectedProject?.members || []).map((m) => ({
    value: m._id,
    label: `${m.name} (${m.role})`,
  }));

  const handleSubmit = (e) => {
    e.preventDefault();
    const payload = {
      title: form.title,
      description: form.description,
      status: form.status,
      priority: form.priority,
      dueDate: form.dueDate,
      assignee: form.assignee,
    };
    if (!isEditing) payload.project = form.project;
    onSubmit(payload);
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={isEditing ? `Edit Task (${initialData.taskKey})` : 'Create Task'}
      maxWidth="max-w-xl"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <Select
          label="Project"
          name="project"
          required
          disabled={isEditing}
          placeholder="Select project"
          options={projects.map((p) => ({
            value: p._id,
            label: `${p.projectKey} — ${p.name}`,
          }))}
          value={form.project}
          onChange={(e) => setForm({ ...form, project: e.target.value, assignee: '' })}
        />

        <Input
          label="Task Title"
          name="title"
          required
          placeholder="Implement JWT authentication middleware"
          value={form.title}
          onChange={(e) => setForm({ ...form, title: e.target.value })}
        />

        <TextArea
          label="Description"
          name="description"
          placeholder="Acceptance criteria and implementation notes..."
          value={form.description}
          onChange={(e) => setForm({ ...form, description: e.target.value })}
        />

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Select
            label="Assignee"
            name="assignee"
            required
            placeholder={
              memberOptions.length > 0 ? 'Select team member' : 'Add members to project first'
            }
            options={memberOptions}
            value={form.assignee}
            onChange={(e) => setForm({ ...form, assignee: e.target.value })}
          />
          <Input
            label="Due Date"
            name="dueDate"
            type="date"
            required
            value={form.dueDate}
            onChange={(e) => setForm({ ...form, dueDate: e.target.value })}
          />
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Select
            label="Priority"
            name="priority"
            options={TASK_PRIORITIES}
            value={form.priority}
            onChange={(e) => setForm({ ...form, priority: e.target.value })}
          />
          <Select
            label="Status"
            name="status"
            options={TASK_STATUSES}
            value={form.status}
            onChange={(e) => setForm({ ...form, status: e.target.value })}
          />
        </div>

        <div className="flex justify-end gap-2 pt-2">
          <Button variant="secondary" onClick={onClose} disabled={loading}>
            Cancel
          </Button>
          <Button type="submit" loading={loading}>
            {isEditing ? 'Save changes' : 'Create task'}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
