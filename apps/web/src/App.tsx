import { BrowserRouter, Routes, Route, Link } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { Header } from './components/layout/Header';
import { RequireAuth } from './components/auth/RequireAuth';
import { PublicOnlyRoute } from './components/auth/PublicOnlyRoute';
import { LoginPage } from './features/auth/LoginPage';
import { RegisterPage } from './features/auth/RegisterPage';
import { AuthCallbackPage } from './features/auth/AuthCallbackPage';
import { ForgotPasswordPage } from './features/auth/ForgotPasswordPage';
import { ResetPasswordPage } from './features/auth/ResetPasswordPage';
import { ProfilePage } from './features/profile/ProfilePage';
import { DashboardPage } from './features/dashboard/DashboardPage';
import { MarketplaceBrowsePage } from './features/marketplace/MarketplaceBrowsePage';
import { ListingDetailPage } from './features/marketplace/ListingDetailPage';
import { HostOnboardingPage } from './features/host/HostOnboardingPage';
import { HostDashboardPage } from './features/host/HostDashboardPage';
import { CreateListingPage } from './features/listings/CreateListingPage';
import { EditListingPage } from './features/listings/EditListingPage';
import {
  AdminRouteGuard,
  AdminLayout,
  AdminDashboardOverviewPage,
  HostVerificationListPage,
  HostVerificationDetailPage,
  ListingModerationListPage,
  ListingModerationDetailPage,
  UserManagementListPage,
  CategoryManagementPage,
  AuditLogViewerPage,
  AdminDisputesPage,
} from './features/admin';
import {
  MyBookingsPage,
  BookingDetailPage,
  BookingConfirmationPage,
} from './features/bookings';
import {
  HostBookingsDashboardPage,
  HostBookingDetailPage,
  HostAvailabilityPage,
} from './features/host-bookings';
import {
  CustomerInventoryPage,
  HostInventoryInspectionPage,
} from './features/inventory';

export function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <div className="min-h-screen bg-[#FEF9F6] font-sans antialiased flex flex-col">
          <Header />

          <main className="flex-1">
            <Routes>
              {/* Public Branding Home & Protected Marketplace Browse */}
              <Route path="/" element={<MarketplaceBrowsePage />} />
              <Route
                path="/browse"
                element={
                  <RequireAuth>
                    <MarketplaceBrowsePage />
                  </RequireAuth>
                }
              />
              <Route path="/listings/:id" element={<ListingDetailPage />} />

              {/* Guest Only Auth Routes */}
              <Route
                path="/login"
                element={
                  <PublicOnlyRoute>
                    <LoginPage />
                  </PublicOnlyRoute>
                }
              />
              <Route
                path="/register"
                element={
                  <PublicOnlyRoute>
                    <RegisterPage />
                  </PublicOnlyRoute>
                }
              />
              <Route
                path="/forgot-password"
                element={
                  <PublicOnlyRoute>
                    <ForgotPasswordPage />
                  </PublicOnlyRoute>
                }
              />

              {/* Password Reset Route (handles recovery tokens directly) */}
              <Route
                path="/reset-password"
                element={<ResetPasswordPage />}
              />

              {/* Email Link Confirmation Callback Route */}
              <Route
                path="/auth/callback"
                element={<AuthCallbackPage />}
              />
              <Route
                path="/dashboard"
                element={
                  <RequireAuth>
                    <DashboardPage />
                  </RequireAuth>
                }
              />
              <Route
                path="/profile"
                element={
                  <RequireAuth>
                    <ProfilePage />
                  </RequireAuth>
                }
              />

              {/* Customer Booking Management */}
              <Route
                path="/bookings"
                element={
                  <RequireAuth>
                    <MyBookingsPage />
                  </RequireAuth>
                }
              />
              <Route
                path="/bookings/:id"
                element={
                  <RequireAuth>
                    <BookingDetailPage />
                  </RequireAuth>
                }
              />
              <Route
                path="/bookings/:id/inventory"
                element={
                  <RequireAuth>
                    <CustomerInventoryPage />
                  </RequireAuth>
                }
              />
              <Route
                path="/bookings/:id/confirmation"
                element={
                  <RequireAuth>
                    <BookingConfirmationPage />
                  </RequireAuth>
                }
              />

              {/* Host Workspaces & Listing Management */}
              <Route
                path="/host/onboarding"
                element={
                  <RequireAuth>
                    <HostOnboardingPage />
                  </RequireAuth>
                }
              />
              <Route
                path="/host/dashboard"
                element={
                  <RequireAuth>
                    <HostDashboardPage />
                  </RequireAuth>
                }
              />
              <Route
                path="/host/bookings"
                element={
                  <RequireAuth>
                    <HostBookingsDashboardPage />
                  </RequireAuth>
                }
              />
              <Route
                path="/host/bookings/:id"
                element={
                  <RequireAuth>
                    <HostBookingDetailPage />
                  </RequireAuth>
                }
              />
              <Route
                path="/host/bookings/:id/inventory"
                element={
                  <RequireAuth>
                    <HostInventoryInspectionPage />
                  </RequireAuth>
                }
              />
              <Route
                path="/host/availability"
                element={
                  <RequireAuth>
                    <HostAvailabilityPage />
                  </RequireAuth>
                }
              />
              <Route
                path="/host/listings/new"
                element={
                  <RequireAuth>
                    <CreateListingPage />
                  </RequireAuth>
                }
              />
              <Route
                path="/host/listings/:id/edit"
                element={
                  <RequireAuth>
                    <EditListingPage />
                  </RequireAuth>
                }
              />

              {/* Administrative Moderation Suite */}
              <Route
                path="/admin"
                element={
                  <AdminRouteGuard>
                    <AdminLayout />
                  </AdminRouteGuard>
                }
              >
                <Route index element={<AdminDashboardOverviewPage />} />
                <Route path="dashboard" element={<AdminDashboardOverviewPage />} />
                <Route path="verification" element={<HostVerificationListPage />} />
                <Route path="verification/:id" element={<HostVerificationDetailPage />} />
                <Route path="listings" element={<ListingModerationListPage />} />
                <Route path="listings/:id" element={<ListingModerationDetailPage />} />
                <Route path="users" element={<UserManagementListPage />} />
                <Route path="categories" element={<CategoryManagementPage />} />
                <Route path="disputes" element={<AdminDisputesPage />} />
                <Route path="audit" element={<AuditLogViewerPage />} />
              </Route>

              {/* Fallback 404 Route */}
              <Route
                path="*"
                element={
                  <div className="flex min-h-[60vh] flex-col items-center justify-center text-center px-4">
                    <h2 className="text-4xl font-black text-foreground">404</h2>
                    <p className="text-muted-foreground mt-2 text-sm">Page not found</p>
                    <Link
                      to="/"
                      className="mt-4 rounded-full bg-[#780000] px-6 py-2.5 text-xs font-semibold text-white hover:bg-[#600000]"
                    >
                      Return Home
                    </Link>
                  </div>
                }
              />
            </Routes>
          </main>
        </div>
      </AuthProvider>
    </BrowserRouter>
  );
}

export default App;
