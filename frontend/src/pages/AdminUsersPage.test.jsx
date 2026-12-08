import { render, screen, within } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router'
import { beforeEach, expect, it, vi } from 'vitest'

import { getAdminUsersRequest } from '../api/adminUsers'
import AdminRoute from '../components/auth/AdminRoute'
import { AuthContext } from '../contexts/auth-context'
import { I18nProvider } from '../contexts/I18nContext'
import AdminUsersPage from './AdminUsersPage'

vi.mock('../api/adminUsers', () => ({ getAdminUsersRequest: vi.fn() }))
vi.mock('../components/admin/CreateUserForm', () => ({ default: () => null }))

beforeEach(() => {
  vi.resetAllMocks()
})

function renderUsers(user) {
  return render(
    <AuthContext.Provider value={{ isAuthenticated: Boolean(user), isBootstrapping: false, user }}>
      <I18nProvider>
        <MemoryRouter initialEntries={['/admin/users']}>
          <Routes>
            <Route path="/feed" element={<p>Fil public</p>} />
            <Route element={<AdminRoute />}>
              <Route path="/admin/users" element={<AdminUsersPage />} />
            </Route>
          </Routes>
        </MemoryRouter>
      </I18nProvider>
    </AuthContext.Provider>,
  )
}

it('affiche le badge Admin uniquement sur les comptes administrateurs', async () => {
  getAdminUsersRequest.mockResolvedValue({
    data: { data: [
      { id: 1, name: 'Compte A', isAdmin: true },
      { id: 2, name: 'Compte B', isAdmin: true },
      { id: 3, name: 'Compte C', isAdmin: false },
    ] },
  })

  renderUsers({ id: 1, isAdmin: true })

  const [first, second, third] = await screen.findAllByRole('article')
  expect(within(first).getByText('Admin')).toBeVisible()
  expect(within(second).getByText('Admin')).toBeVisible()
  expect(within(third).queryByText('Admin')).not.toBeInTheDocument()
})

it.each([null, { id: 3, isAdmin: false }])('protège les badges pour la session %j', async (user) => {
  renderUsers(user)

  expect(await screen.findByText('Fil public')).toBeVisible()
  expect(screen.queryByText('Admin')).not.toBeInTheDocument()
  expect(getAdminUsersRequest).not.toHaveBeenCalled()
})
