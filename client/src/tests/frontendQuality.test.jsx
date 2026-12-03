import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { MemoryRouter, Routes, Route } from 'react-router-dom';
import { AuthProvider } from '../auth/AuthContext';
import { RequireRole } from '../auth/RequireRole';
import { useFetch } from '../hooks/useFetch';
import { authApi } from '../api/auth';
import { dashboardApi } from '../api/dashboard';
import { finesApi } from '../api/fines';
import { officersApi } from '../api/officers';
import { reportsApi } from '../api/reports';
import { auditApi } from '../api/audit';
import { aiApi } from '../api/ai';
import { ApiError } from '../api/http';
import { Dashboard } from '../pages/Dashboard';
import { Fines } from '../pages/Fines';
import { Officers } from '../pages/Officers';
import { Reports } from '../pages/Reports';
import { AuditLog } from '../pages/AuditLog';

if (typeof globalThis.ResizeObserver === 'undefined') {
  globalThis.ResizeObserver = class ResizeObserver {
    observe() {}
    unobserve() {}
    disconnect() {}
  };
}

function FetchHarness({ queryFn }) {
  const { data, loading, error } = useFetch(queryFn);
  if (loading) return <div>Loading harness</div>;
  if (error) return <div role="alert">{error.message}</div>;
  return <div>Loaded: {data}</div>;
}

describe('Frontend Resilience, Accessibility, Role Gating & Bug Regressions', () => {
  beforeEach(() => {
    vi.spyOn(aiApi, 'getSummary').mockResolvedValue(null);
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  function mockUser(user) {
    vi.spyOn(authApi, 'getMe').mockResolvedValue({
      user,
      csrfToken: 'test-csrf',
    });
  }

  it('useFetch aborts in-flight AbortSignal when component unmounts', async () => {
    let capturedSignal = null;
    const queryFn = vi.fn(({ signal }) => {
      capturedSignal = signal;
      return new Promise(() => {});
    });

    const { unmount } = render(<FetchHarness queryFn={queryFn} />);
    await waitFor(() => expect(capturedSignal).not.toBeNull());
    expect(capturedSignal.aborted).toBe(false);

    unmount();
    expect(capturedSignal.aborted).toBe(true);
  });

  it('RequireRole blocks non-admin officer access and renders admin routes for admins', async () => {
    mockUser({ id: 2, username: 'officer_rajesh', name: 'Rajesh Kumar', role: 'officer' });

    const { unmount } = render(
      <MemoryRouter initialEntries={['/reports']}>
        <AuthProvider>
          <Routes>
            <Route
              path="/reports"
              element={
                <RequireRole role="admin">
                  <div>Secret Supervisor Panel</div>
                </RequireRole>
              }
            />
          </Routes>
        </AuthProvider>
      </MemoryRouter>
    );

    expect(await screen.findByText('Access Restricted')).toBeInTheDocument();
    expect(screen.queryByText('Secret Supervisor Panel')).not.toBeInTheDocument();
    expect(screen.getByRole('link', { name: /Back to Dashboard/i })).toHaveAttribute(
      'href',
      '/dashboard'
    );
    unmount();

    mockUser({ id: 1, username: 'admin', name: 'Chief Controller Sharma', role: 'admin' });
    render(
      <MemoryRouter initialEntries={['/reports']}>
        <AuthProvider>
          <Routes>
            <Route
              path="/reports"
              element={
                <RequireRole role="admin">
                  <div>Secret Supervisor Panel</div>
                </RequireRole>
              }
            />
          </Routes>
        </AuthProvider>
      </MemoryRouter>
    );

    expect(await screen.findByText('Secret Supervisor Panel')).toBeInTheDocument();
  });

  it('Dashboard renders loading state, error + working Retry callback, and recovers cleanly', async () => {
    mockUser({ id: 2, username: 'officer_rajesh', name: 'Rajesh Kumar', role: 'officer' });
    const statsSpy = vi
      .spyOn(dashboardApi, 'getStats')
      .mockRejectedValueOnce(new Error('Network offline'))
      .mockResolvedValueOnce({
        totalVehicles: 12,
        totalViolations: 25,
        revenueCollected: 18500,
        pendingDues: 4000,
        unpaidCount: 3,
        trend: {
          violationsThisWeek: 5,
          violationsLastWeek: 4,
          revenueThisWeek: 2000,
          revenueLastWeek: 1000,
        },
        recentViolations: [],
        activity: [],
      });

    render(
      <MemoryRouter>
        <AuthProvider>
          <Dashboard />
        </AuthProvider>
      </MemoryRouter>
    );

    expect(await screen.findByText('Unable to load dashboard')).toBeInTheDocument();
    expect(screen.getByText('Network offline')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /Retry/i }));

    expect(await screen.findByText(/Record Violation/i)).toBeInTheDocument();
    expect(statsSpy).toHaveBeenCalledTimes(2);
  });

  it('Fines renders empty/error states and updates by violation_type (not undefined)', async () => {
    vi.spyOn(finesApi, 'list')
      .mockRejectedValueOnce(new Error('Fines unavailable'))
      .mockResolvedValueOnce([])
      .mockResolvedValueOnce([
        { id: 1, violation_type: 'Over Speeding', amount: 1500, is_active: true },
      ]);
    const updateSpy = vi
      .spyOn(finesApi, 'update')
      .mockResolvedValue({ id: 1, violation_type: 'Over Speeding', amount: 1500, is_active: true });

    render(
      <MemoryRouter>
        <Fines />
      </MemoryRouter>
    );

    expect(await screen.findByText('Unable to load fines schedule')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /Retry/i }));

    expect(await screen.findByText('No statutory fines configured')).toBeInTheDocument();

    // Trigger load of non-empty fine schedule via list spy override + reload
    vi.spyOn(finesApi, 'list').mockResolvedValueOnce([
      { id: 1, violation_type: 'Over Speeding', amount: 1500, is_active: true },
    ]);
    const { unmount } = render(
      <MemoryRouter>
        <Fines />
      </MemoryRouter>
    );

    const editBtns = await screen.findAllByRole('button', { name: /Edit/i });
    fireEvent.click(editBtns[0]);
    fireEvent.click(screen.getByRole('button', { name: /Review & Update/i }));
    fireEvent.click(screen.getByRole('button', { name: /Confirm & Apply/i }));

    await waitFor(() => {
      expect(updateSpy).toHaveBeenCalledWith('Over Speeding', {
        amount: 1500,
        is_active: true,
      });
    });
    unmount();
  });

  it('Officers validates inline fields with ARIA attributes, shows Add Officer button, and confirms deletion', async () => {
    mockUser({ id: 1, username: 'admin', name: 'Chief Controller Sharma', role: 'admin' });
    vi.spyOn(officersApi, 'list').mockResolvedValue([
      {
        id: 2,
        username: 'officer_rajesh',
        name: 'Rajesh Kumar',
        role: 'officer',
        badge_no: 'OFF-101',
        zone: 'North Zone',
        violations_count: 0,
        total_collected: 0,
      },
    ]);
    const createSpy = vi.spyOn(officersApi, 'create').mockRejectedValueOnce(
      new ApiError({
        status: 409,
        code: 'DUPLICATE_OFFICER',
        message: 'Username already taken',
        field: 'username',
      })
    );
    const deleteSpy = vi.spyOn(officersApi, 'delete').mockResolvedValue({ success: true });

    render(
      <MemoryRouter>
        <AuthProvider>
          <Officers />
        </AuthProvider>
      </MemoryRouter>
    );

    const addBtn = await screen.findByRole('button', { name: /Add Officer/i });
    fireEvent.click(addBtn);

    const fullNameInput = screen.getByLabelText(/Full Name/i);
    const usernameInput = screen.getByLabelText(/Username/i);
    const passwordInput = screen.getByLabelText(/Password \(min 8 chars\)/i);

    fireEvent.submit(fullNameInput.closest('form'));

    expect(await screen.findByText('Full name is required')).toBeInTheDocument();
    expect(screen.getByText('Username is required')).toBeInTheDocument();
    expect(screen.getByText('Password must be at least 8 characters long')).toBeInTheDocument();
    expect(usernameInput).toHaveAttribute('aria-invalid', 'true');
    expect(usernameInput).toHaveAttribute('aria-describedby');

    fireEvent.change(fullNameInput, { target: { value: 'New Inspector' } });
    fireEvent.change(usernameInput, { target: { value: 'officer_rajesh' } });
    fireEvent.change(passwordInput, { target: { value: 'StrongPass123!' } });
    fireEvent.submit(fullNameInput.closest('form'));

    await waitFor(() => expect(createSpy).toHaveBeenCalled());
    expect(await screen.findByText('Username already taken')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /^Cancel$/i }));

    fireEvent.click(screen.getByRole('button', { name: 'Delete Rajesh Kumar' }));
    expect(await screen.findByText(/Delete Officer Rajesh Kumar\?/i)).toBeInTheDocument();
    expect(screen.getByText(/permanently remove officer account/i)).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Delete Account' }));
    await waitFor(() => expect(deleteSpy).toHaveBeenCalledWith(2));
  });

  it('Reports renders export actions for violations and challans (never summary)', async () => {
    vi.spyOn(reportsApi, 'getSummary').mockResolvedValue({
      revenue: { revenueCollected: 5000, pendingDues: 2500, paidCount: 5, unpaidCount: 2 },
      violationsByType: [{ type: 'No Helmet', count: 3, totalFine: 1500 }],
      officerPerformance: [
        {
          officerId: 2,
          name: 'Rajesh Kumar',
          badgeNo: 'OFF-101',
          zone: 'North Zone',
          violationsCount: 3,
          revenueCollected: 1500,
        },
      ],
      dailyTrend: [],
    });
    const exportUrlSpy = vi
      .spyOn(reportsApi, 'getExportUrl')
      .mockImplementation(({ type }) => `/api/reports/export.csv?type=${type}`);
    const openSpy = vi.spyOn(window, 'open').mockImplementation(() => null);

    render(
      <MemoryRouter>
        <Reports />
      </MemoryRouter>
    );

    const exportViolBtn = await screen.findByRole('button', { name: /Export Violations \(CSV\)/i });
    const exportChalBtn = screen.getByRole('button', { name: /Export Challans \(CSV\)/i });

    fireEvent.click(exportViolBtn);
    fireEvent.click(exportChalBtn);

    expect(exportUrlSpy).toHaveBeenNthCalledWith(
      1,
      expect.objectContaining({ type: 'violations' })
    );
    expect(exportUrlSpy).toHaveBeenNthCalledWith(2, expect.objectContaining({ type: 'challans' }));
    expect(exportUrlSpy).not.toHaveBeenCalledWith(expect.objectContaining({ type: 'summary' }));
    expect(openSpy).toHaveBeenCalledTimes(2);
  });

  it('AuditLog passes actor + uppercase action params and handles empty/error+Retry states', async () => {
    const listSpy = vi
      .spyOn(auditApi, 'list')
      .mockRejectedValueOnce(new Error('Audit DB error'))
      .mockResolvedValue({ items: [], total: 0, totalPages: 1 });

    render(
      <MemoryRouter>
        <AuditLog />
      </MemoryRouter>
    );

    expect(await screen.findByText('Unable to load audit logs')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /Retry/i }));

    expect(await screen.findByText('No audit records found')).toBeInTheDocument();

    fireEvent.change(screen.getByLabelText('Filter audit logs by actor name'), {
      target: { value: 'Rajesh' },
    });
    fireEvent.change(screen.getByLabelText('Filter by audit action type'), {
      target: { value: 'CREATE' },
    });
    fireEvent.click(screen.getByRole('button', { name: /^Filter$/i }));

    await waitFor(() => {
      const lastCallArgs = listSpy.mock.calls.at(-1)?.[0];
      expect(lastCallArgs?.actor).toBe('Rajesh');
      expect(lastCallArgs?.action).toBe('CREATE');
      expect(lastCallArgs).not.toHaveProperty('q');
    });
  });
});
