import { useEffect, useState } from 'react';
import { Modal } from '../common/Modal';
import { Input } from '../common/Input';
import { Select } from '../common/Select';
import { TextArea } from '../common/TextArea';
import { Button } from '../common/Button';
import { BUG_SEVERITIES } from '../../utils/constants';

export function BugFormModal({
  isOpen,
  onClose,
  onSubmit,
  projects = [],
  defaultProjectId = '',
  canAssign = false,
  loading = false,
}) {
  const [form, setForm] = useState({
    project: '',
    title: '',
    description: '',
    severity: 'Medium',
    assignedTo: '',
  });

  useEffect(() => {
    if (!isOpen) return;
    setForm({
      project: defaultProjectId || projects[0]?._id || '',
      title: '',
      description: '',
      severity: 'Medium',
      assignedTo: '',
    });
  }, [isOpen, projects, defaultProjectId]);

  const selectedProject = projects.find((p) => p._id === form.project);
  const memberOptions = (selectedProject?.members || []).map((m) => ({
    value: m._id,
    label: `${m.name} (${m.role})`,
  }));

  const handleSubmit = (e) => {
    e.preventDefault();
    const payload = {
      project: form.project,
      title: form.title,
      description: form.description,
      severity: form.severity,
    };
    if (canAssign && form.assignedTo) {
      payload.assignedTo = form.assignedTo;
    }
    onSubmit(payload);
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="Report Bug" maxWidth="max-w-lg">
      <form onSubmit={handleSubmit} className="space-y-4">
        <Select
          label="Project"
          name="project"
          required
          placeholder="Select project"
          options={projects.map((p) => ({ value: p._id, label: `${p.projectKey} — ${p.name}` }))}
          value={form.project}
          onChange={(e) => setForm({ ...form, project: e.target.value, assignedTo: '' })}
        />

        <Input
          label="Bug Title"
          name="title"
          required
          placeholder="Login button unresponsive on mobile Safari"
          value={form.title}
          onChange={(e) => setForm({ ...form, title: e.target.value })}
        />

        <TextArea
          label="Description & Steps to Reproduce"
          name="description"
          required
          rows={4}
          placeholder="Describe expected vs actual behavior and reproduction steps..."
          value={form.description}
          onChange={(e) => setForm({ ...form, description: e.target.value })}
        />

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Select
            label="Severity"
            name="severity"
            options={BUG_SEVERITIES}
            value={form.severity}
            onChange={(e) => setForm({ ...form, severity: e.target.value })}
          />
          {canAssign && (
            <Select
              label="Assign To (optional)"
              name="assignedTo"
              placeholder="Unassigned"
              options={memberOptions}
              value={form.assignedTo}
              onChange={(e) => setForm({ ...form, assignedTo: e.target.value })}
            />
          )}
        </div>

        <div className="flex justify-end gap-2 pt-2">
          <Button variant="secondary" onClick={onClose} disabled={loading}>
            Cancel
          </Button>
          <Button type="submit" loading={loading}>
            Submit bug report
          </Button>
        </div>
      </form>
    </Modal>
  );
}
