import { useEffect, useState } from 'react';
import { Modal } from '../common/Modal';
import { Input } from '../common/Input';
import { Select } from '../common/Select';
import { TextArea } from '../common/TextArea';
import { Button } from '../common/Button';
import { PROJECT_STATUSES, ROLES } from '../../utils/constants';
import { toDateInputValue } from '../../utils/formatters';

export function ProjectFormModal({
  isOpen,
  onClose,
  onSubmit,
  initialData = null,
  users = [],
  isAdmin = false,
  loading = false,
}) {
  const isEditing = Boolean(initialData);
  const [form, setForm] = useState({
    projectKey: '',
    name: '',
    description: '',
    status: 'Active',
    startDate: '',
    endDate: '',
    projectManager: '',
    members: [],
  });

  useEffect(() => {
    if (isOpen) {
      if (initialData) {
        setForm({
          projectKey: initialData.projectKey || '',
          name: initialData.name || '',
          description: initialData.description || '',
          status: initialData.status || 'Active',
          startDate: toDateInputValue(initialData.startDate),
          endDate: toDateInputValue(initialData.endDate),
          projectManager: initialData.projectManager?._id || '',
          members: (initialData.members || []).map((m) => m._id || m),
        });
      } else {
        setForm({
          projectKey: '',
          name: '',
          description: '',
          status: 'Active',
          startDate: toDateInputValue(new Date()),
          endDate: '',
          projectManager: '',
          members: [],
        });
      }
    }
  }, [isOpen, initialData]);

  const pmOptions = users
    .filter((u) => u.isActive && [ROLES.ADMIN, ROLES.PROJECT_MANAGER].includes(u.role))
    .map((u) => ({ value: u._id, label: `${u.name} (${u.role})` }));

  const toggleMember = (userId) => {
    setForm((prev) => ({
      ...prev,
      members: prev.members.includes(userId)
        ? prev.members.filter((id) => id !== userId)
        : [...prev.members, userId],
    }));
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    const payload = {
      name: form.name,
      description: form.description,
      status: form.status,
      startDate: form.startDate,
      endDate: form.endDate,
      members: form.members,
    };
    if (!isEditing) {
      payload.projectKey = form.projectKey.toUpperCase().trim();
    }
    if (isAdmin && form.projectManager) {
      payload.projectManager = form.projectManager;
    }
    onSubmit(payload);
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={isEditing ? `Edit Project (${initialData.projectKey})` : 'Create Project'}
      maxWidth="max-w-xl"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <Input
            label="Project Key"
            name="projectKey"
            required={!isEditing}
            disabled={isEditing}
            placeholder="DTK"
            maxLength={10}
            value={form.projectKey}
            onChange={(e) => setForm({ ...form, projectKey: e.target.value.toUpperCase() })}
          />
          <div className="sm:col-span-2">
            <Input
              label="Project Name"
              name="name"
              required
              placeholder="DevTrack Web App"
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
            />
          </div>
        </div>

        <TextArea
          label="Description"
          name="description"
          placeholder="Outline project goals and deliverables..."
          value={form.description}
          onChange={(e) => setForm({ ...form, description: e.target.value })}
        />

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <Select
            label="Status"
            name="status"
            options={PROJECT_STATUSES}
            value={form.status}
            onChange={(e) => setForm({ ...form, status: e.target.value })}
          />
          <Input
            label="Start Date"
            name="startDate"
            type="date"
            required
            value={form.startDate}
            onChange={(e) => setForm({ ...form, startDate: e.target.value })}
          />
          <Input
            label="End Date"
            name="endDate"
            type="date"
            required
            value={form.endDate}
            onChange={(e) => setForm({ ...form, endDate: e.target.value })}
          />
        </div>

        {isAdmin && pmOptions.length > 0 && (
          <Select
            label="Project Manager"
            name="projectManager"
            placeholder="Default to me"
            options={pmOptions}
            value={form.projectManager}
            onChange={(e) => setForm({ ...form, projectManager: e.target.value })}
          />
        )}

        {users.length > 0 && (
          <div className="space-y-1.5">
            <span className="block text-sm font-medium text-slate-700">Team Members</span>
            <div className="max-h-40 space-y-1 overflow-y-auto rounded-lg border border-slate-200 p-2">
              {users
                .filter((u) => u.isActive)
                .map((u) => (
                  <label
                    key={u._id}
                    className="flex cursor-pointer items-center gap-2.5 rounded-md px-2 py-1.5 text-sm hover:bg-slate-50"
                  >
                    <input
                      type="checkbox"
                      checked={form.members.includes(u._id)}
                      onChange={() => toggleMember(u._id)}
                      className="rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
                    />
                    <span className="font-medium text-slate-800">{u.name}</span>
                    <span className="text-xs text-slate-500">({u.role})</span>
                  </label>
                ))}
            </div>
          </div>
        )}

        <div className="flex justify-end gap-2 pt-2">
          <Button variant="secondary" onClick={onClose} disabled={loading}>
            Cancel
          </Button>
          <Button type="submit" loading={loading}>
            {isEditing ? 'Save changes' : 'Create project'}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
