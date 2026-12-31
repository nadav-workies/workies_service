import { lazy, Suspense, useEffect } from 'react';
import campaigns from '@/components/landing/campaigns';
const ThankYou = lazy(() => import('@/pages/ThankYou'));
import { Toaster } from "@/components/ui/toaster"
import AccessibilityMenu from '@/components/a11y/AccessibilityMenu';
import { QueryClientProvider } from '@tanstack/react-query'
import { queryClientInstance } from '@/lib/query-client'
import { BrowserRouter as Router, Route, Routes, Navigate, useLocation } from 'react-router-dom';
import PageNotFound from './lib/PageNotFound';
import { AuthProvider, useAuth } from '@/lib/AuthContext';
import '@/lib/viewAs';
import UserNotRegisteredError from '@/components/UserNotRegisteredError';
import ProtectedRoute from '@/components/ProtectedRoute';
const Login = lazy(() => import('@/pages/Login'));
const Register = lazy(() => import('@/pages/Register'));
const ForgotPassword = lazy(() => import('@/pages/ForgotPassword'));
const ResetPassword = lazy(() => import('@/pages/ResetPassword'));
import AppLayout from '@/components/layout/AppLayout';
const Dashboard = lazy(() => import('@/pages/Dashboard'));
const Home = lazy(() => import('@/pages/Home'));
const Tickets = lazy(() => import('@/pages/Tickets'));
const NewTicket = lazy(() => import('@/pages/NewTicket'));
const TicketDetail = lazy(() => import('@/pages/TicketDetail'));
const SLAReport = lazy(() => import('@/pages/SLAReport'));
const SLASettings = lazy(() => import('@/pages/SLASettings'));
const NotificationSettings = lazy(() => import('@/pages/NotificationSettings'));
const ServiceMapPage = lazy(() => import('@/pages/ServiceMapPage'));
const FeedbackSurvey = lazy(() => import('@/pages/FeedbackSurvey'));
const SurveyResponses = lazy(() => import('@/pages/SurveyResponses'));
const ResetTestData = lazy(() => import('@/pages/ResetTestData'));
const CleaningReport = lazy(() => import('@/pages/CleaningReport'));
const UsersManagement = lazy(() => import('@/pages/UsersManagement'));
const PermissionsManagement = lazy(() => import('@/pages/PermissionsManagement'));
const OnboardingManagement = lazy(() => import('@/pages/OnboardingManagement'));
const OnboardingDetail = lazy(() => import('@/pages/OnboardingDetail'));
const MyOnboarding = lazy(() => import('@/pages/MyOnboarding'));
const OnboardingAccessPage = lazy(() => import('@/pages/OnboardingAccessPage'));
const CommunityContent = lazy(() => import('@/pages/CommunityContent'));
const MaintenancePlan = lazy(() => import('@/pages/MaintenancePlan'));
const ReferralPage = lazy(() => import('@/pages/ReferralPage'));
const Podcast = lazy(() => import('@/pages/Podcast'));
const PublicReferralPage = lazy(() => import('@/pages/PublicReferralPage'));
const DailyOffice = lazy(() => import('@/pages/DailyOffice'));
const LandingPages = lazy(() => import('@/pages/LandingPages'));
const HRMeetup = lazy(() => import('@/pages/HRMeetup'));
const LandingPageManage = lazy(() => import('@/pages/LandingPageManage'));
const ClientLogos = lazy(() => import('@/pages/ClientLogos'));
const Messages = lazy(() => import('@/pages/Messages'));
const MailingLists = lazy(() => import('@/pages/MailingLists'));
const MailingHub = lazy(() => import('@/pages/MailingHub'));
const Unsubscribe = lazy(() => import('@/pages/Unsubscribe'));
const OAuthConsent = lazy(() => import('@/pages/OAuthConsent'));
const EventRsvp = lazy(() => import('@/pages/EventRsvp'));
const WorkiesEvents = lazy(() => import('@/pages/WorkiesEvents'));
const SpacesCatalog = lazy(() => import('@/pages/SpacesCatalog'));
const SpacesCatalogShare = lazy(() => import('@/pages/SpacesCatalogShare'));
const CateringOrderPage = lazy(() => import('@/pages/CateringOrderPage'));
const CateringManagement = lazy(() => import('@/pages/CateringManagement'));
const EventorGame = lazy(() => import('@/pages/EventorGame'));
const EventorGameHost = lazy(() => import('@/pages/EventorGameHost'));
const RoomBooking = lazy(() => import('@/pages/RoomBooking'));
const RoomBookingManage = lazy(() => import('@/pages/RoomBookingManage'));
const BookSpace = lazy(() => import('@/pages/BookSpace'));
const BookingStatus = lazy(() => import('@/pages/BookingStatus'));
const BookNew = lazy(() => import('@/pages/guest-aio/BookNew'));
const BookingResult = lazy(() => import('@/pages/guest-aio/BookingResult'));
const Welcome = lazy(() => import('@/pages/guest-aio/Welcome'));
const GuestArea = lazy(() => import('@/pages/GuestArea'));
const Mfa = lazy(() => import('@/pages/Mfa'));
const Guide = lazy(() => import('@/pages/Guide'));
const GuideShare = lazy(() => import('@/pages/GuideShare'));
const BookingEmails = lazy(() => import('@/pages/BookingEmails'));
import WorkiesAI from '@/pages/WorkiesAI';
const ClaudeMarketing = lazy(() => import('@/pages/ClaudeMarketing'));
const ClaudeMeeting3 = lazy(() => import('@/pages/ClaudeMeeting3'));


// Someone who is not signed in and opens the service address lands on the entry page, not on a sign-in form.
// Any other protected page still asks to sign in.
const SignedOut = () => {
  const { pathname } = useLocation();
  return <Navigate to={pathname === '/' ? '/welcome' : '/login'} replace />;
};

const PUBLIC_ROUTES = ['/feedback', '/onboarding/access', '/referral-share', '/daily-office', '/podcast', '/workies-ai', '/hr-meetup', '/thank-you', '/unsubscribe', '/oauth/consent', '/rsvp', '/catering-order', '/workies-events', '/eventor-game', '/book', '/claude-marketing', '/catalog', '/welcome'];
// '/book' also covers '/booking-emails', the public page behind the mute link in booking emails.

const AuthenticatedApp = () => {
  const { isLoadingAuth, isLoadingPublicSettings, authError, navigateToLogin } = useAuth();
  const location = useLocation();
  const isPublicRoute = PUBLIC_ROUTES.some(p => location.pathname.startsWith(p));
  useEffect(() => {
    const landing = Object.values(campaigns).some(c => c.path === location.pathname) || location.pathname.startsWith('/thank-you');
    if (landing) window.startLandingGTM?.();
    else if (window.landingGTMLoaded) window.location.reload();
  }, [location.pathname]);

  const isStaticLanding = location.pathname.startsWith('/workies-ai');
  if (!isStaticLanding && (isLoadingPublicSettings || (isLoadingAuth && !isPublicRoute))) {
    return (
      <div className="fixed inset-0 flex items-center justify-center bg-background">
        <div className="w-8 h-8 border-4 border-primary/20 border-t-primary rounded-full animate-spin"></div>
      </div>
    );
  }

  if (isStaticLanding) return <WorkiesAI />;

  if (authError && !isPublicRoute) {
    if (authError.type === 'user_not_registered') return <UserNotRegisteredError />;
    if (authError.type === 'auth_required') { navigateToLogin(); return null; }
  }

  return (
    <Suspense fallback={<div className="fixed inset-0 flex items-center justify-center bg-background">
          <div className="w-8 h-8 border-4 border-primary/20 border-t-primary rounded-full animate-spin"></div>
        </div>}>
    <Routes>
      <Route path="/login" element={<Login />} />
      <Route path="/register" element={<Register />} />
      <Route path="/forgot-password" element={<ForgotPassword />} />
      <Route path="/reset-password" element={<ResetPassword />} />
      <Route path="/mfa" element={<Mfa />} />
      <Route element={<ProtectedRoute unauthenticatedElement={<SignedOut />} />}>
        <Route path="/eventor-game/host" element={<EventorGameHost />} />
        <Route path="/my-bookings" element={<GuestArea />} />
        <Route element={<AppLayout />}>
          <Route path="/" element={<Home />} />
          <Route path="/dashboard" element={<Dashboard />} />
          <Route path="/tickets" element={<Tickets />} />
          <Route path="/tickets/new" element={<NewTicket />} />
          <Route path="/tickets/:id" element={<TicketDetail />} />
          <Route path="/sla-report" element={<SLAReport />} />
          <Route path="/sla-settings" element={<SLASettings />} />
          <Route path="/notification-settings" element={<NotificationSettings />} />
          <Route path="/messages" element={<Messages />} />
          <Route path="/service-map" element={<ServiceMapPage />} />
          <Route path="/survey-responses" element={<SurveyResponses />} />
          <Route path="/reset-test-data" element={<ResetTestData />} />
          <Route path="/cleaning-report" element={<CleaningReport />} />
          <Route path="/users" element={<UsersManagement />} />
          <Route path="/permissions" element={<PermissionsManagement />} />
          <Route path="/onboarding" element={<OnboardingManagement />} />
          <Route path="/onboarding/:id" element={<OnboardingDetail />} />
          <Route path="/my-onboarding" element={<MyOnboarding />} />
          <Route path="/community-content" element={<CommunityContent />} />
          <Route path="/maintenance-plan" element={<MaintenancePlan />} />
          <Route path="/friend-referral" element={<ReferralPage />} />
          <Route path="/referrals-report" element={<Navigate to="/landing-pages/referral" replace />} />
          <Route path="/landing-pages" element={<LandingPages />} />
          <Route path="/mailing-lists" element={<MailingLists />} />
          <Route path="/mailing" element={<Navigate to="/mailing/dashboard" replace />} />
          <Route path="/mailing/:section" element={<MailingHub />} />
          <Route path="/mailing/:section/:id" element={<MailingHub />} />
          <Route path="/landing-pages/client-logos" element={<ClientLogos />} />
          <Route path="/landing-pages/:campaign" element={<LandingPageManage />} />
          <Route path="/leads" element={<Navigate to="/landing-pages/office" replace />} />
          <Route path="/catering" element={<CateringManagement />} />
          <Route path="/spaces-catalog" element={<SpacesCatalogShare />} />
          <Route path="/guide" element={<Guide />} />
          <Route path="/room-booking" element={<RoomBooking />} />
          <Route path="/room-booking/manage" element={<RoomBookingManage />} />
        </Route>
      </Route>
      <Route path="/onboarding/access/:token" element={<OnboardingAccessPage />} />
      <Route path="/g/:token" element={<GuideShare />} />
      <Route path="/feedback/:token" element={<FeedbackSurvey />} />
      <Route path="/referral-share" element={<PublicReferralPage />} />
      <Route path="/daily-office" element={<DailyOffice />} />
      <Route path="/podcast" element={<Podcast />} />
      <Route path="/hr-meetup" element={<HRMeetup />} />
      <Route path="/thank-you" element={<ThankYou />} />
      <Route path="/unsubscribe" element={<Unsubscribe />} />
      <Route path="/oauth/consent" element={<OAuthConsent />} />
      <Route path="/rsvp" element={<EventRsvp />} />
      <Route path="/catering-order/:token" element={<CateringOrderPage />} />
      <Route path="/workies-events" element={<WorkiesEvents />} />
      <Route path="/catalog" element={<SpacesCatalog />} />
      <Route path="/eventor-game" element={<EventorGame />} />
      <Route path="/book" element={<BookSpace />} />
      <Route path="/book-new" element={<BookNew />} />
      <Route path="/booking" element={<BookingResult />} />
      <Route path="/welcome" element={<Welcome />} />
      <Route path="/booking-emails" element={<BookingEmails />} />
      <Route path="/book/:token" element={<BookingStatus />} />
      {Object.values(campaigns).filter(c => c.thankYou).map(c => <Route key={c.thankYou} path={c.thankYou} element={<ThankYou />} />)}
      <Route path="/workies-ai" element={<WorkiesAI />} />
      <Route path="/claude-marketing" element={<ClaudeMarketing />} />
      <Route path="/claude-marketing-3" element={<ClaudeMeeting3 />} />
      <Route path="*" element={<PageNotFound />} />
    </Routes>
    </Suspense>
  );
};

function App() {
  return (
    <AuthProvider>
      <QueryClientProvider client={queryClientInstance}>
        <Router>
          <AuthenticatedApp />
        </Router>
        <Toaster />
        <AccessibilityMenu />
      </QueryClientProvider>
    </AuthProvider>
  );
}

export default App;