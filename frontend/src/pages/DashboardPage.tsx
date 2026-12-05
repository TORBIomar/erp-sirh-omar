import { useEffect, useState } from 'react';
import { Users, Building2, Banknote, CalendarClock, UserCheck, Briefcase } from 'lucide-react';
import api from '../services/api';
import type { DashboardSummary } from '../types/sirh';

export default function DashboardPage() {
  const [data, setData] = useState<DashboardSummary | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api
      .get<DashboardSummary>('/reporting/dashboard')
      .then((res) => setData(res.data))
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return <div className="text-sm text-slate-500">Chargement des indicateurs RH...</div>;
  }

  if (!data) {
    return <div className="text-sm text-rose-600">Impossible de charger le tableau de bord.</div>;
  }

  const kpis = [
    {
      label: 'Effectif actif',
      value: `${data.activeEmployees} / ${data.totalEmployees}`,
      icon: Users,
      color: 'bg-indigo-50 text-indigo-600',
    },
    {
      label: 'Masse salariale nette (mois)',
      value: `${Number(data.currentMonthNetPayroll).toLocaleString('fr-MA', { minimumFractionDigits: 2 })} MAD`,
      icon: Banknote,
      color: 'bg-emerald-50 text-emerald-600',
    },
    {
      label: 'Départements',
      value: data.totalDepartments,
      icon: Building2,
      color: 'bg-sky-50 text-sky-600',
    },
    {
      label: 'Congés en attente',
      value: data.pendingLeaveRequests,
      icon: CalendarClock,
      color: 'bg-amber-50 text-amber-600',
    },
    {
      label: 'Présences du jour',
      value: data.todayAttendances,
      icon: UserCheck,
      color: 'bg-teal-50 text-teal-600',
    },
    {
      label: 'Offres publiées',
      value: data.openJobOffers,
      icon: Briefcase,
      color: 'bg-purple-50 text-purple-600',
    },
  ];

  return (
    <div className="space-y-8">
      <div>
        <h2 className="text-2xl font-bold text-slate-900">Tableau de bord RH</h2>
        <p className="text-sm text-slate-500 mt-1">Vue synthétique en temps réel de l'entreprise</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        {kpis.map(({ label, value, icon: Icon, color }) => (
          <div key={label} className="bg-white p-6 rounded-xl border border-slate-200 shadow-xs flex items-center gap-4">
            <div className={`p-3 rounded-xl ${color}`}>
              <Icon className="w-6 h-6" />
            </div>
            <div>
              <p className="text-xs font-medium text-slate-500 uppercase tracking-wider">{label}</p>
              <p className="text-xl font-bold text-slate-900 mt-1">{value}</p>
            </div>
          </div>
        ))}
      </div>

      <div className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200">
          <h3 className="text-base font-semibold text-slate-900">Répartition des effectifs par département</h3>
        </div>
        <table className="w-full text-left text-sm">
          <thead className="bg-slate-50 text-slate-500 border-b border-slate-200">
            <tr>
              <th className="px-6 py-3 font-medium">Code</th>
              <th className="px-6 py-3 font-medium">Département</th>
              <th className="px-6 py-3 font-medium text-right">Employés</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200">
            {data.headcountByDepartment.map((dept) => (
              <tr key={dept.departmentCode} className="hover:bg-slate-50">
                <td className="px-6 py-3.5 font-mono text-xs font-semibold text-indigo-600">{dept.departmentCode}</td>
                <td className="px-6 py-3.5 font-medium text-slate-800">{dept.departmentName}</td>
                <td className="px-6 py-3.5 text-right font-semibold text-slate-900">{dept.employeeCount}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}