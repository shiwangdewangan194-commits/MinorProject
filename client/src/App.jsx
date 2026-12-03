import { Routes, Route, Navigate } from 'react-router-dom';
import { MotionConfig } from 'framer-motion';
import { Layout } from './components/Layout';
import { RequireAuth } from './auth/RequireAuth';
import { RequireRole } from './auth/RequireRole';
import { ErrorBoundary } from './components/ErrorBoundary';
import { ToastProvider } from './components/ToastProvider';

// Pages
import { Login } from './pages/Login';
import { Dashboard } from './pages/Dashboard';
import { Vehicles } from './pages/Vehicles';
import { VehicleDetail } from './pages/VehicleDetail';
import { Violations } from './pages/Violations';
import { Challans } from './pages/Challans';
import { Receipt } from './pages/Receipt';
import { Reports } from './pages/Reports';
import { Officers } from './pages/Officers';
import { Fines } from './pages/Fines';
import { AuditLog } from './pages/AuditLog';
import { AiInsights } from './pages/AiInsights';
import { NotFound } from './pages/NotFound';

function withRouteBoundary(element) {
  return <ErrorBoundary>{element}</ErrorBoundary>;
}

export function App() {
  return (
    <ErrorBoundary>
      <MotionConfig reducedMotion="user">
        <ToastProvider />
        <Routes>
          {/* Public Login Route */}
          <Route path="/login" element={withRouteBoundary(<Login />)} />

          {/* Protected App Routes */}
          <Route
            path="/"
            element={
              <RequireAuth>
                <Layout />
              </RequireAuth>
            }
          >
            <Route index element={<Navigate to="/dashboard" replace />} />
            <Route path="dashboard" element={withRouteBoundary(<Dashboard />)} />
            <Route path="vehicles" element={withRouteBoundary(<Vehicles />)} />
            <Route path="vehicles/:id" element={withRouteBoundary(<VehicleDetail />)} />
            <Route path="violations" element={withRouteBoundary(<Violations />)} />
            <Route path="challans" element={withRouteBoundary(<Challans />)} />
            <Route path="challans/:id" element={withRouteBoundary(<Receipt />)} />
            <Route path="challans/:id/receipt" element={withRouteBoundary(<Receipt />)} />

            {/* Admin Restricted Routes */}
            <Route
              path="reports"
              element={withRouteBoundary(
                <RequireRole role="admin">
                  <Reports />
                </RequireRole>
              )}
            />
            <Route
              path="officers"
              element={withRouteBoundary(
                <RequireRole role="admin">
                  <Officers />
                </RequireRole>
              )}
            />
            <Route
              path="fines"
              element={withRouteBoundary(
                <RequireRole role="admin">
                  <Fines />
                </RequireRole>
              )}
            />
            <Route
              path="audit"
              element={withRouteBoundary(
                <RequireRole role="admin">
                  <AuditLog />
                </RequireRole>
              )}
            />
            <Route
              path="ai-insights"
              element={withRouteBoundary(
                <RequireRole role="admin">
                  <AiInsights />
                </RequireRole>
              )}
            />

            {/* 404 Inside Shell */}
            <Route path="*" element={withRouteBoundary(<NotFound />)} />
          </Route>
        </Routes>
      </MotionConfig>
    </ErrorBoundary>
  );
}

export default App;
