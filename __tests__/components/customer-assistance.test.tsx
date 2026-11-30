import { fireEvent, render, screen, waitFor, cleanup } from '@testing-library/react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
const mocks = vi.hoisted(() => ({ load: vi.fn(), start: vi.fn(), stop: vi.fn() }));
vi.mock('@/actions/customer-assistance', () => ({ loadAssistanceCustomers: mocks.load, startAssistance: mocks.start, stopAssistance: mocks.stop }));
vi.mock('@/components/language-provider', () => ({ useLanguage: () => ({ t: (s: string) => s }) }));
import { CustomerAssistanceSelector } from '@/components/pro/customer-assistance-selector';
import { CustomerAssistanceBanner } from '@/components/pro/customer-assistance-banner';
afterEach(cleanup);
beforeEach(() => { vi.resetAllMocks(); mocks.load.mockResolvedValue({ customers: [{ id: 'a', companyName: 'Ajeco', contactName: 'Contact', email: 'ajeco@example.fr' }] }); });
it('loads a searchable list and shows a failed start without leaving the selector', async () => {
  mocks.start.mockResolvedValue({ ok: false });
  render(<CustomerAssistanceSelector />);
  await screen.findByText('Ajeco');
  fireEvent.change(screen.getByRole('searchbox'), { target: { value: 'Maison' } });
  await waitFor(() => expect(mocks.load).toHaveBeenLastCalledWith('Maison'));
  await screen.findByRole('button', { name: 'Ouvrir le portail client' });
  fireEvent.click(screen.getByRole('button', { name: 'Ouvrir le portail client' }));
  await screen.findByRole('alert');
  expect(mocks.start).toHaveBeenCalledWith('a');
});
it('keeps the target identity, switch and exit available in the banner', () => {
  render(<CustomerAssistanceBanner companyName="Ajeco" />);
  expect(screen.getByText(/Ajeco/)).toBeInTheDocument();
  expect(screen.getByRole('link', { name: 'Changer de client' })).toHaveAttribute('href', '/pro/act-as-customer');
  expect(screen.getByRole('button', { name: 'Revenir à mon compte' })).toBeInTheDocument();
});
