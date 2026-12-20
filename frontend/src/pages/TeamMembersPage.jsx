import { useCallback, useEffect, useState } from 'react';
import { Search, Users } from 'lucide-react';
import { userService } from '../services/userService';
import { useAuth } from '../hooks/useAuth';
import { useToast } from '../hooks/useToast';
import { useDebounce } from '../hooks/useDebounce';
import { Select } from '../components/common/Select';
import { Pagination } from '../components/common/Pagination';
import { EmptyState } from '../components/common/EmptyState';
import { LoadingSpinner } from '../components/common/LoadingSpinner';
import { RoleBadge } from '../components/data-display/Badges';
import { ROLE_VALUES } from '../utils/constants';
import { formatDate, getErrorMessage, getInitials } from '../utils/formatters';

export function TeamMembersPage() {
  const [users, setUsers] = useState([]);
  const [pagination, setPagination] = useState(null);
  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState('');
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [updatingId, setUpdatingId] = useState('');

  const debouncedSearch = useDebounce(search, 350);
  const { user: currentUser, isAdmin } = useAuth();
  const toast = useToast();

  const loadUsers = useCallback(async () => {
    setLoading(true);
    try {
      const res = await userService.list({
        page,
        limit: 15,
        search: debouncedSearch || undefined,
        role: roleFilter || undefined,
      });
      setUsers(res.data.users || []);
      setPagination(res.pagination);
    } catch (err) {
      toast.error(getErrorMessage(err, 'Failed to load team members'));
    } finally {
      setLoading(false);
    }
  }, [page, debouncedSearch, roleFilter, toast]);

  useEffect(() => {
    loadUsers();
  }, [loadUsers]);

  const handleRoleChange = async (userId, newRole) => {
    setUpdatingId(userId);
    try {
      await userService.update(userId, { role: newRole });
      toast.success('User role updated');
      loadUsers();
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setUpdatingId('');
    }
  };

  const handleToggleActive = async (targetUser) => {
    setUpdatingId(targetUser._id);
    try {
      await userService.update(targetUser._id, { isActive: !targetUser.isActive });
      toast.success(
        targetUser.isActive ? 'User deactivated' : 'User reactivated'
      );
      loadUsers();
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setUpdatingId('');
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Team Members</h1>
        <p className="mt-1 text-sm text-slate-500">
          {isAdmin
            ? 'Manage user roles and account access across DevTrack.'
            : 'Directory of active team members available for project assignments.'}
        </p>
      </div>

      <div className="flex flex-col gap-3 rounded-xl border border-slate-200 bg-white p-4 sm:flex-row">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
          <input
            type="text"
            placeholder="Search by name, email, or job title..."
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            className="w-full rounded-lg border border-slate-300 py-2 pl-9 pr-3 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
          />
        </div>
        <div className="w-full sm:w-52">
          <Select
            aria-label="Filter by role"
            placeholder="All roles"
            options={ROLE_VALUES}
            value={roleFilter}
            onChange={(e) => {
              setRoleFilter(e.target.value);
              setPage(1);
            }}
          />
        </div>
      </div>

      {loading ? (
        <LoadingSpinner label="Loading team members..." />
      ) : users.length === 0 ? (
        <EmptyState
          icon={Users}
          title="No team members found"
          description="Try clearing your search or role filter."
        />
      ) : (
        <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[740px] text-left text-sm">
              <thead className="border-b border-slate-200 bg-slate-50 text-xs uppercase text-slate-500">
                <tr>
                  <th className="px-4 py-3">Member</th>
                  <th className="px-4 py-3">Job Title</th>
                  <th className="px-4 py-3">Role</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3">Joined</th>
                  {isAdmin && <th className="px-4 py-3 text-right">Access</th>}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {users.map((member) => {
                  const isSelf = member._id === currentUser?._id;
                  return (
                    <tr key={member._id} className="hover:bg-slate-50">
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-3">
                          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-indigo-100 text-xs font-bold text-indigo-700">
                            {getInitials(member.name)}
                          </div>
                          <div>
                            <p className="font-medium text-slate-900">
                              {member.name} {isSelf && <span className="text-xs text-slate-400">(You)</span>}
                            </p>
                            <p className="text-xs text-slate-500">{member.email}</p>
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3 text-slate-600">{member.jobTitle}</td>
                      <td className="px-4 py-3">
                        {isAdmin && !isSelf ? (
                          <div className="w-40">
                            <Select
                              aria-label={`Role for ${member.name}`}
                              options={ROLE_VALUES}
                              disabled={updatingId === member._id}
                              value={member.role}
                              onChange={(e) => handleRoleChange(member._id, e.target.value)}
                            />
                          </div>
                        ) : (
                          <RoleBadge value={member.role} />
                        )}
                      </td>
                      <td className="px-4 py-3">
                        <span
                          className={`inline-flex rounded-full border px-2.5 py-0.5 text-xs font-medium ${
                            member.isActive
                              ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
                              : 'border-rose-200 bg-rose-50 text-rose-700'
                          }`}
                        >
                          {member.isActive ? 'Active' : 'Inactive'}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-slate-600">{formatDate(member.createdAt)}</td>
                      {isAdmin && (
                        <td className="px-4 py-3 text-right">
                          {!isSelf && (
                            <button
                              type="button"
                              disabled={updatingId === member._id}
                              onClick={() => handleToggleActive(member)}
                              className={`text-xs font-semibold ${
                                member.isActive
                                  ? 'text-rose-600 hover:text-rose-700'
                                  : 'text-emerald-600 hover:text-emerald-700'
                              }`}
                            >
                              {member.isActive ? 'Deactivate' : 'Reactivate'}
                            </button>
                          )}
                        </td>
                      )}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          <Pagination pagination={pagination} onPageChange={setPage} />
        </div>
      )}
    </div>
  );
}
