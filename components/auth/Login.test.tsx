import { render, screen, fireEvent } from '../../utils/test-utils'
import { describe, it, expect, vi } from 'vitest'
import { Login } from './Login'
import { BrowserRouter } from 'react-router-dom'

// Mock Supabase
vi.mock('../supabaseClient', () => ({
    supabase: {
        auth: {
            signInWithPassword: vi.fn(),
        },
    },
}))

describe('Login Component Smoke Test', () => {
    it('renders login form correctly', () => {
        render(
            <BrowserRouter>
                <Login onLogin={() => { }} onForgotPassword={() => { }} />
            </BrowserRouter>
        )

        expect(screen.getByPlaceholderText(/Digite seu email/i)).toBeInTheDocument()
        expect(screen.getByPlaceholderText(/••••••/i)).toBeInTheDocument()
        expect(screen.getByRole('button', { name: /Entrar/i })).toBeInTheDocument()
    })

    it('updates input values', () => {
        render(
            <BrowserRouter>
                <Login onLogin={() => { }} onForgotPassword={() => { }} />
            </BrowserRouter>
        )

        const emailInput = screen.getByPlaceholderText(/Digite seu email/i)
        fireEvent.change(emailInput, { target: { value: 'test@example.com' } })
        expect(emailInput).toHaveValue('test@example.com')
    })
    it('shows error message on failed login', async () => {
        // Mock fetch to return error
        global.fetch = vi.fn().mockResolvedValue({
            json: () => Promise.resolve({ status: 'error', message: 'Invalid login credentials' }),
        })

        render(
            <BrowserRouter>
                <Login onLogin={() => { }} onForgotPassword={() => { }} />
            </BrowserRouter>
        )

        const emailInput = screen.getByPlaceholderText(/Digite seu email/i)
        const passwordInput = screen.getByPlaceholderText(/••••••/i)
        const loginButton = screen.getByRole('button', { name: /Entrar/i })

        fireEvent.change(emailInput, { target: { value: 'wrong@example.com' } })
        fireEvent.change(passwordInput, { target: { value: 'wrongpass' } })
        fireEvent.click(loginButton)

        // Error message text based on Login.tsx logic
        expect(await screen.findByText(/Email ou senha incorretos/i)).toBeInTheDocument()
    })
})
