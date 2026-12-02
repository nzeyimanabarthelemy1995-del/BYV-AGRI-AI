import { Toaster } from "@/components/ui/toaster"
import { QueryClientProvider } from '@tanstack/react-query'
import { queryClientInstance } from '@/lib/query-client'
import { BrowserRouter as Router, Route, Routes, Navigate } from 'react-router-dom';
import PageNotFound from './lib/PageNotFound';
import { AuthProvider, useAuth } from '@/lib/AuthContext';
import UserNotRegisteredError from '@/components/UserNotRegisteredError';
import ScrollToTop from './components/ScrollToTop';
import ProtectedRoute from '@/components/ProtectedRoute';
import { I18nProvider } from '@/i18n';
import AppLayout from '@/components/AppLayout';
import Login from '@/pages/Login';
import Register from '@/pages/Register';
import ForgotPassword from '@/pages/ForgotPassword';
import ResetPassword from '@/pages/ResetPassword';
import Home from '@/pages/Home';
import MyFarm from '@/pages/MyFarm';
import Crops from '@/pages/Crops';
import CropDetail from '@/pages/CropDetail';
import Livestock from '@/pages/Livestock';
import LivestockDetail from '@/pages/LivestockDetail';
import Health from '@/pages/Health';
import Feed from '@/pages/Feed';
import Inventory from '@/pages/Inventory';
import Tasks from '@/pages/Tasks';
import Organization from '@/pages/Organization';
import Executive from '@/pages/Executive';
import OrgGuard from '@/components/shared/OrgGuard';
import ModulePlaceholder from '@/pages/ModulePlaceholder';
import Fields from '@/pages/Fields';
import Weather from '@/pages/Weather';
import Agriculture from '@/pages/Agriculture';
import AgricultureKnowledge from '@/pages/AgricultureKnowledge';
import LivestockCategory from '@/components/livestock/LivestockCategory';
import AcademyDashboard from '@/pages/academy/AcademyDashboard';
import Courses from '@/pages/academy/Courses';
import CourseDetail from '@/pages/academy/CourseDetail';
import LessonView from '@/pages/academy/LessonView';
import MyLearning from '@/pages/academy/MyLearning';
import AssessmentTake from '@/pages/academy/AssessmentTake';
import Certificates from '@/pages/academy/Certificates';
import CertificateVerify from '@/pages/academy/CertificateVerify';
import Onboarding from '@/pages/Onboarding';
import Profile from '@/pages/Profile';
import Settings from '@/pages/Settings';
import Subscription from '@/pages/Subscription';
import SubscriptionPlans from '@/pages/subscription/Plans';
import SubscriptionHistory from '@/pages/subscription/History';
import Seasons from '@/pages/farm/Seasons';
import CropCycles from '@/pages/farm/CropCycles';
import FarmActivities from '@/pages/farm/Activities';
import Harvest from '@/pages/farm/Harvest';
import FarmFinance from '@/pages/farm/Finance';
import FarmPlanning from '@/pages/farm/Planning';
import AIFarmer from '@/pages/farm/AIFarmer';
import AgricultureKnowledgeDetail from '@/pages/AgricultureKnowledgeDetail';
import KnowledgeCreate from '@/pages/knowledge/KnowledgeCreate';
import KnowledgeEdit from '@/pages/knowledge/KnowledgeEdit';
import BooksLibrary from '@/pages/books/BooksLibrary';
import BookDetail from '@/pages/books/BookDetail';
import BookReader from '@/pages/books/BookReader';
import ChapterReader from '@/pages/books/ChapterReader';
import MyLibrary from '@/pages/books/MyLibrary';
import AgricultureSearch from '@/pages/books/AgricultureSearch';
import Checkout from '@/pages/commerce/Checkout';
import Orders from '@/pages/commerce/Orders';
import OrderDetail from '@/pages/commerce/OrderDetail';
import MyPurchases from '@/pages/commerce/MyPurchases';
import CommerceDashboard from '@/pages/commerce/CommerceDashboard';
import AdminProducts from '@/pages/commerce/AdminProducts';
import AdminOrders from '@/pages/commerce/AdminOrders';
import AdminOrderDetail from '@/pages/commerce/AdminOrderDetail';
import AdminPayments from '@/pages/commerce/AdminPayments';
import AdminEntitlements from '@/pages/commerce/AdminEntitlements';
import AdminTransactions from '@/pages/commerce/AdminTransactions';
import Invoices from '@/pages/commerce/Invoices';
import Revenue from '@/pages/commerce/Revenue';
import MarketplaceDashboard from '@/pages/marketplace/MarketplaceDashboard';
import MarketplaceProducts from '@/pages/marketplace/MarketplaceProducts';
import MarketplaceProductDetail from '@/pages/marketplace/MarketplaceProductDetail';
import MarketplaceCategories from '@/pages/marketplace/MarketplaceCategories';
import MarketplaceSellers from '@/pages/marketplace/MarketplaceSellers';
import MarketplaceSellerDetail from '@/pages/marketplace/MarketplaceSellerDetail';
import MarketplaceSell from '@/pages/marketplace/MarketplaceSell';
import MyListings from '@/pages/marketplace/MyListings';
import MarketplaceOrders from '@/pages/marketplace/MarketplaceOrders';
import AdminMarketplace from '@/pages/marketplace/AdminMarketplace';
import AdminListings from '@/pages/marketplace/AdminListings';
import AdminSellers from '@/pages/marketplace/AdminSellers';
import AdminReviews from '@/pages/marketplace/AdminReviews';
import OnboardingGuard from '@/components/shared/OnboardingGuard';
// Add page imports here

const AuthenticatedApp = () => {
  const { isLoadingAuth, isLoadingPublicSettings, authError, navigateToLogin } = useAuth();

  // Show loading spinner while checking app public settings or auth
  if (isLoadingPublicSettings || isLoadingAuth) {
    return (
      <div className="fixed inset-0 flex items-center justify-center">
        <div className="w-8 h-8 border-4 border-slate-200 border-t-slate-800 rounded-full animate-spin"></div>
      </div>
    );
  }

  // Handle authentication errors
  if (authError) {
    if (authError.type === 'user_not_registered') {
      return <UserNotRegisteredError />;
    } else if (authError.type === 'auth_required') {
      // Redirect to login automatically
      navigateToLogin();
      return null;
    }
  }

  // Render the main app
  return (
    <Routes>
      {/* Auth routes */}
      <Route path="/login" element={<Login />} />
      <Route path="/register" element={<Register />} />
      <Route path="/forgot-password" element={<ForgotPassword />} />
      <Route path="/reset-password" element={<ResetPassword />} />

      {/* Protected application routes */}
      <Route element={<ProtectedRoute unauthenticatedElement={<Navigate to="/login" replace />} />}>
        <Route path="/onboarding" element={<Onboarding />} />
      <Route element={<AppLayout />}>
        {/* Account routes — always reachable even if onboarding is incomplete */}
        <Route path="/profile" element={<Profile />} />
        <Route path="/settings" element={<Settings />} />
        <Route path="/subscription" element={<Subscription />} />
        <Route path="/subscription/plans" element={<SubscriptionPlans />} />
        <Route path="/subscription/history" element={<SubscriptionHistory />} />
        <Route path="/checkout/:productId" element={<Checkout />} />
        <Route path="/orders" element={<Orders />} />
        <Route path="/orders/:id" element={<OrderDetail />} />
        <Route path="/my-purchases" element={<MyPurchases />} />
        <Route path="/commerce" element={<CommerceDashboard />} />
        <Route path="/commerce/products" element={<AdminProducts />} />
        <Route path="/commerce/orders" element={<AdminOrders />} />
        <Route path="/commerce/orders/:id" element={<AdminOrderDetail />} />
        <Route path="/commerce/payments" element={<AdminPayments />} />
        <Route path="/commerce/entitlements" element={<AdminEntitlements />} />
        <Route path="/commerce/transactions" element={<AdminTransactions />} />
        <Route path="/commerce/invoices" element={<Invoices />} />
        <Route path="/commerce/revenue" element={<Revenue />} />
        {/* All other routes require completed onboarding (admins bypass; legacy
            users with no profile are not blocked) */}
        <Route element={<OnboardingGuard />}>
          <Route path="/" element={<Home />} />
          <Route path="/farm" element={<MyFarm />} />
          <Route element={<OrgGuard />}>
            <Route path="/fields" element={<Fields />} />
            <Route path="/crops" element={<Crops />} />
            <Route path="/crops/:id" element={<CropDetail />} />
            <Route path="/livestock" element={<Livestock />} />
            <Route path="/livestock/cattle" element={<LivestockCategory species="cattle" />} />
            <Route path="/livestock/goats" element={<LivestockCategory species="goats" />} />
            <Route path="/livestock/sheep" element={<LivestockCategory species="sheep" />} />
            <Route path="/livestock/pigs" element={<LivestockCategory species="pigs" />} />
            <Route path="/livestock/poultry" element={<LivestockCategory species="poultry" />} />
            <Route path="/livestock/rabbits" element={<LivestockCategory species="rabbits" />} />
            <Route path="/livestock/fish" element={<LivestockCategory species="fish" />} />
            <Route path="/livestock/bees" element={<LivestockCategory species="bees" />} />
            <Route path="/livestock/:id" element={<LivestockDetail />} />
            <Route path="/health" element={<Health />} />
            <Route path="/feed" element={<Feed />} />
            <Route path="/inventory" element={<Inventory />} />
            <Route path="/tasks" element={<Tasks />} />
            <Route path="/agriculture/knowledge" element={<AgricultureKnowledge />} />
            <Route path="/agriculture/knowledge/create" element={<KnowledgeCreate />} />
            <Route path="/agriculture/knowledge/:id/edit" element={<KnowledgeEdit />} />
            <Route path="/agriculture/knowledge/:id" element={<AgricultureKnowledgeDetail />} />
            <Route path="/agriculture/books" element={<BooksLibrary />} />
            <Route path="/agriculture/books/my-library" element={<MyLibrary />} />
            <Route path="/agriculture/books/search" element={<AgricultureSearch />} />
            <Route path="/agriculture/books/:id" element={<BookDetail />} />
            <Route path="/agriculture/books/:id/read" element={<BookReader />} />
            <Route path="/agriculture/books/:id/chapter/:chapterId" element={<ChapterReader />} />
            <Route path="/agriculture/seasons" element={<Seasons />} />
            <Route path="/agriculture/cycles" element={<CropCycles />} />
            <Route path="/agriculture/activities" element={<FarmActivities />} />
            <Route path="/agriculture/harvest" element={<Harvest />} />
            <Route path="/agriculture/finance" element={<FarmFinance />} />
            <Route path="/agriculture/planning" element={<FarmPlanning />} />
            <Route path="/agriculture/ai" element={<AIFarmer />} />
          </Route>
          <Route path="/weather" element={<Weather />} />
          <Route path="/agriculture" element={<Agriculture />} />
          <Route path="/finance" element={<ModulePlaceholder />} />
          <Route path="/executive" element={<Executive />} />
          <Route path="/organization" element={<Organization />} />
          <Route path="/assistant" element={<ModulePlaceholder />} />
          <Route path="/academy" element={<AcademyDashboard />} />
          <Route path="/academy/courses" element={<Courses />} />
          <Route path="/academy/courses/:courseId" element={<CourseDetail />} />
          <Route path="/academy/lessons/:lessonId" element={<LessonView />} />
          <Route path="/academy/my-learning" element={<MyLearning />} />
          <Route path="/academy/assessments/:assessmentId" element={<AssessmentTake />} />
          <Route path="/academy/certificates" element={<Certificates />} />
          <Route path="/certificates/:verificationId" element={<CertificateVerify />} />
          <Route path="/experts" element={<ModulePlaceholder />} />
          <Route path="/marketplace" element={<MarketplaceDashboard />} />
          <Route path="/marketplace/products" element={<MarketplaceProducts />} />
          <Route path="/marketplace/products/:id" element={<MarketplaceProductDetail />} />
          <Route path="/marketplace/categories" element={<MarketplaceCategories />} />
          <Route path="/marketplace/sellers" element={<MarketplaceSellers />} />
          <Route path="/marketplace/sellers/:id" element={<MarketplaceSellerDetail />} />
          <Route path="/marketplace/sell" element={<MarketplaceSell />} />
          <Route path="/marketplace/my-listings" element={<MyListings />} />
          <Route path="/marketplace/orders" element={<MarketplaceOrders />} />
          <Route path="/marketplace/admin" element={<AdminMarketplace />} />
          <Route path="/marketplace/admin/listings" element={<AdminListings />} />
          <Route path="/marketplace/admin/sellers" element={<AdminSellers />} />
          <Route path="/marketplace/admin/reviews" element={<AdminReviews />} />
          <Route path="/processing" element={<ModulePlaceholder />} />
          <Route path="/reports" element={<ModulePlaceholder />} />
          <Route path="/analytics" element={<ModulePlaceholder />} />
          <Route path="/menu" element={<ModulePlaceholder />} />
          <Route path="/m/:key" element={<ModulePlaceholder />} />
        </Route>
      </Route>
      </Route>

      <Route path="*" element={<PageNotFound />} />
    </Routes>
  );
};


function App() {

  return (
    <AuthProvider>
      <I18nProvider>
        <QueryClientProvider client={queryClientInstance}>
          <Router>
            <ScrollToTop />
            <AuthenticatedApp />
          </Router>
          <Toaster />
        </QueryClientProvider>
      </I18nProvider>
    </AuthProvider>
  )
}

export default App