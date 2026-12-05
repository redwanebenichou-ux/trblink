export const WILAYAS = [
  "01 - أدرار", "02 - الشلف", "03 - الأغواط", "04 - أم البواقي", "05 - باتنة",
  "06 - بجاية", "07 - بسكرة", "08 - بشار", "09 - البليدة", "10 - البويرة",
  "11 - تمنراست", "12 - تبسة", "13 - تلمسان", "14 - تيارت", "15 - تيزي وزو",
  "16 - الجزائر", "17 - الجلفة", "18 - جيجل", "19 - سطيف", "20 - سعيدة",
  "21 - سكيكدة", "22 - سيدي بلعباس", "23 - عنابة", "24 - قالمة", "25 - قسنطينة",
  "26 - المدية", "27 - مستغانم", "28 - المسيلة", "29 - معسكر", "30 - ورقلة",
  "31 - وهران", "32 - البيض", "33 - إليزي", "34 - برج بوعريريج", "35 - بومرداس",
  "36 - الطارف", "37 - تندوف", "38 - تيسمسيلت", "39 - الوادي", "40 - خنشلة",
  "41 - سوق أهراس", "42 - تيبازة", "43 - ميلة", "44 - عين الدفلى", "45 - النعامة",
  "46 - عين تموشنت", "47 - غرداية", "48 - غليزان", "49 - تيميمون", "50 - برج باجي مختار",
  "51 - أولاد جلال", "52 - بني عباس", "53 - عين صالح", "54 - عين قزام", "55 - تقرت",
  "56 - جانت", "57 - المغير", "58 - المنيعة",
] as const;

export const DOCUMENT_TYPES = [
  { value: "demande_stage", labelAr: "Demande de stage (طلب تربص)", labelFr: "Demande de stage" },
  { value: "cv", labelAr: "السيرة الذاتية (CV)", labelFr: "Curriculum Vitae" },
  { value: "student_card", labelAr: "بطاقة الطالب", labelFr: "Carte d'étudiant" },
  { value: "national_id", labelAr: "بطاقة التعريف الوطنية", labelFr: "Carte d'identité nationale" },
  { value: "birth_certificate", labelAr: "شهادة الميلاد", labelFr: "Extrait de naissance" },
  { value: "residence_certificate", labelAr: "شهادة الإقامة", labelFr: "Attestation de résidence" },
] as const;

export const OPPORTUNITY_TYPES = [
  { value: "internship", labelAr: "تربص", labelFr: "Stage" },
  { value: "job", labelAr: "عرض عمل", labelFr: "Emploi" },
] as const;

export const APPLICATION_STATUS = {
  pending: { labelAr: "قيد الانتظار", labelFr: "En attente", color: "warning" },
  reviewing: { labelAr: "قيد المراجعة", labelFr: "En cours de révision", color: "info" },
  accepted: { labelAr: "مقبول", labelFr: "Acceptée", color: "success" },
  rejected: { labelAr: "مرفوض", labelFr: "Refusée", color: "danger" },
  cancelled: { labelAr: "ملغى", labelFr: "Annulée", color: "muted" },
} as const;

export const WORKSHOP_STATUS = {
  draft: { labelAr: "مسودة", labelFr: "Brouillon", color: "muted" },
  pending: { labelAr: "قيد المراجعة", labelFr: "En attente de validation", color: "warning" },
  published: { labelAr: "منشور", labelFr: "Publié", color: "success" },
  rejected: { labelAr: "مرفوض", labelFr: "Rejeté", color: "danger" },
  completed: { labelAr: "مكتمل", labelFr: "Terminé", color: "info" },
  cancelled: { labelAr: "ملغى", labelFr: "Annulé", color: "danger" },
} as const;

export const OPPORTUNITY_STATUS = {
  draft: { labelAr: "مسودة", labelFr: "Brouillon", color: "muted" },
  pending: { labelAr: "قيد المراجعة", labelFr: "En attente de validation", color: "warning" },
  active: { labelAr: "نشط", labelFr: "Active", color: "success" },
  rejected: { labelAr: "مرفوض", labelFr: "Rejeté", color: "danger" },
  closed: { labelAr: "مغلق", labelFr: "Clôturée", color: "warning" },
  filled: { labelAr: "مكتمل", labelFr: "Pourvue", color: "info" },
} as const;

export const PROFILE_STATUS = {
  active: { labelAr: "نشط", labelFr: "Actif", color: "success" },
  inactive: { labelAr: "معطل", labelFr: "Inactif", color: "muted" },
  pending: { labelAr: "قيد المراجعة", labelFr: "En attente", color: "warning" },
  rejected: { labelAr: "مرفوض", labelFr: "Rejeté", color: "danger" },
} as const;

export const TEACHER_STATUS = PROFILE_STATUS;

export const NAV = {
  student: [
    { to: "/student", key: "dashboard", icon: "LayoutDashboard" },
    { to: "/student/opportunities", key: "internships", icon: "Briefcase" },
    { to: "/student/jobs", key: "jobs", icon: "Workflow" },
    { to: "/student/workshops", key: "workshops", icon: "GraduationCap" },
    { to: "/student/applications", key: "applications", icon: "FileText" },
    { to: "/student/favorites", key: "favorites", icon: "Heart" },
    { to: "/student/profile", key: "profile", icon: "UserRound" },
    { to: "/student/certificates", key: "certificates", icon: "Award" },
    { to: "/student/training-services", key: "trainingServices", icon: "Library" },
    { to: "/student/notifications", key: "notifications", icon: "Bell" },
    { to: "/student/settings", key: "settings", icon: "Settings" },
  ],
  teacher: [
    { to: "/teacher", key: "dashboard", icon: "LayoutDashboard" },
    { to: "/teacher/students", key: "students", icon: "Users" },
    { to: "/teacher/internships", key: "internships", icon: "FileText" },
    { to: "/teacher/evaluations", key: "evaluations", icon: "ClipboardCheck" },
    { to: "/teacher/workshops", key: "workshops", icon: "GraduationCap" },
    { to: "/teacher/earnings", key: "earnings", icon: "Wallet" },
    { to: "/teacher/notifications", key: "notifications", icon: "Bell" },
    { to: "/teacher/profile", key: "profile", icon: "UserRound" },
    { to: "/teacher/settings", key: "settings", icon: "Settings" },
  ],
  company: [
    { to: "/company", key: "dashboard", icon: "LayoutDashboard" },
    { to: "/company/opportunities", key: "opportunities", icon: "Briefcase" },
    { to: "/company/opportunities/new", key: "newOpportunity", icon: "PlusCircle" },
    { to: "/company/notifications", key: "notifications", icon: "Bell" },
    { to: "/company/profile", key: "profile", icon: "Building2" },
    { to: "/company/settings", key: "settings", icon: "Settings" },
  ],
  admin: [
    { to: "/admin", key: "overview", icon: "LayoutDashboard" },
    { to: "/admin/users", key: "users", icon: "Users" },
    { to: "/admin/students", key: "students", icon: "GraduationCap" },
    { to: "/admin/teachers", key: "teachers", icon: "Presentation" },
    { to: "/admin/companies", key: "companies", icon: "Building2" },
    { to: "/admin/universities", key: "universities", icon: "Landmark" },
    { to: "/admin/faculties", key: "faculties", icon: "Library" },
    { to: "/admin/specializations", key: "specializations", icon: "Tags" },
    { to: "/admin/levels", key: "levels", icon: "Layers" },
    { to: "/admin/opportunities", key: "opportunities", icon: "Briefcase" },
    { to: "/admin/applications", key: "applications", icon: "FileText" },
    { to: "/admin/workshops", key: "workshops", icon: "GraduationCap" },
    { to: "/admin/payments", key: "payments", icon: "CreditCard" },
    { to: "/admin/certificates", key: "certificates", icon: "Award" },
    { to: "/admin/notifications", key: "notifications", icon: "Bell" },
    { to: "/admin/settings", key: "settings", icon: "Settings" },
  ],
} as const;

export const DEFAULT_ACADEMIC_LEVELS = [
  { code: "L1", labelAr: "السنة أولى ليسانس", labelFr: "1ère année Licence" },
  { code: "L2", labelAr: "السنة ثانية ليسانس", labelFr: "2ème année Licence" },
  { code: "L3", labelAr: "السنة ثالثة ليسانس", labelFr: "3ème année Licence" },
  { code: "M1", labelAr: "السنة أولى ماستر", labelFr: "1ère année Master" },
  { code: "M2", labelAr: "السنة ثانية ماستر", labelFr: "2ème année Master" },
] as const;

export const SKILLS_SUGGESTIONS = [
  "اتصال", "الكتابة الصحفية", "التصوير", "المونتاج", "الإخراج", "العلاقات العامة",
  "التسويق الرقمي", "إدارة وسائل التواصل", "التحرير", "التغطية الإخبارية",
  "البودكاست", "صناعة المحتوى", "تحليل الجمهور", "الكتابة الإبداعية",
  "SEO", "التصميم الجرافيكي", "تحرير الفيديو", "البث المباشر",
];

export const COMPANY_DOMAINS = [
  "الإعلام والتواصل", "التسويق الرقمي", "الإنتاج السمعي البصري", "الصحافة",
  "العلاقات العامة", "التكنولوجيا", "الاستشارات", "الإعلان",
];