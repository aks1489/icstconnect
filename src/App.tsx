import { BrowserRouter as Router, Routes, Route, Navigate, Outlet, useLocation } from 'react-router-dom'
import { Suspense, lazy, useEffect, useState } from 'react'
import { IconAlertCircle as AlertCircle, IconX as X } from '@tabler/icons-react'
import MainLayout from './components/layout/MainLayout'
import { isAdminSubdomain, isMainProductionDomain } from './utils/subdomain'
import AdminDomainRedirect from './components/admin/AdminDomainRedirect'
import AdminBackwardsCompatRedirect from './components/admin/AdminBackwardsCompatRedirect'

import PageSkeleton from './components/ui/PageSkeleton'
import HomePageSkeleton from './components/ui/HomePageSkeleton'

// Lazy load pages
const Home = lazy(() => import('./pages/Home'))
const CoursesPage = lazy(() => import('./pages/Courses'))
const Notifications = lazy(() => import('./pages/Notifications'))
const Gallery = lazy(() => import('./pages/Gallery'))
const ScholarshipsPage = lazy(() => import('./pages/Scholarships'))
const OnlineTest = lazy(() => import('./pages/OnlineTest'))
const TestPlayer = lazy(() => import('./pages/TestPlayer'))
const EnrollmentForm = lazy(() => import('./pages/EnrollmentForm'))
const AboutUs = lazy(() => import('./pages/AboutUs'))
const PrivacyPolicy = lazy(() => import('./pages/PrivacyPolicy'))
const ResetPassword = lazy(() => import('./pages/ResetPassword'))
const ForcePasswordChange = lazy(() => import('./pages/ForcePasswordChange'))
const Connect = lazy(() => import('./pages/Connect'))
const TypingPractice = lazy(() => import('./pages/TypingPractice'))
const NotFound = lazy(() => import('./pages/NotFound'))
const AdminLogin = lazy(() => import('./pages/AdminLogin'))
const TeacherLogin = lazy(() => import('./pages/TeacherLogin'))
const StaffLogin = lazy(() => import('./pages/StaffLogin'))
const QuickAccess = lazy(() => import('./components/dashboard/QuickAccess'))

// Multi-Role Staff & Super Admin Imports (Lazy-loaded)
const SuperAdminAccountManager = lazy(() => import('./admin/pages/SuperAdminAccountManager'))
const StaffLayout = lazy(() => import('./staff/layout/StaffLayout'))
const ReceptionDashboard = lazy(() => import('./staff/reception/ReceptionDashboard'))
const LabDashboard = lazy(() => import('./staff/lab/LabDashboard'))
const MaintenanceDashboard = lazy(() => import('./staff/maintenance/MaintenanceDashboard'))
const MyPayslips = lazy(() => import('./staff/components/MyPayslips'))

import { AuthProvider } from './contexts/AuthContext'
import ProtectedRoute from './components/auth/ProtectedRoute'

// Student Imports (Lazy-loaded)
const StudentLayout = lazy(() => import('./student/layout/StudentLayout'))
const StudentDashboard = lazy(() => import('./student/pages/Dashboard'))
const OfflineClasses = lazy(() => import('./student/pages/OfflineClasses'))
const StudentCalendar = lazy(() => import('./student/pages/Calendar'))
const CompleteProfile = lazy(() => import('./student/pages/CompleteProfile'))
const StudentFeesPage = lazy(() => import('./student/pages/StudentFees'))

// Admin Imports (Lazy-loaded)
const AdminLayout = lazy(() => import('./admin/layout/AdminLayout'))
const AdminDashboard = lazy(() => import('./admin/pages/Dashboard'))
const ManageStudents = lazy(() => import('./admin/pages/Students'))
const StudentDetails = lazy(() => import('./admin/pages/StudentDetails'))
const AdminCourses = lazy(() => import('./admin/pages/Courses'))
const CourseForm = lazy(() => import('./admin/pages/CourseForm'))
const AdminCalendar = lazy(() => import('./admin/pages/Calendar'))
const ScheduleClass = lazy(() => import('./admin/pages/ScheduleClass'))
const AdminTeachers = lazy(() => import('./admin/pages/Teachers'))
const TeacherDetails = lazy(() => import('./admin/pages/TeacherDetails'))
const CourseStructureEditor = lazy(() => import('./admin/pages/CourseStructureEditor'))
const ClassManager = lazy(() => import('./admin/pages/ClassManager'))
const AdminClasses = lazy(() => import('./admin/pages/AdminClasses'))
const AdminClassDetails = lazy(() => import('./admin/pages/AdminClassDetails'))
const CreateTest = lazy(() => import('./admin/pages/CreateTest'))
const AdminTests = lazy(() => import('./admin/pages/Tests'))
const DiscountClaims = lazy(() => import('./admin/pages/DiscountClaims'))
const AdminFinance = lazy(() => import('./admin/pages/FinancialDashboard'))
const EnrollmentApplications = lazy(() => import('./admin/pages/EnrollmentApplications'))
const AdminScholarships = lazy(() => import('./admin/pages/AdminScholarships'))
const AdminGallery = lazy(() => import('./admin/pages/AdminGallery'))
const AdminHomeMedia = lazy(() => import('./admin/pages/AdminHomeMedia'))
const AdminPermissions = lazy(() => import('./admin/pages/AdminPermissions'))
const AdminAuditLogs = lazy(() => import('./admin/pages/AdminAuditLogs'))
const AdminEcosystem = lazy(() => import('./admin/pages/AdminEcosystem'))
const AdminMailbox = lazy(() => import('./admin/pages/AdminMailbox'))

// Teacher Imports (Lazy-loaded)
const TeacherLayout = lazy(() => import('./teacher/layout/TeacherLayout'))
const TeacherDashboard = lazy(() => import('./teacher/pages/Dashboard'))
const TeacherCalendar = lazy(() => import('./teacher/pages/Calendar'))
const ActiveClasses = lazy(() => import('./teacher/pages/ActiveClasses'))
const ManageClass = lazy(() => import('./teacher/pages/ManageClass'))
const TeacherExams = lazy(() => import('./teacher/pages/Exams'))
const StudentProgressTracker = lazy(() => import('./teacher/pages/StudentProgressTracker'))


// Simple Toast Component for global errors
const ErrorToast = () => {
  const [error, setError] = useState<string | null>(() => {
    if (typeof window === 'undefined') return null
    const hash = window.location.hash
    if (hash && hash.includes('error=')) {
      const params = new URLSearchParams(hash.substring(1))
      const errorDescription = params.get('error_description')
      if (errorDescription) {
        window.history.replaceState(null, '', window.location.pathname)
        return errorDescription.replace(/\+/g, ' ')
      }
    }
    return null
  })

  if (!error) return null

  return (
    <div className="fixed top-4 right-4 z-[1100] animate-in slide-in-from-right fade-in duration-300">
      <div className="bg-[#FFFFFF] border border-red-200 text-red-700 px-4 py-3 rounded-xl shadow-[0_14px_32px_-12px_rgba(15,23,42,0.18)] flex items-start gap-3 max-w-md">
        <AlertCircle className="mt-0.5 text-red-600 shrink-0" size={20} />
        <div>
          <h4 className="font-semibold text-sm text-[#0F172A]">Authentication Error</h4>
          <p className="text-sm text-red-700 mb-0">{error}</p>
        </div>
        <button
          onClick={() => setError(null)}
          className="text-slate-400 hover:text-slate-700 transition-colors ml-auto cursor-pointer"
        >
          <X size={20} />
        </button>
      </div>
    </div>
  )
}

const RouteAwareSuspenseFallback = ({ onAdminSubdomain }: { onAdminSubdomain: boolean }) => {
  const location = useLocation()
  const isHomeRoute = !onAdminSubdomain && location.pathname === '/'
  return isHomeRoute ? <HomePageSkeleton /> : <PageSkeleton />
}

import { ToastProvider } from './contexts/ToastContext'
import { ThemeProvider } from './contexts/ThemeContext'
import { ConsentProvider } from './contexts/ConsentContext'
import ToastContainer from './components/ui/ToastContainer'
import AppErrorBoundary from './components/ui/AppErrorBoundary'
import ScrollToTop from './components/common/ScrollToTop'
import CookieConsent from './components/common/CookieConsent'

function App() {
  const onAdminSubdomain = isAdminSubdomain()
  const inMainProduction = isMainProductionDomain()

  useEffect(() => {
    const bootOrb = document.getElementById('icst-boot-orb')
    if (!bootOrb) return
    bootOrb.style.opacity = '0'
    bootOrb.style.pointerEvents = 'none'
    const timer = window.setTimeout(() => {
      bootOrb.remove()
    }, 200)
    return () => window.clearTimeout(timer)
  }, [])

  const renderAdminChildRoutes = () => (
    <>
      <Route index element={<Navigate to="dashboard" replace />} />
      <Route path="dashboard" element={
        <ProtectedRoute requiredPermission="dashboard.view">
          <AdminDashboard />
        </ProtectedRoute>
      } />
      <Route path="mailbox" element={
        <ProtectedRoute requiredPermission="dashboard.view">
          <Suspense fallback={<PageSkeleton />}>
            <AdminMailbox />
          </Suspense>
        </ProtectedRoute>
      } />
      <Route path="students" element={
        <ProtectedRoute requiredPermission="students.view">
          <ManageStudents />
        </ProtectedRoute>
      } />
      <Route path="students/:id" element={
        <ProtectedRoute requiredPermission="students.view">
          <StudentDetails />
        </ProtectedRoute>
      } />
      <Route path="courses" element={
        <ProtectedRoute requiredPermission="courses.view">
          <AdminCourses />
        </ProtectedRoute>
      } />
      <Route path="courses/new" element={
        <ProtectedRoute requiredPermission="courses.create">
          <CourseForm />
        </ProtectedRoute>
      } />
      <Route path="courses/:id/edit" element={
        <ProtectedRoute requiredPermission="courses.update">
          <CourseForm />
        </ProtectedRoute>
      } />
      <Route path="courses/:id/structure" element={
        <ProtectedRoute requiredPermission="courses.structure.manage">
          <CourseStructureEditor />
        </ProtectedRoute>
      } />
      <Route path="courses/:id/classes" element={
        <ProtectedRoute requiredPermission="courses.view">
          <ClassManager />
        </ProtectedRoute>
      } />
      <Route path="classes" element={
        <ProtectedRoute requiredPermission="classes.view">
          <AdminClasses />
        </ProtectedRoute>
      } />
      <Route path="classes/:id" element={
        <ProtectedRoute requiredPermission="classes.view">
          <AdminClassDetails />
        </ProtectedRoute>
      } />
      <Route path="calendar" element={
        <ProtectedRoute requiredPermission="classes.schedule.manage">
          <AdminCalendar />
        </ProtectedRoute>
      } />
      <Route path="schedule" element={
        <ProtectedRoute requiredPermission="classes.schedule.manage">
          <ScheduleClass />
        </ProtectedRoute>
      } />
      <Route path="teachers" element={
        <ProtectedRoute requiredPermission="teachers.view">
          <AdminTeachers />
        </ProtectedRoute>
      } />
      <Route path="teachers/:id" element={
        <ProtectedRoute requiredPermission="teachers.view">
          <TeacherDetails />
        </ProtectedRoute>
      } />
      <Route path="tests" element={
        <ProtectedRoute requiredPermission="tests.view">
          <AdminTests />
        </ProtectedRoute>
      } />
      <Route path="tests/new" element={
        <ProtectedRoute requiredPermission="tests.create">
          <CreateTest />
        </ProtectedRoute>
      } />
      <Route path="tests/:id/edit" element={
        <ProtectedRoute requiredPermission="tests.update">
          <CreateTest />
        </ProtectedRoute>
      } />
      <Route path="finance" element={
        <ProtectedRoute requiredPermission="finance.view">
          <AdminFinance />
        </ProtectedRoute>
      } />
      <Route path="discount-claims" element={
        <ProtectedRoute requiredPermission="finance.view">
          <Suspense fallback={<PageSkeleton />}>
            <DiscountClaims />
          </Suspense>
        </ProtectedRoute>
      } />
      <Route path="enrollments" element={
        <ProtectedRoute requiredPermission="admissions.view">
          <EnrollmentApplications />
        </ProtectedRoute>
      } />
      <Route path="scholarships" element={
        <ProtectedRoute requiredPermission="scholarships.view">
          <Suspense fallback={<PageSkeleton />}>
            <AdminScholarships />
          </Suspense>
        </ProtectedRoute>
      } />
      <Route path="gallery" element={
        <ProtectedRoute requiredPermission="gallery.view">
          <Suspense fallback={<PageSkeleton />}>
            <AdminGallery />
          </Suspense>
        </ProtectedRoute>
      } />
      <Route path="home-media" element={
        <ProtectedRoute requiredPermission="home.media.manage">
          <Suspense fallback={<PageSkeleton />}>
            <AdminHomeMedia />
          </Suspense>
        </ProtectedRoute>
      } />
      <Route path="permissions" element={
        <ProtectedRoute requireSuperAdmin requiredPermission="permissions.manage">
          <Suspense fallback={<PageSkeleton />}>
            <AdminPermissions />
          </Suspense>
        </ProtectedRoute>
      } />
      <Route path="audit-logs" element={
        <ProtectedRoute requiredPermission="audit_logs.view">
          <Suspense fallback={<PageSkeleton />}>
            <AdminAuditLogs />
          </Suspense>
        </ProtectedRoute>
      } />
      <Route path="ecosystem" element={
        <ProtectedRoute requiredPermission="external_sites.view">
          <Suspense fallback={<PageSkeleton />}>
            <AdminEcosystem />
          </Suspense>
        </ProtectedRoute>
      } />
      <Route path="management-accounts" element={
        <ProtectedRoute requireSuperAdmin requiredPermission="admins.manage">
          <Suspense fallback={<PageSkeleton />}>
            <SuperAdminAccountManager />
          </Suspense>
        </ProtectedRoute>
      } />
    </>
  )

  return (
    <AuthProvider>
      <ToastProvider>
        <ConsentProvider>
        <Router>
          <ThemeProvider>
            <ScrollToTop />
            <AppErrorBoundary>
              <ErrorToast />
              <ToastContainer />
              <CookieConsent />

              <Suspense fallback={<RouteAwareSuspenseFallback onAdminSubdomain={onAdminSubdomain} />}>
                {onAdminSubdomain ? (
                  <Routes>
                    {/* Admin Subdomain Root Portal Layout with direct subpaths */}
                    <Route
                      element={
                        <ProtectedRoute requireAdmin>
                          <AppErrorBoundary fallbackTitle="Admin Portal Unavailable">
                            <AdminLayout />
                          </AppErrorBoundary>
                        </ProtectedRoute>
                      }
                    >
                      {renderAdminChildRoutes()}
                    </Route>

                    {/* Admin Subdomain Authentication & Security Routes */}
                    <Route path="/login" element={<AdminLogin />} />
                    <Route path="/reset-password" element={<ResetPassword />} />
                    <Route path="/force-password-change" element={
                      <ProtectedRoute>
                        <ForcePasswordChange />
                      </ProtectedRoute>
                    } />
                    <Route path="/quick-access" element={
                      <ProtectedRoute>
                        <div className="animate-in fade-in duration-300">
                          <QuickAccess />
                        </div>
                      </ProtectedRoute>
                    } />

                    {/* Backwards-Compatibility for legacy /admin and /admin/* paths */}
                    <Route path="/admin/login" element={<Navigate to="/login" replace />} />
                    <Route path="/admin" element={<Navigate to="/" replace />} />
                    <Route path="/admin/*" element={<AdminBackwardsCompatRedirect />} />
                    <Route path="/super-admin/accounts" element={<Navigate to="/management-accounts" replace />} />
                    <Route path="/super-admin/*" element={<Navigate to="/management-accounts" replace />} />

                    {/* Subdomain 404 Fallback */}
                    <Route path="*" element={<Navigate to="/" replace />} />
                  </Routes>
                ) : (
                  <Routes>
                    {/* Public Routes with MainLayout */}
                    <Route element={
                      <AppErrorBoundary fallbackTitle="Public Portal Error">
                        <MainLayout><Outlet /></MainLayout>
                      </AppErrorBoundary>
                    }>
                      <Route path="/" element={
                        <Suspense fallback={<HomePageSkeleton />}>
                          <Home />
                        </Suspense>
                      } />
                      <Route path="/courses/:courseId?" element={<CoursesPage />} />
                      <Route path="/enroll/:courseId" element={
                        <Suspense fallback={<PageSkeleton />}>
                          <EnrollmentForm />
                        </Suspense>
                      } />

                      <Route path="/notifications" element={<Notifications />} />
                      <Route path="/gallery" element={<Gallery />} />
                      <Route path="/scholarships" element={
                        <Suspense fallback={<PageSkeleton />}>
                          <ScholarshipsPage />
                        </Suspense>
                      } />

                      <Route path="/online-test" element={
                        <Suspense fallback={<PageSkeleton />}>
                          <OnlineTest />
                        </Suspense>
                      } />

                      <Route path="/online-test/:testId" element={
                        <Suspense fallback={<PageSkeleton />}>
                          <TestPlayer />
                        </Suspense>
                      } />

                      {/* Security Flow */}
                      <Route path="/force-password-change" element={
                        <ProtectedRoute>
                          <ForcePasswordChange />
                        </ProtectedRoute>
                      } />

                      <Route path="/about" element={<AboutUs />} />
                      <Route path="/privacy-policy" element={<PrivacyPolicy />} />
                      <Route path="/login" element={<Navigate to="/" replace />} />
                      <Route path="/teacher/login" element={<TeacherLogin />} />
                      <Route path="/staff/login" element={<StaffLogin />} />
                      <Route path="/reset-password" element={<ResetPassword />} />

                      {/* Dedicated 404 Not Found Route */}
                      <Route path="*" element={<NotFound />} />
                    </Route>

                    {/* Standalone Typing Practice Page */}
                    <Route path="/typing-practice" element={
                      <Suspense fallback={<PageSkeleton />}>
                        <TypingPractice />
                      </Suspense>
                    } />

                    {/* Quick Access - Protected but Shared */}
                    <Route path="/quick-access" element={
                      <ProtectedRoute>
                        <div className="animate-in fade-in duration-300">
                          <QuickAccess />
                        </div>
                      </ProtectedRoute>
                    } />
                    <Route path="/student" element={
                      <ProtectedRoute requireStudent>
                        <AppErrorBoundary fallbackTitle="Student Portal Unavailable">
                          <StudentLayout />
                        </AppErrorBoundary>
                      </ProtectedRoute>
                    }>
                      <Route index element={<Navigate to="dashboard" replace />} />
                      <Route path="dashboard" element={<StudentDashboard />} />
                      <Route path="offline-classes" element={<OfflineClasses />} />
                      <Route path="calendar" element={<StudentCalendar />} />
                      <Route path="tests" element={<OnlineTest isStudentPortal />} />
                      <Route path="tests/:testId" element={<TestPlayer />} />
                      <Route path="fees" element={<StudentFeesPage />} />
                      <Route path="complete-profile" element={<CompleteProfile />} />
                    </Route>

                    {/* Standalone Connect Page */}
                    <Route path="/connect" element={<Connect />} />

                    {/* Admin Routes on Main Domain */}
                    {inMainProduction ? (
                      <>
                        <Route path="/admin/login" element={<AdminDomainRedirect />} />
                        <Route path="/admin" element={<AdminDomainRedirect />} />
                        <Route path="/admin/*" element={<AdminDomainRedirect />} />
                        <Route path="/super-admin/*" element={<AdminDomainRedirect />} />
                      </>
                    ) : (
                      <>
                        <Route path="/admin/login" element={<AdminLogin />} />
                        <Route path="/admin" element={
                          <ProtectedRoute requireAdmin>
                            <AppErrorBoundary fallbackTitle="Admin Portal Unavailable">
                              <AdminLayout />
                            </AppErrorBoundary>
                          </ProtectedRoute>
                        }>
                          {renderAdminChildRoutes()}
                        </Route>
                        <Route path="/super-admin/accounts" element={<Navigate to="/admin/management-accounts" replace />} />
                        <Route path="/super-admin/*" element={<Navigate to="/admin/management-accounts" replace />} />
                      </>
                    )}

                    {/* Teacher Routes - Independent Layout */}
                    <Route path="/teacher" element={
                      <ProtectedRoute requireTeacher>
                        <AppErrorBoundary fallbackTitle="Teacher Portal Unavailable">
                          <TeacherLayout />
                        </AppErrorBoundary>
                      </ProtectedRoute>
                    }>
                      <Route index element={<Navigate to="dashboard" replace />} />
                      <Route path="dashboard" element={
                        <ProtectedRoute requiredPermission="dashboard.view">
                          <TeacherDashboard />
                        </ProtectedRoute>
                      } />
                      <Route path="calendar" element={
                        <ProtectedRoute requiredPermission="classes.schedule.manage">
                          <TeacherCalendar />
                        </ProtectedRoute>
                      } />
                      <Route path="active-classes" element={
                        <ProtectedRoute requiredPermission="classes.view">
                          <ActiveClasses />
                        </ProtectedRoute>
                      } />
                      <Route path="classes/:courseId" element={
                        <ProtectedRoute requiredPermission="classes.view">
                          <ManageClass />
                        </ProtectedRoute>
                      } />
                      <Route path="classes/:studentId/:courseId" element={
                        <ProtectedRoute requiredPermission="classes.view">
                          <StudentProgressTracker />
                        </ProtectedRoute>
                      } />
                      <Route path="exams" element={
                        <ProtectedRoute requiredPermission="tests.view">
                          <TeacherExams />
                        </ProtectedRoute>
                      } />
                      <Route path="payslips" element={
                        <ProtectedRoute requiredPermission="payroll.view">
                          <Suspense fallback={<PageSkeleton />}>
                            <MyPayslips />
                          </Suspense>
                        </ProtectedRoute>
                      } />
                    </Route>

                    {/* Multi-Role Staff Routes - Independent Layout */}
                    <Route path="/staff" element={
                      <ProtectedRoute requireStaff>
                        <AppErrorBoundary fallbackTitle="Staff Portal Unavailable">
                          <StaffLayout />
                        </AppErrorBoundary>
                      </ProtectedRoute>
                    }>
                      <Route index element={<Navigate to="reception" replace />} />
                      <Route path="reception" element={
                        <ProtectedRoute requiredPermission="dashboard.view">
                          <ReceptionDashboard />
                        </ProtectedRoute>
                      } />
                      <Route path="reception/payslips" element={
                        <ProtectedRoute requiredPermission="payroll.view">
                          <MyPayslips />
                        </ProtectedRoute>
                      } />
                      <Route path="lab" element={
                        <ProtectedRoute requiredPermission="dashboard.view">
                          <LabDashboard />
                        </ProtectedRoute>
                      } />
                      <Route path="lab/payslips" element={
                        <ProtectedRoute requiredPermission="payroll.view">
                          <MyPayslips />
                        </ProtectedRoute>
                      } />
                      <Route path="maintenance" element={
                        <ProtectedRoute requiredPermission="dashboard.view">
                          <MaintenanceDashboard />
                        </ProtectedRoute>
                      } />
                      <Route path="maintenance/payslips" element={
                        <ProtectedRoute requiredPermission="payroll.view">
                          <MyPayslips />
                        </ProtectedRoute>
                      } />
                      <Route path="payslips" element={
                        <ProtectedRoute requiredPermission="payroll.view">
                          <MyPayslips />
                        </ProtectedRoute>
                      } />
                    </Route>

                    {/* Super Admin Direct Gateway */}
                    <Route path="/super-admin/accounts" element={<Navigate to="/admin/management-accounts" replace />} />

                    {/* Global 404 Catch-All Route */}
                    <Route path="*" element={
                      <MainLayout>
                        <NotFound />
                      </MainLayout>
                    } />

                  </Routes>
                )}
              </Suspense>
          </AppErrorBoundary>
          </ThemeProvider>
        </Router>
        </ConsentProvider>
        </ToastProvider>
      </AuthProvider>
  )
}

export default App
