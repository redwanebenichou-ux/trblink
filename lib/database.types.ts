export type Role = "student" | "teacher" | "company" | "admin";

export type ProfileStatus = "active" | "inactive" | "pending" | "rejected";
export type StudentStatus = "active" | "inactive";
export type TeacherStatus = "pending" | "active" | "rejected" | "inactive";
export type OpportunityStatus = "draft" | "pending" | "active" | "rejected" | "closed" | "filled";
export type OpportunityType = "internship" | "job";
export type ApplicationStatus = "pending" | "reviewing" | "accepted" | "rejected" | "cancelled";
export type WorkshopStatus = "draft" | "pending" | "published" | "rejected" | "completed" | "cancelled";
export type RegistrationStatus = "pending" | "paid" | "completed" | "cancelled";
export type PaymentStatus = "pending" | "paid" | "refunded" | "failed";
export type CertType = "workshop" | "internship";

export interface RoleRow {
  code: string;
  name_ar: string;
  name_fr: string;
}

export interface University {
  id: string;
  name_ar: string;
  name_fr: string | null;
  name_lat: string | null;
  code: string | null;
  logo_url: string | null;
  address: string | null;
  wilaya: string | null;
  website: string | null;
  description: string | null;
  status: string;
  created_at: string;
  updated_at: string;
}

export interface Faculty {
  id: string;
  university_id: string;
  name_ar: string;
  name_fr: string | null;
  name_lat: string | null;
  description: string | null;
  status: string;
  created_at: string;
  updated_at: string;
}

export interface Specialization {
  id: string;
  faculty_id: string;
  name_ar: string;
  name_fr: string | null;
  name_lat: string | null;
  description: string | null;
  status: string;
  created_at: string;
  updated_at: string;
}

export interface AcademicLevel {
  id: string;
  code: string;
  label_ar: string;
  label_fr: string;
  sort_order: number;
}

export interface Profile {
  id: string;
  role: Role;
  first_name_ar: string | null;
  last_name_ar: string | null;
  first_name_lat: string | null;
  last_name_lat: string | null;
  email: string | null;
  phone: string | null;
  avatar_url: string | null;
  bio: string | null;
  status: ProfileStatus;
  created_at: string;
  updated_at: string;
}

export interface Student {
  id: string;
  university_id: string | null;
  faculty_id: string | null;
  specialization_id: string | null;
  academic_level: string | null;
  registration_number: string | null;
  gpa: number | null;
  skills: string[];
  cv_url: string | null;
  bio: string | null;
  status: StudentStatus;
  created_at: string;
  updated_at: string;
  profiles?: Profile | null;
  universities?: University | null;
  faculties?: Faculty | null;
  specializations?: Specialization | null;
  academic_levels?: AcademicLevel | null;
}

export interface Teacher {
  id: string;
  university_id: string | null;
  specialization_id: string | null;
  professional_card_number: string | null;
  verification_doc_url: string | null;
  status: TeacherStatus;
  rejection_reason: string | null;
  created_at: string;
  updated_at: string;
  profiles?: Profile | null;
  universities?: University | null;
  specializations?: Specialization | null;
}

export interface Company {
  id: string;
  company_name: string;
  logo_url: string | null;
  description: string | null;
  address: string | null;
  wilaya: string | null;
  website: string | null;
  domain: string | null;
  status: string;
  created_at: string;
  updated_at: string;
  profiles?: Profile | null;
}

export interface Opportunity {
  id: string;
  company_id: string;
  type: OpportunityType;
  title_ar: string;
  title_fr: string | null;
  title_lat: string | null;
  description: string | null;
  description_fr: string | null;
  specialization_id: string | null;
  university_id: string | null;
  academic_level: string | null;
  wilaya: string | null;
  location: string | null;
  remote: boolean;
  duration_months: number | null;
  start_date: string | null;
  end_date: string | null;
  required_skills: string[];
  program_content: string | null;
  program_pdf_url: string | null;
  required_documents: string[];
  status: OpportunityStatus;
  views: number;
  published_at: string;
  created_at: string;
  updated_at: string;
  companies?: Company | null;
  specializations?: Specialization | null;
  universities?: University | null;
  academic_levels?: AcademicLevel | null;
}

export interface Application {
  id: string;
  opportunity_id: string;
  student_id: string;
  teacher_id: string | null;
  supervision_track: "company" | "dual";
  university_mentor_requested: boolean;
  university_mentor_paid: boolean;
  status: ApplicationStatus;
  cover_letter: string | null;
  applied_at: string;
  reviewed_at: string | null;
  created_at: string;
  updated_at: string;
  opportunities?: Opportunity | null;
  students?: Student | null;
  teachers?: Teacher | null;
}

export interface ApplicationDocument {
  id: string;
  application_id: string;
  doc_type: string;
  file_name: string;
  file_url: string;
  mime_type: string | null;
  created_at: string;
}

export interface InternshipProgram {
  id: string;
  application_id: string;
  title: string | null;
  description: string | null;
  objectives: string | null;
  schedule: unknown;
  pdf_url: string | null;
  status: string;
  created_at: string;
}

export interface SavedOpportunity {
  opportunity_id: string;
  student_id: string;
  created_at: string;
}

export interface Workshop {
  id: string;
  teacher_id: string;
  title_ar: string;
  title_fr: string | null;
  description: string | null;
  description_fr: string | null;
  cover_image_url: string | null;
  date: string | null;
  start_time: string | null;
  duration_minutes: number | null;
  price: number;
  is_free: boolean;
  normal_price: number | null;
  offer_ends_at: string | null;
  free_until: string | null;
  capacity: number;
  meeting_link: string | null;
  status: WorkshopStatus;
  created_at: string;
  updated_at: string;
  teachers?: Teacher | null;
}

export interface WorkshopRegistration {
  id: string;
  workshop_id: string;
  student_id: string;
  status: RegistrationStatus;
  payment_id: string | null;
  created_at: string;
  workshops?: Workshop | null;
  students?: Student | null;
}

export interface Evaluation {
  id: string;
  teacher_id: string;
  student_id: string;
  application_id: string | null;
  workshop_id: string | null;
  attendance: number;
  professionalism: number;
  technical_skills: number;
  communication: number;
  teamwork: number;
  overall_performance: number;
  final_score: number | null;
  comments: string | null;
  created_at: string;
  students?: Student | null;
  workshops?: Workshop | null;
}

export interface Notification {
  id: string;
  user_id: string;
  type: string;
  title: string;
  message: string;
  link: string | null;
  is_read: boolean;
  created_at: string;
}

export interface Certificate {
  id: string;
  certificate_number: string;
  student_id: string;
  type: CertType;
  title: string;
  issuer_name: string;
  instructor_name: string | null;
  issue_date: string;
  qr_token: string;
  created_by: string;
  application_id: string | null;
  details: Record<string, unknown>;
  created_at: string;
  students?: Student | null;
}

export interface Payment {
  id: string;
  user_id: string;
  workshop_id: string | null;
  application_id: string | null;
  report_id: string | null;
  service_type: string;
  amount: number;
  platform_fee: number;
  instructor_amount: number;
  status: PaymentStatus;
  payment_method: string;
  transaction_reference: string | null;
  created_at: string;
  paid_at: string | null;
  workshops?: Workshop | null;
  profiles?: Profile | null;
}

export interface PlatformSetting {
  key: string;
  value: unknown;
  updated_by: string | null;
  updated_at: string;
}

export interface AuditLog {
  id: string;
  user_id: string | null;
  action: string;
  entity_type: string;
  entity_id: string | null;
  details: unknown;
  created_at: string;
}

export type OpportunityWithCompany = Opportunity & {
  companies: Company | null;
  specializations: Specialization | null;
  universities: University | null;
  academic_levels: AcademicLevel | null;
  is_saved?: boolean;
};

export type ApplicationWithRelations = Application & {
  opportunities: (Opportunity & { companies: Company | null }) | null;
  students: (Student & { profiles: Profile | null; universities: University | null; faculties: Faculty | null; specializations: Specialization | null; academic_levels: AcademicLevel | null }) | null;
  teachers?: (Teacher & { profiles: Profile | null }) | null;
};