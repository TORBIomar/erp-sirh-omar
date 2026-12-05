import { useEffect, useState, type FormEvent } from 'react';
import { Briefcase, Plus, Users } from 'lucide-react';
import api from '../services/api';
import { useAuth } from '../contexts/AuthContext';
import type { ContractType, JobApplication, JobOffer } from '../types/sirh';

export default function RecruitmentPage() {
  const { hasAnyRole } = useAuth();
  const canManage = hasAnyRole('ROLE_ADMIN', 'ROLE_HR_DIRECTOR', 'ROLE_HR_MANAGER');

  const [offers, setOffers] = useState<JobOffer[]>([]);
  const [selectedOfferId, setSelectedOfferId] = useState<number | null>(null);
  const [applications, setApplications] = useState<JobApplication[]>([]);
  const [error, setError] = useState('');

  // Nouvelle offre
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [contractType, setContractType] = useState<ContractType>('CDI');
  const [location, setLocation] = useState('Rabat');
  const [salaryRange, setSalaryRange] = useState('10 000 - 14 000 MAD');

  const loadOffers = async () => {
    try {
      const res = await api.get<JobOffer[]>('/recruitment/offers');
      setOffers(res.data);
    } catch {
      setError('Impossible de charger les offres d’emploi.');
    }
  };

  useEffect(() => {
    loadOffers();
  }, []);

  const handleCreateOffer = async (e: FormEvent) => {
    e.preventDefault();
    try {
      await api.post('/recruitment/offers', {
        title,
        description,
        contractType,
        location,
        salaryRange,
        status: 'PUBLISHED',
      });
      setTitle('');
      setDescription('');
      await loadOffers();
    } catch (err: any) {
      setError(err.response?.data?.message || 'Erreur lors de la publication.');
    }
  };

  const viewApplications = async (offerId: number) => {
    setSelectedOfferId(offerId);
    try {
      const res = await api.get<JobApplication[]>(`/recruitment/offers/${offerId}/applications`);
      setApplications(res.data);
    } catch {
      setApplications([]);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-slate-900">Recrutement & Candidatures</h2>
        <p className="text-sm text-slate-500 mt-1">Publication des offres d'emploi et suivi des candidats</p>
      </div>

      {error && <div className="p-3 rounded-lg bg-rose-50 border border-rose-200 text-sm text-rose-700">{error}</div>}

      {canManage && (
        <form onSubmit={handleCreateOffer} className="bg-white p-6 rounded-xl border border-slate-200 shadow-xs space-y-4">
          <div className="flex items-center gap-2 font-semibold text-slate-900">
            <Briefcase className="w-5 h-5 text-indigo-600" />
            <h3>Publier une offre d'emploi</h3>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <div className="md:col-span-2">
              <label className="block text-xs font-medium text-slate-600 mb-1">Titre du poste *</label>
              <input
                required
                placeholder="ex: Développeur Full-Stack Java / React"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">Contrat</label>
              <select
                value={contractType}
                onChange={(e) => setContractType(e.target.value as ContractType)}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white"
              >
                <option value="CDI">CDI</option>
                <option value="CDD">CDD</option>
                <option value="ANAPEC">ANAPEC</option>
                <option value="STAGE">STAGE</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">Ville</label>
              <input
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
              />
            </div>
            <div className="md:col-span-3">
              <label className="block text-xs font-medium text-slate-600 mb-1">Description *</label>
              <input
                required
                placeholder="Missions et profil recherché..."
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">Rémunération</label>
              <input
                value={salaryRange}
                onChange={(e) => setSalaryRange(e.target.value)}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
              />
            </div>
          </div>
          <div className="flex justify-end">
            <button
              type="submit"
              className="flex items-center gap-2 px-5 py-2 bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold rounded-lg cursor-pointer"
            >
              <Plus className="w-4 h-4" /> Publier l'offre
            </button>
          </div>
        </form>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {offers.map((offer) => (
          <div key={offer.id} className="bg-white p-6 rounded-xl border border-slate-200 shadow-xs flex flex-col justify-between gap-4">
            <div>
              <div className="flex items-center justify-between gap-2">
                <span className="px-2.5 py-0.5 text-xs font-semibold rounded-full bg-indigo-50 text-indigo-700">
                  {offer.contractType} · {offer.location || 'Maroc'}
                </span>
                <span className="text-xs font-semibold text-emerald-600">{offer.status}</span>
              </div>
              <h3 className="text-lg font-bold text-slate-900 mt-2">{offer.title}</h3>
              <p className="text-sm text-slate-600 mt-1">{offer.description}</p>
              {offer.salaryRange && <p className="text-xs font-medium text-slate-500 mt-2">Package : {offer.salaryRange}</p>}
            </div>

            {canManage && (
              <button
                onClick={() => viewApplications(offer.id)}
                className="self-start flex items-center gap-1.5 text-xs font-semibold text-indigo-600 hover:underline cursor-pointer"
              >
                <Users className="w-4 h-4" /> Voir les candidatures
              </button>
            )}
          </div>
        ))}
      </div>

      {selectedOfferId && (
        <div className="bg-white rounded-xl border border-slate-200 p-6">
          <h3 className="font-semibold text-slate-900 mb-4">Candidatures reçues (Offre #{selectedOfferId})</h3>
          {applications.length === 0 ? (
            <p className="text-sm text-slate-400">Aucune candidature reçue pour cette offre.</p>
          ) : (
            <ul className="divide-y divide-slate-200 text-sm">
              {applications.map((a) => (
                <li key={a.id} className="py-3 flex justify-between">
                  <div>
                    <span className="font-medium text-slate-900">{a.candidateFullName}</span> —{' '}
                    <span className="text-slate-500">{a.candidateEmail}</span>
                  </div>
                  <span className="font-semibold text-indigo-600">{a.status}</span>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </div>
  );
}