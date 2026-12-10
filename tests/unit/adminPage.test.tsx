// @vitest-environment jsdom
import { fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { AdminState } from '../../src/hooks/useAdmin';

const admin: { current: AdminState } = { current: { state: 'signed-out', error: null } };
const signIn = vi.fn();
const signOut = vi.fn();
vi.mock('../../src/hooks/useAdmin', () => ({ useAdmin: () => ({ ...admin.current, signIn, signOut }) }));
vi.mock('../../src/components/AdminPanel', () => ({ AdminPanel: () => <div data-testid="admin-panel" /> }));
const { default: AdminDashboard } = await import('../../src/pages/AdminDashboard');

const renderPage = () =>
  render(
    <MemoryRouter>
      <AdminDashboard />
    </MemoryRouter>,
  );

beforeEach(() => {
  signIn.mockReset();
  signOut.mockReset();
});

describe('AdminDashboard', () => {
  it('shows a sign-in form and submits email + password', () => {
    admin.current = { state: 'signed-out', error: null };
    renderPage();
    fireEvent.change(screen.getByLabelText(/email/i), { target: { value: 'a@b.co' } });
    fireEvent.change(screen.getByLabelText(/password/i), { target: { value: 'pw' } });
    fireEvent.click(screen.getByRole('button', { name: /sign in/i }));
    expect(signIn).toHaveBeenCalledWith('a@b.co', 'pw');
  });

  it('shows the sign-in error', () => {
    admin.current = { state: 'signed-out', error: 'Wrong email or password.' };
    renderPage();
    expect(screen.getByRole('alert').textContent).toMatch(/wrong email/i);
  });

  it('says "Not authorised" for a signed-in user without the claim', () => {
    admin.current = { state: 'denied', error: null };
    renderPage();
    expect(screen.getByText('Not authorised')).toBeTruthy();
    expect(screen.queryByTestId('admin-panel')).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: /sign out/i }));
    expect(signOut).toHaveBeenCalled();
  });

  it('shows the dashboard to admins', async () => {
    admin.current = { state: 'admin', error: null };
    renderPage();
    expect(await screen.findByTestId('admin-panel')).toBeTruthy();
  });
});
