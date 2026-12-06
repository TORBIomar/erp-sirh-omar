import { useEffect, useState, type FormEvent } from 'react';
import { LogIn, LogOut, ClipboardEdit, X, Pencil } from 'lucide-react';
import api from '../services/api';
import { useAuth } from '../contexts/AuthContext';
import type { Attendance, AttendanceStatus, Employee } from '../types/sirh';

const statusLabels: Record<AttendanceStatus, string> = {
  PRESENT: 'Présent',
  LATE: 'En retard',
  REMOTE: 'Télétravail',
  ON_LEAVE: 'En congé',
  ABSENT: 'Absent',
};

const attBadge: Record<AttendanceStatus, string> = {
  PRESENT: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  LATE: 'bg-amber-50 text-amber-700 border-amber-200',
  REMOTE: 'bg-sky-50 text-sky-700 border-sky-200',
  ON_LEAVE: 'bg-purple-50 text-purple-700 border-purple-200',
  ABSENT: 'bg-rose-50 text-rose-700 border-rose-200',
};

export default function AttendancesPage() {
  const { user, hasAnyRole } = useAuth();
  const canViewAll = hasAnyRole('ROLE_ADMIN', 'ROLE_HR_DIRECTOR', 'ROLE_HR_MANAGER', 'ROLE_MANAGER');
  const canRecordManual = hasAnyRole('ROLE_ADMIN', 'ROLE_HR_DIRECTOR', 'ROLE_HR_MANAGER');

  const [employees, setEmployees] = useState<Employee[]>([]);
  const [selectedEmployeeId, setSelectedEmployeeId] = useState('');
  const [records, setRecords] = useState<Attendance[]>([]);
  const [selectedDate, setSelectedDate] = useState(new Date().toISOString().slice(0, 10));
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');

  // Saisie / correction manuelle RH
  const [showManual, setShowManual] = useState(false);
  const emptyManual = () => ({
    employeeId: selectedEmployeeId || '',
    workDate: selectedDate,
    checkIn: '09:00',
    checkOut: '17:00',
    status: 'PRESENT' as AttendanceStatus,
    note: '',
  });
  const [manual, setManual] = useState(emptyManual);

  const loadData = async () => {
    try {
      if (canViewAll) {
        const [res, empRes] = await Promise.all([
          api.get<Attendance[]>(`/attendances?date=${selectedDate}`),
          api.get<Employee[]>('/employees').catch(() => ({ data: [] as Employee[] })),
        ]);
        setRecords(res.data);
        setEmployees(empRes.data);
        if (empRes.data.length > 0 && !selectedEmployeeId) {
          const ownEmp = empRes.data.find((e) => e.workEmail === user?.email);
          setSelectedEmployeeId(String(ownEmp ? ownEmp.id : empRes.data[0].id));
        }
      } else {
        const res = await api.get<Attendance[]>('/attendances/me');
        setRecords(res.data);
      }
    } catch {
      setError('Impossible de charger les pointages.');
    }
  };

  useEffect(() => {
    loadData();
  }, [selectedDate]);

  const openManual = (record?: Attendance) => {
    setError('');
    setMessage('');
    setManual(
      record
        ? {
            employeeId: String(record.employeeId),
            workDate: record.workDate,
            checkIn: record.checkIn ? record.checkIn.slice(0, 5) : '',
            checkOut: record.checkOut ? record.checkOut.slice(0, 5) : '',
            status: record.status,
            note: record.note ?? '',
          }
        : emptyManual()
    );
    setShowManual(true);
  };

  const handleManualSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    setMessage('');
    if (manual.checkIn && manual.checkOut && manual.checkOut <= manual.checkIn) {
      setError('L’heure de sortie doit être postérieure à l’heure d’entrée.');
      return;
    }
    const noTimes = manual.status === 'ABSENT' || manual.status === 'ON_LEAVE';
    try {
      await api.post('/attendances/manual', {
        employeeId: Number(manual.employeeId),
        workDate: manual.workDate,
        checkIn: noTimes || !manual.checkIn ? null : manual.checkIn,
        checkOut: noTimes || !manual.checkOut ? null : manual.checkOut,
        status: manual.status,
        note: manual.note || null,
      });
      setShowManual(false);
      setMessage('Pointage enregistré manuellement.');
      if (manual.workDate !== selectedDate) {
        setSelectedDate(manual.workDate);
      } else {
        await loadData();
      }
    } catch (err: any) {
      setError(err.response?.data?.message || 'Erreur lors de la saisie manuelle.');
    }
  };

  const handleCheckIn = async (remote = false) => {
    setError('');
    setMessage('');
    try {
      const payload: Record<string, unknown> = remote ? { status: 'REMOTE', note: 'Télétravail' } : {};
      if (canViewAll && selectedEmployeeId) {
        payload.employeeId = Number(selectedEmployeeId);
      }
      await api.post('/attendances/check-in', payload);
      setMessage(remote ? 'Pointage télétravail enregistré.' : 'Pointage d’entrée enregistré.');
      await loadData();
    } catch (err: any) {
      setError(err.response?.data?.message || 'Erreur lors du pointage d’entrée.');
    }
  };

  const handleCheckOut = async () => {
    setError('');
    setMessage('');
    try {
      const payload: Record<string, unknown> = {};
      if (canViewAll && selectedEmployeeId) {
        payload.employeeId = Number(selectedEmployeeId);
      }
      await api.post('/attendances/check-out', payload);
      setMessage('Pointage de sortie enregistré.');
      await loadData();
    } catch (err: any) {
      setError(err.response?.data?.message || 'Erreur lors du pointage de sortie.');
    }
  };

  const todayStr = new Date().toISOString().slice(0, 10);
  const currentEmpRecord = records.find(
    (r) =>
      r.workDate === todayStr &&
      (!canViewAll || !selectedEmployeeId || String(r.employeeId) === selectedEmployeeId)
  );
  const hasCheckedInToday = Boolean(currentEmpRecord?.checkIn);
  const hasCheckedOutToday = Boolean(currentEmpRecord?.checkOut);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-slate-900">Suivi des Présences</h2>
          <p className="text-sm text-slate-500 mt-1">Pointage quotidien, télétravail et calcul automatique des heures</p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {canViewAll && (
            <select
              value={selectedEmployeeId}
              onChange={(e) => setSelectedEmployeeId(e.target.value)}
              className="px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white min-w-[210px]"
            >
              {employees.length === 0 && <option value="">Aucun employé créé</option>}
              {employees.map((emp) => (
                <option key={emp.id} value={emp.id}>
                  {emp.matricule} — {emp.firstName} {emp.lastName}
                </option>
              ))}
            </select>
          )}
          <button
            onClick={() => handleCheckIn(false)}
            disabled={hasCheckedInToday || (canViewAll && employees.length === 0)}
            className="flex items-center gap-2 px-4 py-2 bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white text-sm font-semibold rounded-lg cursor-pointer"
          >
            <LogIn className="w-4 h-4" /> Pointer Entrée
          </button>
          <button
            onClick={() => handleCheckIn(true)}
            disabled={hasCheckedInToday || (canViewAll && employees.length === 0)}
            className="flex items-center gap-2 px-4 py-2 bg-sky-600 hover:bg-sky-700 disabled:opacity-50 text-white text-sm font-semibold rounded-lg cursor-pointer"
          >
            <LogIn className="w-4 h-4" /> Télétravail
          </button>
          <button
            onClick={handleCheckOut}
            disabled={!hasCheckedInToday || hasCheckedOutToday}
            className="flex items-center gap-2 px-4 py-2 bg-slate-800 hover:bg-slate-900 disabled:opacity-50 text-white text-sm font-semibold rounded-lg cursor-pointer"
          >
            <LogOut className="w-4 h-4" /> Pointer Sortie
          </button>
          {canRecordManual && (
            <button
              onClick={() => (showManual ? setShowManual(false) : openManual())}
              className="flex items-center gap-2 px-4 py-2 border border-slate-300 text-slate-700 hover:bg-slate-50 text-sm font-semibold rounded-lg cursor-pointer"
            >
              {showManual ? <X className="w-4 h-4" /> : <ClipboardEdit className="w-4 h-4" />}
              {showManual ? 'Fermer' : 'Saisie manuelle'}
            </button>
          )}
        </div>
      </div>

      {message && <div className="p-3 rounded-lg bg-emerald-50 border border-emerald-200 text-sm text-emerald-700">{message}</div>}
      {error && <div className="p-3 rounded-lg bg-rose-50 border border-rose-200 text-sm text-rose-700">{error}</div>}

      {showManual && canRecordManual && (
        <form onSubmit={handleManualSubmit} className="bg-white p-6 rounded-xl border border-slate-200 shadow-xs space-y-4">
          <div className="flex items-center gap-2 font-semibold text-slate-900">
            <ClipboardEdit className="w-5 h-5 text-indigo-600" />
            <h3>Saisie / correction manuelle d'un pointage</h3>
          </div>
          <p className="text-xs text-slate-500">
            Si un pointage existe déjà pour cet employé à cette date, il sera remplacé.
          </p>
          <div className="grid grid-cols-1 md:grid-cols-6 gap-4">
            <div className="md:col-span-2">
              <label className="block text-xs font-medium text-slate-600 mb-1">Employé *</label>
              <select
                required
                value={manual.employeeId}
                onChange={(e) => setManual({ ...manual, employeeId: e.target.value })}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white"
              >
                <option value="">-- Sélectionner --</option>
                {employees.map((emp) => (
                  <option key={emp.id} value={emp.id}>
                    {emp.matricule} — {emp.firstName} {emp.lastName}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">Date *</label>
              <input
                type="date"
                required
                value={manual.workDate}
                onChange={(e) => setManual({ ...manual, workDate: e.target.value })}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">Statut</label>
              <select
                value={manual.status}
                onChange={(e) => setManual({ ...manual, status: e.target.value as AttendanceStatus })}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white"
              >
                {(Object.keys(statusLabels) as AttendanceStatus[]).map((st) => (
                  <option key={st} value={st}>
                    {statusLabels[st]}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">Entrée</label>
              <input
                type="time"
                value={manual.checkIn}
                disabled={manual.status === 'ABSENT' || manual.status === 'ON_LEAVE'}
                onChange={(e) => setManual({ ...manual, checkIn: e.target.value })}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm disabled:opacity-40"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">Sortie</label>
              <input
                type="time"
                value={manual.checkOut}
                disabled={manual.status === 'ABSENT' || manual.status === 'ON_LEAVE'}
                onChange={(e) => setManual({ ...manual, checkOut: e.target.value })}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm disabled:opacity-40"
              />
            </div>
            <div className="md:col-span-6">
              <label className="block text-xs font-medium text-slate-600 mb-1">Motif / note</label>
              <input
                placeholder="ex: Oubli de pointage, badge défectueux..."
                value={manual.note}
                onChange={(e) => setManual({ ...manual, note: e.target.value })}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
              />
            </div>
          </div>
          <div className="flex justify-end">
            <button
              type="submit"
              className="px-5 py-2 bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold rounded-lg cursor-pointer"
            >
              Enregistrer le pointage
            </button>
          </div>
        </form>
      )}

      <div className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
        {canViewAll && (
          <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
            <span className="font-semibold text-slate-900">Feuille de présence du jour</span>
            <input
              type="date"
              value={selectedDate}
              onChange={(e) => setSelectedDate(e.target.value)}
              className="px-3 py-1.5 border border-slate-300 rounded-lg text-sm"
            />
          </div>
        )}

        <table className="w-full text-left text-sm">
          <thead className="bg-slate-50 text-slate-500 border-b border-slate-200">
            <tr>
              <th className="px-6 py-3 font-medium">Employé</th>
              <th className="px-6 py-3 font-medium">Date</th>
              <th className="px-6 py-3 font-medium">Entrée</th>
              <th className="px-6 py-3 font-medium">Sortie</th>
              <th className="px-6 py-3 font-medium">Heures travaillées</th>
              <th className="px-6 py-3 font-medium">Statut</th>
              {canRecordManual && <th className="px-6 py-3 font-medium text-right">Corriger</th>}
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200">
            {records.map((a) => (
              <tr key={a.id} className="hover:bg-slate-50">
                <td className="px-6 py-3.5 font-medium text-slate-900">{a.employeeFullName}</td>
                <td className="px-6 py-3.5 text-slate-600">{a.workDate}</td>
                <td className="px-6 py-3.5 font-mono text-xs">{a.checkIn || '—'}</td>
                <td className="px-6 py-3.5 font-mono text-xs">{a.checkOut || '—'}</td>
                <td className="px-6 py-3.5 font-semibold text-slate-800">{a.workedHours} h</td>
                <td className="px-6 py-3.5">
                  <span className={`px-2.5 py-0.5 text-xs font-semibold rounded-full border ${attBadge[a.status]}`}>
                    {statusLabels[a.status] ?? a.status}
                  </span>
                  {a.note && <div className="text-xs text-slate-500 mt-1">{a.note}</div>}
                </td>
                {canRecordManual && (
                  <td className="px-6 py-3.5 text-right">
                    <button
                      onClick={() => openManual(a)}
                      className="text-slate-500 hover:text-indigo-600 p-1 cursor-pointer"
                      title="Corriger ce pointage"
                    >
                      <Pencil className="w-4 h-4" />
                    </button>
                  </td>
                )}
              </tr>
            ))}
            {records.length === 0 && (
              <tr>
                <td colSpan={canRecordManual ? 7 : 6} className="px-6 py-6 text-center text-slate-400">
                  Aucun pointage enregistré pour cette date.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}