import { HashRouter, Navigate, Route, Routes } from "react-router-dom";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "sonner";
import { AuthProvider } from "@/hooks/use-auth";
import { RouteGuard } from "@/components/layout/route-guard";
import { GuestGuard } from "@/components/layout/guest-guard";
import { PublicLayout } from "@/components/layout/public-layout";
import { AppLayout } from "@/components/layout/app-layout";
import { ScrollToTop } from "@/components/layout/scroll-to-top";

import Landing from "@/pages/public/landing";
import Login from "@/pages/public/login";
import Register from "@/pages/public/register";
import Opportunities from "@/pages/public/opportunities";
import OpportunityDetail from "@/pages/public/opportunity-detail";
import Workshops from "@/pages/public/workshops";
import WorkshopDetail from "@/pages/public/workshop-detail";
import About from "@/pages/public/about";
import CertificateVerify from "@/pages/public/certificate-verify";

import StudentDashboard from "@/pages/student/dashboard";
import StudentOpportunities from "@/pages/student/opportunities";
import StudentJobs from "@/pages/student/jobs";
import StudentWorkshops from "@/pages/student/workshops";
import StudentApplications from "@/pages/student/applications";
import StudentFavorites from "@/pages/student/favorites";
import StudentProfile from "@/pages/student/profile";
import StudentCertificates from "@/pages/student/certificates";
import StudentTrainingServices from "@/pages/student/training-services";
import StudentNotifications from "@/pages/student/notifications";
import StudentSettings from "@/pages/student/settings";

import TeacherDashboard from "@/pages/teacher/dashboard";
import TeacherStudents from "@/pages/teacher/students";
import TeacherInternships from "@/pages/teacher/internships";
import TeacherEvaluations from "@/pages/teacher/evaluations";
import TeacherWorkshops from "@/pages/teacher/workshops";
import TeacherWorkshopForm from "@/pages/teacher/workshop-form";
import TeacherEarnings from "@/pages/teacher/earnings";
import TeacherNotifications from "@/pages/teacher/notifications";
import TeacherProfile from "@/pages/teacher/profile";
import TeacherSettings from "@/pages/teacher/settings";

import CompanyDashboard from "@/pages/company/dashboard";
import CompanyOpportunities from "@/pages/company/opportunities";
import CompanyOpportunityForm from "@/pages/company/opportunity-form";
import CompanyApplicants from "@/pages/company/applicants";
import CompanyApplicantDetail from "@/pages/company/applicant-detail";
import CompanyNotifications from "@/pages/company/notifications";
import CompanyProfile from "@/pages/company/profile";
import CompanySettings from "@/pages/company/settings";

import AdminOverview from "@/pages/admin/overview";
import AdminUsers from "@/pages/admin/users";
import AdminStudents from "@/pages/admin/students";
import AdminTeachers from "@/pages/admin/teachers";
import AdminCompanies from "@/pages/admin/companies";
import AdminUniversities from "@/pages/admin/universities";
import AdminFaculties from "@/pages/admin/faculties";
import AdminSpecializations from "@/pages/admin/specializations";
import AdminLevels from "@/pages/admin/levels";
import AdminOpportunities from "@/pages/admin/opportunities";
import AdminApplications from "@/pages/admin/applications";
import AdminWorkshops from "@/pages/admin/workshops";
import AdminPayments from "@/pages/admin/payments";
import AdminCertificates from "@/pages/admin/certificates";
import AdminNotifications from "@/pages/admin/notifications";
import AdminSettings from "@/pages/admin/settings";

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 30_000,
      retry: 1,
    },
  },
});

export default function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <HashRouter>
        <AuthProvider>
          <ScrollToTop />
          <Routes>
            <Route element={<GuestGuard />}>
              <Route element={<PublicLayout />}>
                <Route path="/" element={<Landing />} />
                <Route path="/login" element={<Login />} />
                <Route path="/register" element={<Register />} />
                <Route path="/opportunities" element={<Opportunities />} />
                <Route path="/opportunities/:id" element={<OpportunityDetail />} />
                <Route path="/workshops" element={<Workshops />} />
                <Route path="/workshops/:id" element={<WorkshopDetail />} />
                <Route path="/about" element={<About />} />
              </Route>
            </Route>

            <Route element={<PublicLayout />}>
              <Route path="/certificates/:id" element={<CertificateVerify />} />
            </Route>

            <Route
              path="/student"
              element={
                <RouteGuard roles={["student"]}>
                  <AppLayout role="student" />
                </RouteGuard>
              }
            >
              <Route index element={<StudentDashboard />} />
              <Route path="opportunities" element={<StudentOpportunities />} />
              <Route path="jobs" element={<StudentJobs />} />
              <Route path="workshops" element={<StudentWorkshops />} />
              <Route path="applications" element={<StudentApplications />} />
              <Route path="favorites" element={<StudentFavorites />} />
              <Route path="profile" element={<StudentProfile />} />
              <Route path="certificates" element={<StudentCertificates />} />
              <Route path="training-services" element={<StudentTrainingServices />} />
              <Route path="notifications" element={<StudentNotifications />} />
              <Route path="settings" element={<StudentSettings />} />
            </Route>

            <Route
              path="/teacher"
              element={
                <RouteGuard roles={["teacher"]}>
                  <AppLayout role="teacher" />
                </RouteGuard>
              }
            >
              <Route index element={<TeacherDashboard />} />
              <Route path="students" element={<TeacherStudents />} />
              <Route path="internships" element={<TeacherInternships />} />
              <Route path="evaluations" element={<TeacherEvaluations />} />
              <Route path="workshops" element={<TeacherWorkshops />} />
              <Route path="workshops/new" element={<TeacherWorkshopForm />} />
              <Route path="workshops/:id/edit" element={<TeacherWorkshopForm />} />
              <Route path="earnings" element={<TeacherEarnings />} />
              <Route path="notifications" element={<TeacherNotifications />} />
              <Route path="profile" element={<TeacherProfile />} />
              <Route path="settings" element={<TeacherSettings />} />
            </Route>

            <Route
              path="/company"
              element={
                <RouteGuard roles={["company"]}>
                  <AppLayout role="company" />
                </RouteGuard>
              }
            >
              <Route index element={<CompanyDashboard />} />
              <Route path="opportunities" element={<CompanyOpportunities />} />
              <Route path="opportunities/new" element={<CompanyOpportunityForm />} />
              <Route path="opportunities/:id/edit" element={<CompanyOpportunityForm />} />
              <Route path="opportunities/:id/applicants" element={<CompanyApplicants />} />
              <Route path="applicants/:id" element={<CompanyApplicantDetail />} />
              <Route path="notifications" element={<CompanyNotifications />} />
              <Route path="profile" element={<CompanyProfile />} />
              <Route path="settings" element={<CompanySettings />} />
            </Route>

            <Route
              path="/admin"
              element={
                <RouteGuard roles={["admin"]}>
                  <AppLayout role="admin" />
                </RouteGuard>
              }
            >
              <Route index element={<AdminOverview />} />
              <Route path="users" element={<AdminUsers />} />
              <Route path="students" element={<AdminStudents />} />
              <Route path="teachers" element={<AdminTeachers />} />
              <Route path="companies" element={<AdminCompanies />} />
              <Route path="universities" element={<AdminUniversities />} />
              <Route path="faculties" element={<AdminFaculties />} />
              <Route path="specializations" element={<AdminSpecializations />} />
              <Route path="levels" element={<AdminLevels />} />
              <Route path="opportunities" element={<AdminOpportunities />} />
              <Route path="applications" element={<AdminApplications />} />
              <Route path="workshops" element={<AdminWorkshops />} />
              <Route path="payments" element={<AdminPayments />} />
              <Route path="certificates" element={<AdminCertificates />} />
              <Route path="notifications" element={<AdminNotifications />} />
              <Route path="settings" element={<AdminSettings />} />
            </Route>

            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
          <Toaster richColors position="top-center" />
        </AuthProvider>
      </HashRouter>
    </QueryClientProvider>
  );
}