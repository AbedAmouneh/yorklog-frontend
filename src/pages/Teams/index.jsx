import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import { teamsApi } from '../../lib/api.js';
import { Users, UserPlus, ArrowRight, X, Edit2 } from 'lucide-react';

const ROLE_LABELS = {
  employee: 'Employee',
  dept_manager: 'Team Leader',
  hr_finance: 'HR / Finance',
  org_admin: 'Manager',
  super_admin: 'Super Admin',
};

const ROLE_BADGE_COLORS = {
  employee: 'bg-slate-100 text-slate-600',
  dept_manager: 'bg-brand-50 text-brand-700',
  hr_finance: 'bg-purple-50 text-purple-700',
  org_admin: 'bg-amber-50 text-amber-700',
  super_admin: 'bg-red-50 text-red-700',
};

function initials(name) {
  return name.split(' ').map((n) => n[0]).slice(0, 2).join('').toUpperCase();
}

// ── Move Member Modal ─────────────────────────────────────────────────────────

function MoveModal({ user, departments, onClose }) {
  const qc = useQueryClient();
  const [targetDeptId, setTargetDeptId] = useState(user.departmentId ?? '');

  const mutation = useMutation({
    mutationFn: () => teamsApi.moveMember(user.id, targetDeptId || null),
    onSuccess: () => {
      toast.success(`${user.name} moved successfully.`);
      qc.invalidateQueries({ queryKey: ['teams'] });
      onClose();
    },
    onError: (err) => toast.error(err.response?.data?.error || 'Failed to move member.'),
  });

  return (
    <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
      <div className="bg-white rounded-xl shadow-xl w-full max-w-sm">
        <div className="flex items-center justify-between p-5 border-b border-slate-100">
          <div>
            <h3 className="font-bold text-slate-800">Move {user.name}</h3>
            <p className="text-xs text-slate-400 mt-0.5">Reassign to a different department</p>
          </div>
          <button onClick={onClose} className="text-slate-400 hover:text-slate-600"><X size={18} /></button>
        </div>
        <div className="p-5 space-y-4">
          <div>
            <label className="label">Department</label>
            <select
              value={targetDeptId}
              onChange={(e) => setTargetDeptId(e.target.value)}
              className="input"
            >
              <option value="">— Unassigned —</option>
              {departments.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.name}{d.headUser ? ` (${d.headUser.name})` : ''}
                </option>
              ))}
            </select>
          </div>
          <div className="flex gap-3">
            <button onClick={onClose} className="btn-secondary flex-1 justify-center">Cancel</button>
            <button
              onClick={() => mutation.mutate()}
              disabled={mutation.isPending}
              className="btn-primary flex-1 justify-center"
            >
              {mutation.isPending ? 'Saving…' : 'Save'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

// ── Set Manager Modal ─────────────────────────────────────────────────────────

function SetManagerModal({ dept, onClose }) {
  const qc = useQueryClient();
  const [managerId, setManagerId] = useState(dept.headUserId ?? '');

  const { data } = useQuery({
    queryKey: ['managers'],
    queryFn: () => teamsApi.getManagers().then((r) => r.data),
  });
  const managers = data?.managers ?? [];

  const mutation = useMutation({
    mutationFn: () => teamsApi.setManager(dept.id, managerId || null),
    onSuccess: () => {
      toast.success('Manager updated.');
      qc.invalidateQueries({ queryKey: ['teams'] });
      onClose();
    },
    onError: (err) => toast.error(err.response?.data?.error || 'Failed to update manager.'),
  });

  return (
    <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
      <div className="bg-white rounded-xl shadow-xl w-full max-w-sm">
        <div className="flex items-center justify-between p-5 border-b border-slate-100">
          <div>
            <h3 className="font-bold text-slate-800">Set Manager</h3>
            <p className="text-xs text-slate-400 mt-0.5">{dept.name}</p>
          </div>
          <button onClick={onClose} className="text-slate-400 hover:text-slate-600"><X size={18} /></button>
        </div>
        <div className="p-5 space-y-4">
          <div>
            <label className="label">Department Manager</label>
            <select
              value={managerId}
              onChange={(e) => setManagerId(e.target.value)}
              className="input"
            >
              <option value="">— None —</option>
              {managers.map((m) => (
                <option key={m.id} value={m.id}>{m.name}</option>
              ))}
            </select>
            {managers.length === 0 && (
              <p className="text-xs text-slate-400 mt-1">No Team Leader users found. Create one in Admin → Users first.</p>
            )}
          </div>
          <div className="flex gap-3">
            <button onClick={onClose} className="btn-secondary flex-1 justify-center">Cancel</button>
            <button
              onClick={() => mutation.mutate()}
              disabled={mutation.isPending}
              className="btn-primary flex-1 justify-center"
            >
              {mutation.isPending ? 'Saving…' : 'Save'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

// ── Department Card ───────────────────────────────────────────────────────────

function DeptCard({ dept, allDepartments }) {
  const [showSetManager, setShowSetManager] = useState(false);
  const [movingUser, setMovingUser] = useState(null);

  const members = dept.users ?? [];

  return (
    <>
      {showSetManager && (
        <SetManagerModal dept={dept} onClose={() => setShowSetManager(false)} />
      )}
      {movingUser && (
        <MoveModal user={movingUser} departments={allDepartments} onClose={() => setMovingUser(null)} />
      )}

      <div className="card flex flex-col gap-3">
        {/* Card header */}
        <div className="flex items-start justify-between gap-3">
          <div>
            <h3 className="font-bold text-slate-800">{dept.name}</h3>
            <p className="text-xs text-slate-400 mt-0.5">
              {members.length} member{members.length !== 1 ? 's' : ''}
            </p>
          </div>
        </div>

        {/* Manager row */}
        <div className="flex items-center gap-2 px-3 py-2 bg-slate-50 rounded-lg">
          <div className="w-6 h-6 rounded-full bg-brand-100 flex items-center justify-center shrink-0">
            <span className="text-xs font-bold text-brand-700">
              {dept.headUser ? initials(dept.headUser.name) : '?'}
            </span>
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-xs font-semibold text-slate-500 leading-none mb-0.5">MANAGER</p>
            <p className="text-sm font-medium text-slate-800 truncate">
              {dept.headUser?.name ?? <span className="text-slate-300 italic font-normal">Unassigned</span>}
            </p>
          </div>
          <button
            onClick={() => setShowSetManager(true)}
            className="p-1.5 text-slate-400 hover:text-brand-700 hover:bg-brand-50 rounded-lg transition-colors"
            title="Change manager"
          >
            <Edit2 size={13} />
          </button>
        </div>

        {/* Member list */}
        <div className="divide-y divide-slate-50">
          {members.map((u) => (
            <div key={u.id} className="flex items-center gap-2.5 py-2">
              <div className="w-7 h-7 rounded-full bg-slate-100 flex items-center justify-center shrink-0">
                <span className="text-xs font-bold text-slate-500">{initials(u.name)}</span>
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium text-slate-800 truncate">{u.name}</p>
                <span className={`inline-block text-xs px-1.5 py-0.5 rounded font-semibold ${ROLE_BADGE_COLORS[u.role] ?? 'bg-slate-100 text-slate-600'}`}>
                  {ROLE_LABELS[u.role] ?? u.role}
                </span>
              </div>
              <button
                onClick={() => setMovingUser(u)}
                className="p-1.5 text-slate-300 hover:text-brand-700 hover:bg-brand-50 rounded-lg transition-colors"
                title="Move to another department"
              >
                <ArrowRight size={14} />
              </button>
            </div>
          ))}
          {members.length === 0 && (
            <p className="text-xs text-slate-400 py-3 text-center italic">No members assigned</p>
          )}
        </div>
      </div>
    </>
  );
}

// ── Main Page ─────────────────────────────────────────────────────────────────

export default function Teams() {
  const [movingUnassigned, setMovingUnassigned] = useState(null);

  const { data, isLoading } = useQuery({
    queryKey: ['teams'],
    queryFn: () => teamsApi.getAll().then((r) => r.data),
  });

  const departments = data?.departments ?? [];
  const unassigned = data?.unassigned ?? [];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-black text-navy-900">Team Management</h1>
        <p className="text-sm text-slate-400 mt-0.5">
          Assign employees to departments and set department managers
        </p>
      </div>

      {isLoading ? (
        <p className="text-center text-slate-400 py-10">Loading…</p>
      ) : (
        <>
          {/* Department cards grid */}
          <div className="grid lg:grid-cols-2 xl:grid-cols-3 gap-4">
            {departments.map((d) => (
              <DeptCard key={d.id} dept={d} allDepartments={departments} />
            ))}
          </div>

          {/* Unassigned employees */}
          {unassigned.length > 0 && (
            <div className="card">
              <div className="flex items-center gap-2 mb-3">
                <Users size={16} className="text-slate-400" />
                <p className="font-bold text-slate-700">
                  Unassigned ({unassigned.length})
                </p>
              </div>
              <div className="divide-y divide-slate-50">
                {unassigned.map((u) => (
                  <div key={u.id} className="flex items-center gap-2.5 py-2">
                    <div className="w-7 h-7 rounded-full bg-slate-100 flex items-center justify-center shrink-0">
                      <span className="text-xs font-bold text-slate-500">{initials(u.name)}</span>
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-slate-800 truncate">{u.name}</p>
                      <p className="text-xs text-slate-400">{u.email}</p>
                    </div>
                    <button
                      onClick={() => setMovingUnassigned(u)}
                      className="btn-secondary text-xs gap-1.5 py-1 px-2.5"
                    >
                      <UserPlus size={12} />
                      Assign
                    </button>
                  </div>
                ))}
              </div>

              {movingUnassigned && (
                <MoveModal
                  user={movingUnassigned}
                  departments={departments}
                  onClose={() => setMovingUnassigned(null)}
                />
              )}
            </div>
          )}

          {departments.length === 0 && (
            <div className="card text-center py-10">
              <p className="text-slate-400 text-sm">No departments found. Create departments in Admin first.</p>
            </div>
          )}
        </>
      )}
    </div>
  );
}
