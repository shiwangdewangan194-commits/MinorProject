import { render, screen, fireEvent } from '@testing-library/react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { BrowserRouter } from 'react-router-dom';
import { AuthProvider } from '../auth/AuthContext';
import { Login } from '../pages/Login';
import { FinePreview } from '../components/FinePreview';
import { DataTable } from '../components/DataTable';
import { Pagination } from '../components/Pagination';
import { formatINR } from '../utils/format';
import { normalisePlate } from '../utils/plate';
import plateVectors from '../utils/plate-vectors.json';
import { authApi } from '../api/auth';

describe('Frontend Quality Gates and Smoke Tests', () => {
  beforeEach(() => {
    vi.spyOn(authApi, 'me').mockResolvedValue({
      user: null,
      csrfToken: 'test-csrf-token',
    });
    vi.spyOn(authApi, 'getMe').mockResolvedValue({
      user: null,
      csrfToken: 'test-csrf-token',
    });
  });

  it('validates and formats plates according to shared test vectors', () => {
    for (const vector of plateVectors) {
      const result = normalisePlate(vector.input);
      expect(result.valid).toBe(vector.expectedValid);
      expect(result.plate).toBe(vector.expectedPlate);
    }
  });

  it('formats money with Indian grouping as ₹9,000 and ₹1,00,000', () => {
    const formatted9k = formatINR(9000);
    expect(formatted9k).toMatch(/₹\s?9,000/);

    const formatted100k = formatINR(100000);
    expect(formatted100k).toMatch(/₹\s?1,00,000/);
  });

  it('renders login tabs and switches role', () => {
    render(
      <BrowserRouter>
        <AuthProvider>
          <Login />
        </AuthProvider>
      </BrowserRouter>
    );

    // Initial default tab is Field Officer
    expect(screen.getByText('Field Officer')).toBeInTheDocument();
    expect(screen.getByText('Supervisor Admin')).toBeInTheDocument();

    // Click Administrator tab
    const adminTab = screen.getByRole('button', { name: /Supervisor Admin/i });
    fireEvent.click(adminTab);

    // Placeholder updates to admin sample
    const usernameInput = screen.getByPlaceholderText('admin');
    expect(usernameInput).toBeInTheDocument();
  });

  it('FinePreview displays correct fine amount per violation type', () => {
    const { rerender } = render(<FinePreview violationType="Over Speeding" />);
    expect(screen.getAllByText(/₹\s?1,500/).length).toBeGreaterThan(0);

    rerender(<FinePreview violationType="Drunk Driving" />);
    expect(screen.getAllByText(/₹\s?5,000/).length).toBeGreaterThan(0);

    rerender(<FinePreview violationType="No Helmet" />);
    expect(screen.getAllByText(/₹\s?500/).length).toBeGreaterThan(0);

    rerender(<FinePreview violationType="No Seatbelt" />);
    expect(screen.getAllByText(/₹\s?800/).length).toBeGreaterThan(0);
  });

  it('DataTable empty state renders cleanly with action button', () => {
    const onActionMock = vi.fn();
    render(
      <DataTable
        columns={[{ header: 'Plate', accessor: 'plate_no' }]}
        data={[]}
        loading={false}
        emptyTitle="No vehicles found"
        emptyDescription="Please register your first vehicle."
        emptyActionLabel="Register Vehicle"
        onEmptyAction={onActionMock}
      />
    );

    expect(screen.getByText('No vehicles found')).toBeInTheDocument();
    expect(screen.getByText('Please register your first vehicle.')).toBeInTheDocument();

    const actionButton = screen.getByRole('button', { name: /Register Vehicle/i });
    expect(actionButton).toBeInTheDocument();
    fireEvent.click(actionButton);
    expect(onActionMock).toHaveBeenCalledTimes(1);
  });

  it('DataTable error state renders retry action', () => {
    const onRetryMock = vi.fn();
    render(
      <DataTable
        columns={[{ header: 'Plate', accessor: 'plate_no' }]}
        data={[]}
        error="Network timeout connecting to database."
        onRetry={onRetryMock}
      />
    );

    expect(screen.getByText('Unable to load records')).toBeInTheDocument();
    expect(screen.getByText('Network timeout connecting to database.')).toBeInTheDocument();

    const retryBtn = screen.getByRole('button', { name: /Retry/i });
    fireEvent.click(retryBtn);
    expect(onRetryMock).toHaveBeenCalledTimes(1);
  });

  it('Pagination renders correct range label and handles page changes', () => {
    const onPageChange = vi.fn();
    render(
      <Pagination
        page={1}
        pageSize={20}
        total={100}
        onPageChange={onPageChange}
      />
    );

    expect(screen.getByText(/Showing/i)).toBeInTheDocument();
    expect(screen.getByText('1')).toBeInTheDocument();
    expect(screen.getByText('20')).toBeInTheDocument();
    expect(screen.getByText('100')).toBeInTheDocument();

    const nextBtn = screen.getByRole('button', { name: /Next page/i });
    fireEvent.click(nextBtn);
    expect(onPageChange).toHaveBeenCalledWith(2);
  });
});
