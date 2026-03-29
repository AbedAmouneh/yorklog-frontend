import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { useAuth, isManager } from '../../lib/auth.jsx';
import { reportsApi, timesheetsApi } from '../../lib/api.js';
import { format, startOfMonth, endOfMonth } from 'date-fns';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  Cell,
} from 'recharts';
import { Clock, Users, TrendingUp, CheckCircle, Plus, AlertCircle } from 'lucide-react';

function StatCard({ icon: Icon, label, value, sub, color = 'brand' }) {
  const colors = {
    brand: 'bg-brand-50 text-brand-700',
    green: 'bg-green-50 text-green-700',
    amber: 'bg-amber-50 text-amber-700',
    slate: 'bg-slate-100 text-slate-600',
  };
  return (
    <div className="card flex items-start gap-4">
      <div className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${colors[color]}`}>
        <Icon size={20} />
      </div>
      <div>
        <p className="text-2xl font-black text-navy-900">{value}</p>
        <p className="text-xs font-semibold text-slate-500 mt-0.5">{label}</p>
        {sub && <p className="text-xs text-slate-400 mt-0.5">{sub}</p>}
      </div>
    </div>
  );
}

function fmtHours(mins) {
  if (!mins && mins !== 0) return '—';
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  return m > 0 ? `${h}h ${m}m` : `${h}h`;
}

// Employee dashboard
function EmployeeDashboard() {
  const now = new Date();
  const year = now.getFullYear();
  const month = now.getMonth() + 1;

  const { data: cal } = useQuery({
    queryKey: ['calendar', year, month],
    queryFn: () => timesheetsApi.getCalendar(year, month).then((r) => r.data),
  });

  const { data: recentData } = useQuery({
    queryKey: ['my-entries', 'recent'],
    queryFn: () =>
      timesheetsApi.getMyEntries({ limit: 5, page: 1 }).then((r) => r.data),
  });

  const calData = cal?.calendar ?? {};
  const totalMins = Object.values(calData).reduce((a, b) => a + b, 0);
  const daysLogged = Object.keys(calData).length;

  // Chart data: last 7 days with entries
  const chartData = Object.entries(calData)
    .sort((a, b) => a[0].localeCompare(b[0]))
    .slice(-10)
    .map(([day, mins]) => ({
      day: format(new Date(day), 'd MMM'),
      hours: +(mins / 60).toFixed(1),
    }));

  const todayKey = format(now, 'yyyy-MM-dd');
  const loggedToday = todayKey in calData;

  return (
    <div className="space-y-6">
      {!loggedToday && (
        <div className="flex items-center gap-3 bg-amber-50 border border-amber-200 rounded-xl px-5 py-4">
          <AlertCircle size={18} className="text-amber-600 shrink-0" />
          <p className="text-sm text-amber-800 font-medium">
            You haven't logged hours today.{' '}
            <Link to="/log-hours" className="underline font-bold">
              Log now →
            </Link>
          </p>
        </div>
      )}

      {/* Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          icon={Clock}
          label={`Hours this month`}
          value={fmtHours(totalMins)}
          sub={format(now, 'MMMM yyyy')}
          color="brand"
        />
        <StatCard
          icon={CheckCircle}
          label="Days logged"
          value={daysLogged}
          sub="this month"
          color="green"
        />
        <StatCard
          icon={TrendingUp}
          label="Avg per day"
          value={daysLogged > 0 ? fmtHours(Math.round(totalMins / daysLogged)) : '—'}
          sub="when logged"
          color="slate"
        />
        <StatCard
          icon={Plus}
          label="Today"
          value={loggedToday ? fmtHours(calData[todayKey]) : 'Not logged'}
          color={loggedToday ? 'green' : 'amber'}
        />
      </div>

      {/* Chart */}
      {chartData.length > 0 && (
        <div className="card">
          <p className="card-title">Daily Hours — Last Entries</p>
          <ResponsiveContainer width="100%" height={180}>
            <BarChart data={chartData} barSize={28}>
              <XAxis dataKey="day" tick={{ fontSize: 11, fill: '#94a3b8' }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fontSize: 11, fill: '#94a3b8' }} axisLine={false} tickLine={false} width={28} />
              <Tooltip
                contentStyle={{ borderRadius: 8, fontSize: 12, border: '1px solid #e2e8f0' }}
                formatter={(v) => [`${v}h`, 'Hours']}
              />
              <Bar dataKey="hours" radius={[4, 4, 0, 0]}>
                {chartData.map((_, i) => (
                  <Cell key={i} fill={i === chartData.length - 1 ? '#0e7490' : '#bae6fd'} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      )}

      {/* Recent entries */}
      <div className="card">
        <div className="flex items-center justify-between mb-4">
          <p className="card-title mb-0">Recent Entries</p>
          <Link to="/history" className="text-xs text-brand-700 font-semibold hover:underline">
            View all →
          </Link>
        </div>
        {recentData?.entries?.length === 0 ? (
          <p className="text-slate-400 text-sm text-center py-6">No entries yet.</p>
        ) : (
          <div className="divide-y divide-slate-100">
            {recentData?.entries?.map((e) => (
              <div key={e.id} className="py-3 flex items-center gap-3">
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-semibold text-slate-800 truncate">{e.project?.name}</p>
                  <p className="text-xs text-slate-400 truncate">{e.taskType?.name} · {e.taskSummary}</p>
                </div>
                <div className="text-right shrink-0">
                  <p className="text-sm font-bold text-navy-900">{fmtHours(e.totalMinutes)}</p>
                  <p className="text-xs text-slate-400">{format(new Date(e.date), 'd MMM')}</p>
                </div>
                <span className={`badge ${
                  e.status === 'approved' ? 'badge-green' :
                  e.status === 'pending_edit' ? 'badge-amber' :
                  e.status === 'rejected' ? 'badge-red' : 'badge-slate'
                }`}>
                  {e.status.replace('_', ' ')}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

// Manager dashboard
function ManagerDashboard() {
  const now = new Date();
  const monthStart = format(startOfMonth(now), 'yyyy-MM-dd');
  const monthEnd = format(endOfMonth(now), 'yyyy-MM-dd');

  const { data: summaryData } = useQuery({
    queryKey: ['report-summary', monthStart, monthEnd],
    queryFn: () =>
      reportsApi.summary({ startDate: monthStart, endDate: monthEnd }).then((r) => r.data),
  });

  const { data: byEmpData } = useQuery({
    queryKey: ['report-by-employee', monthStart, monthEnd],
    queryFn: () =>
      reportsApi.byEmployee({ startDate: monthStart, endDate: monthEnd }).then((r) => r.data),
  });

  const { data: whoToday } = useQuery({
    queryKey: ['who-logged-today'],
    queryFn: () => reportsApi.whoLoggedToday().then((r) => r.data),
    refetchInterval: 60_000,
  });

  const summary = summaryData?.summary ?? {};
  const employees = byEmpData?.employees ?? [];
  const topEmployees = [...employees].sort((a, b) => b.totalMinutes - a.totalMinutes).slice(0, 8);

  const chartData = topEmployees.map((e) => ({
    name: e.name.split(' ')[0],
    hours: +(e.totalMinutes / 60).toFixed(1),
  }));

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard icon={Clock} label="Total hours this month" value={fmtHours(summary.totalMinutes)} color="brand" />
        <StatCard icon={Users} label="Active employees" value={summary.activeEmployees ?? '—'} color="slate" />
        <StatCard icon={CheckCircle} label="Logged today" value={whoToday?.loggedCount ?? '—'} sub={`of ${whoToday?.totalCount ?? '?'} employees`} color="green" />
        <StatCard icon={TrendingUp} label="Avg per employee" value={fmtHours(summary.avgMinutesPerEmployee)} sub="this month" color="amber" />
      </div>

      {chartData.length > 0 && (
        <div className="card">
          <p className="card-title">Hours by Employee — {format(now, 'MMMM yyyy')}</p>
          <ResponsiveContainer width="100%" height={220}>
            <BarChart data={chartData} barSize={28}>
              <XAxis dataKey="name" tick={{ fontSize: 11, fill: '#94a3b8' }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fontSize: 11, fill: '#94a3b8' }} axisLine={false} tickLine={false} width={28} />
              <Tooltip
                contentStyle={{ borderRadius: 8, fontSize: 12, border: '1px solid #e2e8f0' }}
                formatter={(v) => [`${v}h`, 'Hours']}
              />
              <Bar dataKey="hours" fill="#0e7490" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      )}

      {/* Who hasn't logged today */}
      {whoToday && whoToday.notLogged?.length > 0 && (
        <div className="card">
          <p className="card-title">Hasn't Logged Today</p>
          <div className="flex flex-wrap gap-2">
            {whoToday.notLogged.map((u) => (
              <span key={u.id} className="badge badge-amber">{u.name}</span>
            ))}
          </div>
        </div>
      )}

      {/* Employee table */}
      <div className="card overflow-x-auto">
        <div className="flex items-center justify-between mb-4">
          <p className="card-title mb-0">Employee Hours — {format(now, 'MMMM yyyy')}</p>
          <Link to="/reports" className="text-xs text-brand-700 font-semibold hover:underline">
            Full report →
          </Link>
        </div>
        <table className="w-full text-sm">
          <thead>
            <tr className="text-left text-xs text-slate-400 border-b border-slate-100">
              <th className="pb-2 font-semibold">Employee</th>
              <th className="pb-2 font-semibold">Department</th>
              <th className="pb-2 font-semibold text-right">Total Hours</th>
              <th className="pb-2 font-semibold text-right">Entries</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-50">
            {employees.map((e) => (
              <tr key={e.userId} className="hover:bg-slate-50">
                <td className="py-2.5 font-medium text-slate-800">{e.name}</td>
                <td className="py-2.5 text-slate-400">{e.department}</td>
                <td className="py-2.5 text-right font-bold text-navy-900">{fmtHours(e.totalMinutes)}</td>
                <td className="py-2.5 text-right text-slate-400">{e.entryCount}</td>
              </tr>
            ))}
          </tbody>
        </table>
        {employees.length === 0 && (
          <p className="text-center text-slate-400 text-sm py-6">No data for this month yet.</p>
        )}
      </div>
    </div>
  );
}

export default function Dashboard() {
  const { user } = useAuth();
  const managerView = isManager(user);

  return (
    <div>
      <div className="mb-6">
        <h1 className="text-xl font-black text-navy-900">
          {managerView ? 'Team Dashboard' : 'My Dashboard'}
        </h1>
        <p className="text-sm text-slate-400 mt-0.5">
          {managerView ? "Overview of your team's logged hours" : 'Track your daily work hours'}
        </p>
      </div>
      {managerView ? <ManagerDashboard /> : <EmployeeDashboard />}
    </div>
  );
}
