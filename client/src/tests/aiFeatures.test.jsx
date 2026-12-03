import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { BrowserRouter } from 'react-router-dom';
import axe from 'axe-core';
import { Violations } from '../pages/Violations';
import { AiInsights } from '../pages/AiInsights';
import { AiChatbotWidget } from '../components/ai/AiChatbotWidget';
import { VehicleRiskCard } from '../components/ai/VehicleRiskCard';
import { AuthProvider } from '../auth/AuthContext';
import { authApi } from '../api/auth';
import { aiApi } from '../api/ai';
import { finesApi } from '../api/fines';
import { officersApi } from '../api/officers';
import { violationsApi } from '../api/violations';
import { vehiclesApi } from '../api/vehicles';

describe('Violations AI-Assisted Features (Vitest)', () => {
  const sampleFines = [
    { id: 1, violation_type: 'Over Speeding', amount: 1500, is_active: 1 },
    { id: 2, violation_type: 'No Helmet', amount: 500, is_active: 1 },
    { id: 3, violation_type: 'Signal Jump', amount: 1000, is_active: 1 },
  ];

  beforeEach(() => {
    vi.spyOn(finesApi, 'list').mockResolvedValue(sampleFines);
    vi.spyOn(officersApi, 'list').mockResolvedValue([]);
    vi.spyOn(violationsApi, 'list').mockResolvedValue({ items: [], total: 0 });
    vi.spyOn(aiApi, 'recordEvent').mockResolvedValue({ ok: true });

    if (!URL.createObjectURL) {
      URL.createObjectURL = vi.fn(() => 'blob:mock-preview-url');
    } else {
      vi.spyOn(URL, 'createObjectURL').mockReturnValue('blob:mock-preview-url');
    }
    if (!URL.revokeObjectURL) {
      URL.revokeObjectURL = vi.fn();
    } else {
      vi.spyOn(URL, 'revokeObjectURL').mockImplementation(() => {});
    }
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('disables AI buttons and shows manual guidance when AI is not configured', async () => {
    vi.spyOn(aiApi, 'getStatus').mockResolvedValue({
      enabled: false,
      message: 'AI assistance is not configured. You can still enter details manually.',
    });

    render(
      <BrowserRouter>
        <Violations />
      </BrowserRouter>
    );

    await waitFor(() => {
      expect(
        screen.getByText(
          /AI assistance is not configured\. You can still enter details manually\./i
        )
      ).toBeInTheDocument();
    });

    const scanBtn = screen.getByRole('button', { name: /Scan plate from photo/i });
    const suggestBtn = screen.getByRole('button', { name: /Suggest with AI/i });
    expect(scanBtn).toBeDisabled();
    expect(suggestBtn).toBeDisabled();
  });

  it('suggestion "Use this" sets the violation select and updates fine preview', async () => {
    vi.spyOn(aiApi, 'getStatus').mockResolvedValue({ enabled: true, provider: 'mock' });
    vi.spyOn(aiApi, 'suggestViolation').mockResolvedValue({
      violationType: 'No Helmet',
      fineAmount: 500,
      confidence: 0.91,
      reason: 'Rider observed without a safety helmet.',
    });

    render(
      <BrowserRouter>
        <Violations />
      </BrowserRouter>
    );

    const suggestBtn = await screen.findByRole('button', { name: /Suggest with AI/i });
    await waitFor(() => expect(suggestBtn).not.toBeDisabled());
    fireEvent.click(suggestBtn);

    const descBox = screen.getByLabelText(/Describe what happened/i);
    fireEvent.change(descBox, { target: { value: 'Two wheeler rider without helmet' } });

    fireEvent.click(screen.getByRole('button', { name: /Get Suggestion/i }));

    await waitFor(() => {
      expect(screen.getByText(/Suggested: No Helmet/i)).toBeInTheDocument();
      expect(
        screen.getByText(/AI suggestions can be wrong\. Confirm the violation before saving\./i)
      ).toBeInTheDocument();
    });

    fireEvent.click(screen.getByRole('button', { name: /Use this/i }));

    const select = screen.getByLabelText(/Violation Infraction Type/i);
    expect(select.value).toBe('No Helmet');
    expect(screen.getAllByText(/₹\s?500/).length).toBeGreaterThan(0);
  });

  it('plate-read result fills plate field and shows "AI read, please verify" badge', async () => {
    vi.spyOn(aiApi, 'getStatus').mockResolvedValue({ enabled: true, provider: 'mock' });
    vi.spyOn(aiApi, 'readPlate').mockResolvedValue({
      plate: 'KA-01-AB-1234',
      confidence: 0.94,
      rawText: 'KA01AB1234',
      normalised: true,
    });
    vi.spyOn(vehiclesApi, 'list').mockResolvedValue({
      items: [
        {
          id: 1,
          plate_no: 'KA-01-AB-1234',
          owner_name: 'Ramesh Patel',
          vehicle_type: 'Car',
          vehicle_model: 'Honda City',
        },
      ],
      total: 1,
    });

    render(
      <BrowserRouter>
        <Violations />
      </BrowserRouter>
    );

    const fileInput = screen.getByLabelText(/Scan plate from photo/i);
    await waitFor(() => expect(fileInput).not.toBeDisabled());

    const mockFile = new File(['fake-jpg'], 'plate.jpg', { type: 'image/jpeg' });
    fireEvent.change(fileInput, { target: { files: [mockFile] } });

    await waitFor(() => {
      expect(screen.getByText(/AI read, please verify/i)).toBeInTheDocument();
      expect(screen.getByText(/94%/)).toBeInTheDocument();
      expect(screen.getAllByText('KA-01-AB-1234').length).toBeGreaterThan(0);
    });
  });

  it('AiInsights renders AI accuracy cards, period selector, and passes axe-core accessibility rules', async () => {
    vi.spyOn(aiApi, 'getMetrics').mockResolvedValue({
      plate_read: {
        total: 10,
        accepted: 8,
        rejected: 2,
        edited: 0,
        acceptanceRate: '80.00',
        avgConfidence: '0.91',
      },
      suggest: {
        total: 5,
        accepted: 4,
        rejected: 0,
        edited: 1,
        acceptanceRate: '80.00',
        avgConfidence: '0.88',
      },
      summary: {
        total: 2,
        accepted: 2,
        rejected: 0,
        edited: 0,
        acceptanceRate: '100.00',
        avgConfidence: '0.00',
      },
    });
    vi.spyOn(aiApi, 'getInsights').mockResolvedValue({
      generatedAt: '2026-11-30T12:00:00Z',
      days: 30,
      flags: [
        {
          type: 'vehicle_spike_24h',
          severity: 'high',
          entity: { kind: 'vehicle', id: 1, label: 'KA-01-AB-1234' },
          numbers: { violationsLast24h: 4 },
          explanation:
            'Vehicle KA-01-AB-1234 recorded 4 violations in 24 hours. Review recommended. This is a statistical signal, not a finding of wrongdoing.',
        },
      ],
      notes: [],
    });

    const { container } = render(
      <BrowserRouter>
        <AiInsights />
      </BrowserRouter>
    );

    await waitFor(() => {
      expect(screen.getByText(/AI Accuracy & Officer Feedback/i)).toBeInTheDocument();
      expect(
        screen.getByText(/Small sample sizes \(< 20 events\) are unreliable\./i)
      ).toBeInTheDocument();
      expect(
        screen.getByText(
          /Review recommended\. This is a statistical signal, not a finding of wrongdoing\./i
        )
      ).toBeInTheDocument();
    });

    const periodSelect = screen.getByLabelText(/Period:/i);
    expect(periodSelect.value).toBe('30');

    const results = await axe.run(container, {
      rules: {
        'color-contrast': { enabled: false }, // jsdom has no computed layout styles; contrast checked via Tailwind tokens / Playwright
      },
    });
    expect(results.violations).toEqual([]);
  });

  it('Violations AI flow passes axe-core accessibility rules', async () => {
    vi.spyOn(aiApi, 'getStatus').mockResolvedValue({ enabled: true, provider: 'mock' });
    const { container } = render(
      <BrowserRouter>
        <Violations />
      </BrowserRouter>
    );

    await waitFor(() => {
      expect(screen.getByRole('button', { name: /Scan plate from photo/i })).not.toBeDisabled();
    });

    const results = await axe.run(container, {
      rules: {
        'color-contrast': { enabled: false },
      },
    });
    expect(results.violations).toEqual([]);
  });

  it('AiChatbotWidget opens Copilot, sends a message, renders reply/actions, and passes axe-core', async () => {
    window.HTMLElement.prototype.scrollIntoView = vi.fn();
    vi.spyOn(authApi, 'getMe').mockResolvedValue({
      user: { id: 2, username: 'officer_rajesh', name: 'Rajesh Kumar', role: 'officer' },
      csrfToken: 'test-csrf',
    });
    vi.spyOn(aiApi, 'getStatus').mockResolvedValue({ enabled: true, provider: 'mock' });
    vi.spyOn(aiApi, 'chat').mockResolvedValue({
      reply: 'Vehicle **KA-01-AB-1234** has 1 unpaid challan of ₹800.',
      suggestedActions: [{ label: 'Inspect KA-01-AB-1234', route: '/vehicles/1' }],
      quickFollowUps: ['Show all unpaid challans'],
    });

    const { container } = render(
      <BrowserRouter>
        <AuthProvider>
          <AiChatbotWidget />
        </AuthProvider>
      </BrowserRouter>
    );

    const openBtn = await screen.findByRole('button', { name: /Open TMS AI Copilot Chatbot/i });
    fireEvent.click(openBtn);

    const input = await screen.findByLabelText(/Message TMS AI Copilot/i);
    fireEvent.change(input, { target: { value: 'Check KA-01-AB-1234' } });
    fireEvent.submit(input.closest('form'));

    await waitFor(() => {
      expect(screen.getByText(/has 1 unpaid challan of ₹800/i)).toBeInTheDocument();
      expect(screen.getByRole('button', { name: /Inspect KA-01-AB-1234/i })).toBeInTheDocument();
    });

    const results = await axe.run(container, {
      rules: {
        'color-contrast': { enabled: false },
      },
    });
    expect(results.violations).toEqual([]);
  });

  it('VehicleRiskCard displays AI risk score, level badge, factors, and recommendation', async () => {
    vi.spyOn(aiApi, 'getVehicleRisk').mockResolvedValue({
      vehicleId: 1,
      plateNo: 'KA-01-AB-1234',
      score: 78,
      level: 'Critical',
      factors: ['3 recorded violation(s) on file.', '1 unpaid challan(s) totaling ₹800.'],
      recommendation: 'Flag for immediate field intercept and mandatory settlement.',
    });

    render(
      <BrowserRouter>
        <VehicleRiskCard vehicleId={1} plateNo="KA-01-AB-1234" />
      </BrowserRouter>
    );

    await waitFor(() => {
      expect(screen.getByText(/AI Vehicle Risk Profile/i)).toBeInTheDocument();
      expect(screen.getByText('78')).toBeInTheDocument();
      expect(screen.getByText(/Critical Risk/i)).toBeInTheDocument();
      expect(screen.getByText(/Flag for immediate field intercept/i)).toBeInTheDocument();
    });
  });
});
