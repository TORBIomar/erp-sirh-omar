import { useEffect, useState, type FormEvent } from 'react';
import { GraduationCap, Plus } from 'lucide-react';
import api from '../services/api';
import { useAuth } from '../contexts/AuthContext';
import type { Training } from '../types/sirh';

export default function TrainingsPage() {
  const { hasAnyRole } = useAuth();
  const canManage = hasAnyRole('ROLE_ADMIN', 'ROLE_HR_DIRECTOR', 'ROLE_HR_MANAGER');

  const [trainings, setTrainings] = useState<Training[]>([]);
  const [title, setTitle] = useState('');
  const [trainer, setTrainer] = useState('');
  const [category, setCategory] = useState('Technique');
  const [startDate, setStartDate] = useState(new Date().toISOString().slice(0, 10));
  const [endDate, setEndDate] = useState(new Date().toISOString().slice(0, 10));

  const loadTrainings = async () => {
    const res = await api.get<Training[]>('/trainings');
    setTrainings(res.data);
  };

  useEffect(() => {
    loadTrainings();
  }, []);

  const handleCreate = async (e: FormEvent) => {
    e.preventDefault();
    await api.post('/trainings', {
      title,
      trainer,
      category,
      startDate,
      endDate,
      maxParticipants: 20,
    });
    setTitle('');
    setTrainer('');
    await loadTrainings();
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-slate-900">Catalogue des Formations</h2>
        <p className="text-sm text-slate-500 mt-1">Plan de développement des compétences et sessions internes</p>
      </div>

      {canManage && (
        <form onSubmit={handleCreate} className="bg-white p-6 rounded-xl border border-slate-200 shadow-xs space-y-4">
          <div className="flex items-center gap-2 font-semibold text-slate-900">
            <GraduationCap className="w-5 h-5 text-indigo-600" />
            <h3>Planifier une session de formation</h3>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-5 gap-4">
            <div className="md:col-span-2">
              <label className="block text-xs font-medium text-slate-600 mb-1">Intitulé *</label>
              <input
                required
                placeholder="ex: Architecture Microservices Spring Boot"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">Formateur</label>
              <input
                placeholder="Cabinet / Interne"
                value={trainer}
                onChange={(e) => setTrainer(e.target.value)}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">Début *</label>
              <input
                type="date"
                required
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">Fin *</label>
              <input
                type="date"
                required
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
              />
            </div>
          </div>
          <div className="flex justify-end">
            <button
              type="submit"
              className="flex items-center gap-2 px-5 py-2 bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold rounded-lg cursor-pointer"
            >
              <Plus className="w-4 h-4" /> Ajouter au catalogue
            </button>
          </div>
        </form>
      )}

      <div className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
        <table className="w-full text-left text-sm">
          <thead className="bg-slate-50 text-slate-500 border-b border-slate-200">
            <tr>
              <th className="px-6 py-3 font-medium">Formation</th>
              <th className="px-6 py-3 font-medium">Catégorie</th>
              <th className="px-6 py-3 font-medium">Formateur</th>
              <th className="px-6 py-3 font-medium">Dates</th>
              <th className="px-6 py-3 font-medium">Statut</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200">
            {trainings.map((t) => (
              <tr key={t.id} className="hover:bg-slate-50">
                <td className="px-6 py-3.5 font-medium text-slate-900">{t.title}</td>
                <td className="px-6 py-3.5 text-slate-600">{t.category || '—'}</td>
                <td className="px-6 py-3.5 text-slate-600">{t.trainer || '—'}</td>
                <td className="px-6 py-3.5 text-slate-600">
                  {t.startDate} → {t.endDate}
                </td>
                <td className="px-6 py-3.5 font-semibold text-indigo-600">{t.status}</td>
              </tr>
            ))}
            {trainings.length === 0 && (
              <tr>
                <td colSpan={5} className="px-6 py-6 text-center text-slate-400">
                  Aucune formation planifiée.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}