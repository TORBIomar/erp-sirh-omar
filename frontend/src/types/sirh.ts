export type RoleName =
  | 'ROLE_ADMIN'
  | 'ROLE_HR_DIRECTOR'
  | 'ROLE_HR_MANAGER'
  | 'ROLE_PAYROLL_MANAGER'
  | 'ROLE_MANAGER'
  | 'ROLE_EMPLOYEE';

export interface AuthResponse {
  token: string;
  type: string;
  userId: number;
  email: string;
  roles: RoleName[];
}

export interface DepartmentHeadcount {
  departmentCode: string;
  departmentName: string;
  employeeCount: number;
}

export interface DashboardSummary {
  totalEmployees: number;
  activeEmployees: number;
  totalDepartments: number;
  pendingLeaveRequests: number;
  todayAttendances: number;
  openJobOffers: number;
  totalTrainings: number;
  currentMonthNetPayroll: number;
  headcountByDepartment: DepartmentHeadcount[];
}

export interface Department {
  id: number;
  code: string;
  name: string;
  description?: string;
  managerId?: number;
  managerFullName?: string;
  createdAt: string;
}

export interface Position {
  id: number;
  code: string;
  title: string;
  departmentId: number;
  departmentName: string;
  baseSalaryMin?: number;
  baseSalaryMax?: number;
  description?: string;
}

export interface Employee {
  id: number;
  matricule: string;
  userId?: number;
  workEmail?: string;
  firstName: string;
  lastName: string;
  cin?: string;
  dateOfBirth?: string;
  gender?: 'M' | 'F';
  phone?: string;
  personalEmail?: string;
  address?: string;
  hireDate: string;
  status: 'ACTIVE' | 'ON_LEAVE' | 'SUSPENDED' | 'TERMINATED';
  departmentId?: number;
  departmentName?: string;
  positionId?: number;
  positionTitle?: string;
  managerId?: number;
  managerFullName?: string;
  cnssNumber?: string;
  bankRib?: string;
  dependents?: number;
}

export type ContractType = 'CDI' | 'CDD' | 'ANAPEC' | 'STAGE' | 'FREELANCE';
export type ContractStatus = 'PENDING' | 'ACTIVE' | 'EXPIRED' | 'TERMINATED';

export interface Contract {
  id: number;
  employeeId: number;
  employeeMatricule: string;
  employeeFullName: string;
  contractType: ContractType;
  startDate: string;
  endDate?: string;
  baseSalary: number;
  workingHoursPerWeek: number;
  status: ContractStatus;
  documentUrl?: string;
  notes?: string;
  createdAt: string;
}

export type LeaveStatus = 'PENDING' | 'APPROVED_BY_MANAGER' | 'APPROVED' | 'REJECTED' | 'CANCELLED';

export interface LeaveType {
  id: number;
  code: string;
  name: string;
  defaultDaysPerYear: number;
  paid: boolean;
  requiresApproval: boolean;
}

export interface LeaveBalance {
  id: number;
  employeeId: number;
  leaveTypeCode: string;
  leaveTypeName: string;
  year: number;
  allocatedDays: number;
  usedDays: number;
  remainingDays: number;
}

export interface LeaveRequestItem {
  id: number;
  employeeId: number;
  employeeFullName: string;
  leaveTypeCode: string;
  leaveTypeName: string;
  startDate: string;
  endDate: string;
  totalDays: number;
  reason?: string;
  status: LeaveStatus;
  approvedByFullName?: string;
  managerComment?: string;
  hrComment?: string;
  createdAt: string;
}

export type AttendanceStatus = 'PRESENT' | 'ABSENT' | 'LATE' | 'REMOTE' | 'ON_LEAVE';

export interface Attendance {
  id: number;
  employeeId: number;
  employeeFullName: string;
  workDate: string;
  checkIn?: string;
  checkOut?: string;
  workedHours: number;
  overtimeHours: number;
  status: AttendanceStatus;
  note?: string;
}

export type PayslipStatus = 'DRAFT' | 'VALIDATED' | 'PAID';

export interface Payslip {
  id: number;
  employeeId: number;
  employeeMatricule: string;
  employeeFullName: string;
  periodMonth: number;
  periodYear: number;
  baseSalary: number;
  bonuses: number;
  overtimePay: number;
  grossSalary: number;
  cnssDeduction: number;
  amoDeduction: number;
  irTaxDeduction: number;
  otherDeductions: number;
  netSalary: number;
  status: PayslipStatus;
  paymentDate?: string;
  createdAt: string;
}

export type JobOfferStatus = 'DRAFT' | 'PUBLISHED' | 'CLOSED';
export type ApplicationStatus = 'NEW' | 'SCREENING' | 'INTERVIEW' | 'OFFER' | 'HIRED' | 'REJECTED';

export interface JobOffer {
  id: number;
  title: string;
  departmentName?: string;
  positionTitle?: string;
  description: string;
  requirements?: string;
  contractType: ContractType;
  location?: string;
  salaryRange?: string;
  status: JobOfferStatus;
  publishedAt?: string;
  closingDate?: string;
}

export interface JobApplication {
  id: number;
  jobOfferId: number;
  jobOfferTitle: string;
  candidateId: number;
  candidateFullName: string;
  candidateEmail: string;
  candidatePhone?: string;
  status: ApplicationStatus;
  interviewDate?: string;
  rating?: number;
  recruiterNotes?: string;
  appliedAt: string;
}

export interface Training {
  id: number;
  title: string;
  description?: string;
  trainer?: string;
  category?: string;
  startDate: string;
  endDate: string;
  location?: string;
  maxParticipants?: number;
  status: 'PLANNED' | 'ONGOING' | 'COMPLETED' | 'CANCELLED';
}

export interface TrainingEnrollment {
  id: number;
  trainingId: number;
  trainingTitle: string;
  employeeId: number;
  employeeFullName: string;
  status: 'ENROLLED' | 'COMPLETED' | 'DROPPED';
  score?: number;
  feedback?: string;
}

export interface Evaluation {
  id: number;
  employeeId: number;
  employeeFullName: string;
  evaluatorId: number;
  evaluatorFullName: string;
  reviewPeriod: string;
  reviewDate: string;
  overallScore?: number;
  objectivesAchieved?: string;
  strengths?: string;
  areasForImprovement?: string;
  status: 'DRAFT' | 'SUBMITTED' | 'ACKNOWLEDGED';
}
export interface UserAccount {
  id: number;
  email: string;
  enabled: boolean;
  roles: string[];
  createdAt: string | null;
  employeeId: number | null;
  employeeMatricule: string | null;
  employeeName: string | null;
}
