import { useEffect, useState, type FormEvent } from 'react';
import { Briefcase, Plus, Send, Users, UserPlus, X, Save } from 'lucide-react';
import api from '../services/api';
import { useAuth } from '../contexts/AuthContext';
import type {
  ApplicationStatus,
  ContractType,
  Department,
  JobApplication,
  JobOffer,
  JobOfferStatus,
  Position,
} from '../types/sirh';

const offerBadge: Record<JobOfferStatus, string> = {
  DRAFT: 'bg-amber-50 text-amber-700 border-amber-200',
  PUBLISHED: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  CLOSED: 'bg-slate-100 text-slate-600 border-slate-200',
};

const offerLabel: Record<JobOfferStatus, string> = {
  DRAFT: 'Brouillon',
  PUBLISHED: 'Publiée',
  CLOSED: 'Clôturée',
};

const applicationStatuses: { value: ApplicationStatus; label: string }[] = [
  { value: 'NEW', label: 'Nouvelle' },
  { value: 'SCREENING', label: 'Présélection' },
  { value: 'INTERVIEW', label: 'Entretien' },
  { value: 'OFFER', label: 'Proposition' },
  { value: 'HIRED', label: 'Embauché' },
  { value: 'REJECTED', label: 'Refusée' },
];

const appBadge: Record<ApplicationStatus, string> = {
  NEW: 'bg-sky-50 text-sky-700 border-sky-200',
  SCREENING: 'bg-indigo-50 text-indigo-700 border-indigo-200',
  INTERVIEW: 'bg-purple-50 text-purple-700 border-purple-200',
  OFFER: 'bg-amber-50 text-amber-700 border-amber-200',
  HIRED: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  REJECTED: 'bg-rose-50 text-rose-700 border-rose-200',
};

interface AppDraft {
  status: ApplicationStatus;
  interviewDate: string;
  rating: string;
  recruiterNotes: string;
}

const toDraft = (a: JobApplication): AppDraft => ({
  status: a.status,
  interviewDate: a.interviewDate ? a.interviewDate.slice(0, 16) : '',
  rating: a.rating ? String(a.rating) : '',
  recruiterNotes: a.recruiterNotes ?? '',
});

const emptyCandidate = {
  firstName: '',
  lastName: '',
  email: '',
  phone: '',
  cvUrl: '',
  linkedinUrl: '',
  skills: '',
};

const inputCls = 'w-full px-3 py-2 border border-slate-300 rounded-lg text-sm';

export default function RecruitmentPage() {
  const { hasAnyRole } = useAuth();
  const canManage = hasAnyRole('ROLE_ADMIN', 'ROLE_HR_DIRECTOR', 'ROLE_HR_MANAGER');
  const canHandleApplications = hasAnyRole('ROLE_ADMIN', 'ROLE_HR_DIRECTOR', 'ROLE_HR_MANAGER', 'ROLE_MANAGER');

  const [offers, setOffers] = useState<JobOffer[]>([]);
  const [departments, setDepartments] = useState<Department[]>([]);
  const [positions, setPositions] = useState<Position[]>([]);
  const [statusFilter, setStatusFilter] = useState<'' | JobOfferStatus>('');
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');

  // Nouvelle offre
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [requirements, setRequirements] = useState('');
  const [contractType, setContractType] = useState<ContractType>('CDI');
  const [location, setLocation] = useState('Rabat');
  const [salaryRange, setSalaryRange] = useState('');
  const [departmentId, setDepartmentId] = useState('');
  const [positionId, setPositionId] = useState('');
  const [closingDate, setClosingDate] = useState('');

  // Candidatures
  const [selectedOffer, setSelectedOffer] = useState<JobOffer | null>(null);
  const [applications, setApplications] = useState<JobApplication[]>([]);
  const [drafts, setDrafts] = useState<Record<number, AppDraft>>({});
  const [savingId, setSavingId] = useState<number | null>(null);
  const [showCandidateForm, setShowCandidateForm] = useState(false);
  const [candidate, setCandidate] = useState(emptyCandidate);

  const loadOffers = async () => {
    try {
      const res = await api.get<JobOffer[]>('/recruitment/offers', {
        params: statusFilter ? { status: statusFilter } : undefined,
      });
      setOffers(res.data);
    } catch {
      setError('Impossible de charger les offres d’emploi.');
    }
  };

  useEffect(() => {
    loadOffers();
  }, [statusFilter]);

  useEffect(() => {
    if (!canManage) return;
    api.get<Department[]>('/departments').then((r) => setDepartments(r.data)).catch(() => {});
    api.get<Position[]>('/positions').then((r) => setPositions(r.data)).catch(() => {});
  }, []);

  const flash = (text: string) => {
    setError('');
    setMessage(text);
  };

  const handleCreateOffer = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError('');
    setMessage('');
    const submitter = (e.nativeEvent as SubmitEvent).submitter as HTMLButtonElement | null;
    const status: JobOfferStatus = submitter?.value === 'DRAFT' ? 'DRAFT' : 'PUBLISHED';
    try {
      await api.post('/recruitment/offers', {
        title,
        description,
        requirements: requirements || null,
        contractType,
        location: location || null,
        salaryRange: salaryRange || null,
        departmentId: departmentId ? Number(departmentId) : null,
        positionId: positionId ? Number(positionId) : null,
        closingDate: closingDate || null,
        status,
      });
      setTitle('');
      setDescription('');
      setRequirements('');
      setSalaryRange('');
      setPositionId('');
      setClosingDate('');
      flash(status === 'DRAFT' ? 'Offre enregistrée en brouillon.' : 'Offre publiée.');
      await loadOffers();
    } catch (err: any) {
      setError(err.response?.data?.message || 'Erreur lors de la création de l’offre.');
    }
  };

  const handlePublish = async (offer: JobOffer) => {
    try {
      await api.patch(`/recruitment/offers/${offer.id}/publish`);
      flash(`Offre « ${offer.title} » publiée.`);
      await loadOffers();
      if (selectedOffer?.id === offer.id) setSelectedOffer({ ...offer, status: 'PUBLISHED' });
    } catch (err: any) {
      setError(err.response?.data?.message || 'Erreur lors de la publication.');
    }
  };

  const loadApplications = async (offer: JobOffer) => {
    try {
      const res = await api.get<JobApplication[]>(`/recruitment/offers/${offer.id}/applications`);
      setApplications(res.data);
      setDrafts(Object.fromEntries(res.data.map((a) => [a.id, toDraft(a)])));
    } catch {
      setApplications([]);
      setDrafts({});
      setError('Impossible de charger les candidatures.');
    }
  };

  const viewApplications = async (offer: JobOffer) => {
    setSelectedOffer(offer);
    setShowCandidateForm(false);
    await loadApplications(offer);
  };

  const updateDraft = (id: number, patch: Partial<AppDraft>) =>
    setDrafts((d) => ({ ...d, [id]: { ...d[id], ...patch } }));

  const saveApplication = async (app: JobApplication) => {
    const d = drafts[app.id];
    if (!d) return;
    setSavingId(app.id);
    setError('');
    try {
      const res = await api.patch<JobApplication>(`/recruitment/applications/${app.id}`, {
        status: d.status,
        interviewDate: d.interviewDate || null,
        rating: d.rating ? Number(d.rating) : null,
        recruiterNotes: d.recruiterNotes || null,
      });
      setApplications((list) => list.map((a) => (a.id === app.id ? res.data : a)));
      setDrafts((all) => ({ ...all, [app.id]: toDraft(res.data) }));
      flash(`Candidature de ${app.candidateFullName} mise à jour.`);
    } catch (err: any) {
      setError(err.response?.data?.message || 'Erreur lors de la mise à jour de la candidature.');
    } finally {
      setSavingId(null);
    }
  };

  const handleAddCandidate = async (e: FormEvent) => {
    e.preventDefault();
    if (!selectedOffer) return;
    setError('');
    try {
      await api.post('/recruitment/applications', {
        jobOfferId: selectedOffer.id,
        firstName: candidate.firstName,
        lastName: candidate.lastName,
        email: candidate.email,
        phone: candidate.phone || null,
        cvUrl: candidate.cvUrl || null,
        linkedinUrl: candidate.linkedinUrl || null,
        skills: candidate.skills || null,
      });
      setCandidate(emptyCandidate);
      setShowCandidateForm(false);
      flash('Candidature enregistrée.');
      await loadApplications(selectedOffer);
    } catch (err: any) {
      setError(err.response?.data?.message || 'Erreur lors de l’enregistrement de la candidature.');
    }
  };

  const isDirty = (a: JobApplication) => {
    const d = drafts[a.id];
    if (!d) return false;
    const o = toDraft(a);
    return (
      d.status !== o.status ||
      d.interviewDate !== o.interviewDate ||
      d.rating !== o.rating ||
      d.recruiterNotes !== o.recruiterNotes
    );
  };

  const filteredPositions = departmentId
    ? positions.filter((p) => p.departmentId === Number(departmentId))
    : positions;

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-slate-900">Recrutement & Candidatures</h2>
        <p className="text-sm text-slate-500 mt-1">Publication des offres d'emploi et suivi des candidats</p>
      </div>

      {message && <div className="p-3 rounded-lg bg-emerald-50 border border-emerald-200 text-sm text-emerald-700">{message}</div>}
      {error && <div className="p-3 rounded-lg bg-rose-50 border border-rose-200 text-sm text-rose-700">{error}</div>}

      {canManage && (
        <form onSubmit={handleCreateOffer} className="bg-white p-6 rounded-xl border border-slate-200 shadow-xs space-y-4">
          <div className="flex items-center gap-2 font-semibold text-slate-900">
            <Briefcase className="w-5 h-5 text-indigo-600" />
            <h3>Nouvelle offre d'emploi</h3>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <div className="md:col-span-2">
              <label className="block text-xs font-medium text-slate-600 mb-1">Titre du poste *</label>
              <input
                required
                placeholder="ex: Développeur Full-Stack Java / React"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className={inputCls}
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">Contrat *</label>
              <select
                value={contractType}
                onChange={(e) => setContractType(e.target.value as ContractType)}
                className={`${inputCls} bg-white`}
              >
                <option value="CDI">CDI</option>
                <option value="CDD">CDD</option>
                <option value="ANAPEC">ANAPEC</option>
                <option value="STAGE">STAGE</option>
                <option value="FREELANCE">FREELANCE</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">Ville</label>
              <input value={location} onChange={(e) => setLocation(e.target.value)} className={inputCls} />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">Département</label>
              <select
                value={departmentId}
                onChange={(e) => {
                  setDepartmentId(e.target.value);
                  setPositionId('');
                }}
                className={`${inputCls} bg-white`}
              >
                <option value="">-- Aucun --</option>
                {departments.map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">Poste</label>
              <select value={positionId} onChange={(e) => setPositionId(e.target.value)} className={`${inputCls} bg-white`}>
                <option value="">-- Aucun --</option>
                {filteredPositions.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.title}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">Rémunération</label>
              <input
                placeholder="10 000 - 14 000 MAD"
                value={salaryRange}
                onChange={(e) => setSalaryRange(e.target.value)}
                className={inputCls}
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">Date de clôture</label>
              <input type="date" value={closingDate} onChange={(e) => setClosingDate(e.target.value)} className={inputCls} />
            </div>
            <div className="md:col-span-2">
              <label className="block text-xs font-medium text-slate-600 mb-1">Description *</label>
              <textarea
                required
                rows={3}
                placeholder="Missions et contexte du poste..."
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                className={inputCls}
              />
            </div>
            <div className="md:col-span-2">
              <label className="block text-xs font-medium text-slate-600 mb-1">Profil recherché</label>
              <textarea
                rows={3}
                placeholder="Compétences, expérience, diplômes..."
                value={requirements}
                onChange={(e) => setRequirements(e.target.value)}
                className={inputCls}
              />
            </div>
          </div>
          <div className="flex justify-end gap-2">
            <button
              type="submit"
              value="DRAFT"
              className="flex items-center gap-2 px-5 py-2 border border-slate-300 text-slate-700 text-sm font-semibold rounded-lg hover:bg-slate-50 cursor-pointer"
            >
              <Plus className="w-4 h-4" /> Enregistrer en brouillon
            </button>
            <button
              type="submit"
              value="PUBLISHED"
              className="flex items-center gap-2 px-5 py-2 bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold rounded-lg cursor-pointer"
            >
              <Send className="w-4 h-4" /> Publier l'offre
            </button>
          </div>
        </form>
      )}

      <div className="flex items-center justify-between gap-4">
        <h3 className="font-semibold text-slate-900">Offres ({offers.length})</h3>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value as '' | JobOfferStatus)}
          className="px-3 py-1.5 border border-slate-300 rounded-lg text-sm bg-white"
        >
          <option value="">Tous les statuts</option>
          <option value="DRAFT">Brouillons</option>
          <option value="PUBLISHED">Publiées</option>
          <option value="CLOSED">Clôturées</option>
        </select>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {offers.map((offer) => (
          <div
            key={offer.id}
            className={`bg-white p-6 rounded-xl border shadow-xs flex flex-col justify-between gap-4 ${
              selectedOffer?.id === offer.id ? 'border-indigo-400 ring-1 ring-indigo-200' : 'border-slate-200'
            }`}
          >
            <div>
              <div className="flex items-center justify-between gap-2">
                <span className="px-2.5 py-0.5 text-xs font-semibold rounded-full bg-indigo-50 text-indigo-700">
                  {offer.contractType} · {offer.location || 'Maroc'}
                </span>
                <span className={`px-2.5 py-0.5 text-xs font-semibold rounded-full border ${offerBadge[offer.status]}`}>
                  {offerLabel[offer.status]}
                </span>
              </div>
              <h3 className="text-lg font-bold text-slate-900 mt-2">{offer.title}</h3>
              {(offer.departmentName || offer.positionTitle) && (
                <p className="text-xs text-slate-500 mt-0.5">
                  {[offer.departmentName, offer.positionTitle].filter(Boolean).join(' · ')}
                </p>
              )}
              <p className="text-sm text-slate-600 mt-1 whitespace-pre-line">{offer.description}</p>
              {offer.salaryRange && <p className="text-xs font-medium text-slate-500 mt-2">Package : {offer.salaryRange}</p>}
              {offer.closingDate && <p className="text-xs text-slate-500 mt-1">Clôture : {offer.closingDate}</p>}
            </div>

            <div className="flex items-center gap-4">
              {canManage && offer.status === 'DRAFT' && (
                <button
                  onClick={() => handlePublish(offer)}
                  className="flex items-center gap-1.5 text-xs font-semibold text-emerald-600 hover:underline cursor-pointer"
                >
                  <Send className="w-4 h-4" /> Publier
                </button>
              )}
              {canHandleApplications && (
                <button
                  onClick={() => viewApplications(offer)}
                  className="flex items-center gap-1.5 text-xs font-semibold text-indigo-600 hover:underline cursor-pointer"
                >
                  <Users className="w-4 h-4" /> Candidatures
                </button>
              )}
            </div>
          </div>
        ))}
        {offers.length === 0 && (
          <p className="text-sm text-slate-400 md:col-span-2">Aucune offre pour ce filtre.</p>
        )}
      </div>

      {selectedOffer && canHandleApplications && (
        <div className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
          <div className="px-6 py-4 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
            <h3 className="font-semibold text-slate-900">
              Candidatures — {selectedOffer.title} ({applications.length})
            </h3>
            <div className="flex items-center gap-3">
              <button
                onClick={() => setShowCandidateForm(!showCandidateForm)}
                className="flex items-center gap-1.5 text-xs font-semibold text-indigo-600 hover:underline cursor-pointer"
              >
                {showCandidateForm ? <X className="w-4 h-4" /> : <UserPlus className="w-4 h-4" />}
                {showCandidateForm ? 'Annuler' : 'Ajouter un candidat'}
              </button>
              <button
                onClick={() => setSelectedOffer(null)}
                className="text-slate-400 hover:text-slate-600 cursor-pointer"
                title="Fermer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          {showCandidateForm && (
            <form onSubmit={handleAddCandidate} className="p-6 border-b border-slate-200 bg-slate-50 space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1">Prénom *</label>
                  <input
                    required
                    value={candidate.firstName}
                    onChange={(e) => setCandidate({ ...candidate, firstName: e.target.value })}
                    className={`${inputCls} bg-white`}
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1">Nom *</label>
                  <input
                    required
                    value={candidate.lastName}
                    onChange={(e) => setCandidate({ ...candidate, lastName: e.target.value })}
                    className={`${inputCls} bg-white`}
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1">Email *</label>
                  <input
                    required
                    type="email"
                    value={candidate.email}
                    onChange={(e) => setCandidate({ ...candidate, email: e.target.value })}
                    className={`${inputCls} bg-white`}
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1">Téléphone</label>
                  <input
                    value={candidate.phone}
                    onChange={(e) => setCandidate({ ...candidate, phone: e.target.value })}
                    className={`${inputCls} bg-white`}
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1">Lien CV</label>
                  <input
                    type="url"
                    placeholder="https://..."
                    value={candidate.cvUrl}
                    onChange={(e) => setCandidate({ ...candidate, cvUrl: e.target.value })}
                    className={`${inputCls} bg-white`}
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1">LinkedIn</label>
                  <input
                    type="url"
                    placeholder="https://linkedin.com/in/..."
                    value={candidate.linkedinUrl}
                    onChange={(e) => setCandidate({ ...candidate, linkedinUrl: e.target.value })}
                    className={`${inputCls} bg-white`}
                  />
                </div>
                <div className="md:col-span-3">
                  <label className="block text-xs font-medium text-slate-600 mb-1">Compétences</label>
                  <input
                    placeholder="Java, Spring Boot, React..."
                    value={candidate.skills}
                    onChange={(e) => setCandidate({ ...candidate, skills: e.target.value })}
                    className={`${inputCls} bg-white`}
                  />
                </div>
              </div>
              <div className="flex justify-end">
                <button
                  type="submit"
                  className="flex items-center gap-2 px-5 py-2 bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold rounded-lg cursor-pointer"
                >
                  <UserPlus className="w-4 h-4" /> Enregistrer la candidature
                </button>
              </div>
            </form>
          )}

          {applications.length === 0 ? (
            <p className="px-6 py-6 text-sm text-slate-400">Aucune candidature reçue pour cette offre.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-slate-50 text-slate-500 border-b border-slate-200">
                  <tr>
                    <th className="px-4 py-3 font-medium">Candidat</th>
                    <th className="px-4 py-3 font-medium">Statut</th>
                    <th className="px-4 py-3 font-medium">Entretien</th>
                    <th className="px-4 py-3 font-medium">Note</th>
                    <th className="px-4 py-3 font-medium">Commentaires</th>
                    <th className="px-4 py-3 font-medium text-right"></th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {applications.map((a) => {
                    const d = drafts[a.id] ?? toDraft(a);
                    return (
                      <tr key={a.id} className="hover:bg-slate-50 align-top">
                        <td className="px-4 py-3">
                          <div className="font-medium text-slate-900">{a.candidateFullName}</div>
                          <div className="text-xs text-slate-500">{a.candidateEmail}</div>
                          {a.candidatePhone && <div className="text-xs text-slate-500">{a.candidatePhone}</div>}
                          <div className="text-xs text-slate-400">Reçue le {a.appliedAt?.slice(0, 10)}</div>
                          <span className={`inline-block mt-1 px-2 py-0.5 text-[11px] font-semibold rounded-full border ${appBadge[a.status]}`}>
                            {applicationStatuses.find((s) => s.value === a.status)?.label ?? a.status}
                          </span>
                        </td>
                        <td className="px-4 py-3">
                          <select
                            value={d.status}
                            onChange={(e) => updateDraft(a.id, { status: e.target.value as ApplicationStatus })}
                            className="px-2 py-1.5 border border-slate-300 rounded-lg text-sm bg-white"
                          >
                            {applicationStatuses.map((s) => (
                              <option key={s.value} value={s.value}>
                                {s.label}
                              </option>
                            ))}
                          </select>
                        </td>
                        <td className="px-4 py-3">
                          <input
                            type="datetime-local"
                            value={d.interviewDate}
                            onChange={(e) => updateDraft(a.id, { interviewDate: e.target.value })}
                            className="px-2 py-1.5 border border-slate-300 rounded-lg text-sm"
                          />
                        </td>
                        <td className="px-4 py-3">
                          <select
                            value={d.rating}
                            onChange={(e) => updateDraft(a.id, { rating: e.target.value })}
                            className="px-2 py-1.5 border border-slate-300 rounded-lg text-sm bg-white"
                          >
                            <option value="">—</option>
                            {[1, 2, 3, 4, 5].map((n) => (
                              <option key={n} value={n}>
                                {'★'.repeat(n)}
                              </option>
                            ))}
                          </select>
                        </td>
                        <td className="px-4 py-3 w-full min-w-40">
                          <textarea
                            rows={2}
                            value={d.recruiterNotes}
                            onChange={(e) => updateDraft(a.id, { recruiterNotes: e.target.value })}
                            className="w-full px-2 py-1.5 border border-slate-300 rounded-lg text-sm"
                          />
                        </td>
                        <td className="px-4 py-3 text-right">
                          <button
                            onClick={() => saveApplication(a)}
                            title="Enregistrer les modifications"
                            disabled={!isDirty(a) || savingId === a.id}
                            className="inline-flex items-center gap-1 px-3 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold rounded-lg cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
                          >
                            <Save className="w-3.5 h-3.5" />
                            {savingId === a.id ? '...' : 'OK'}
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
