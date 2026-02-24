import { render, screen, fireEvent, waitFor } from '../../utils/test-utils'
import { describe, it, expect, vi } from 'vitest'
import { ResetPassword } from './ResetPassword'

describe('ResetPassword Component', () => {
    it('renders correctly', () => {
        render(<ResetPassword onBack={() => { }} />)
        expect(screen.getByText(/Redefinir senha/i)).toBeInTheDocument()
        expect(screen.getByPlaceholderText(/Digite seu email/i)).toBeInTheDocument()
    })

    it('calls onBack when back button is clicked', () => {
        const onBackMock = vi.fn()
        render(<ResetPassword onBack={onBackMock} />)
        fireEvent.click(screen.getByText(/Voltar ao login/i))
        expect(onBackMock).toHaveBeenCalled()
    })

    it('handles form submission success', async () => {
        // Mock fetch success
        global.fetch = vi.fn().mockResolvedValue({
            json: () => Promise.resolve({ status: 'success' }),
        })

        render(<ResetPassword onBack={() => { }} />)
        const emailInput = screen.getByPlaceholderText(/Digite seu email/i)
        const submitButton = screen.getByText(/Enviar link de recuperação/i)

        fireEvent.change(emailInput, { target: { value: 'test@example.com' } })
        fireEvent.click(submitButton)

        await waitFor(() => {
            expect(screen.getByText(/Email enviado!/i)).toBeInTheDocument()
            expect(screen.getByText(/Enviamos um link de recuperação para/i)).toBeInTheDocument()
        })
    })

    it('handles form submission error', async () => {
        // Mock fetch error
        global.fetch = vi.fn().mockResolvedValue({
            json: () => Promise.resolve({ status: 'error', message: 'Email not found' }),
        })
        const alertMock = vi.spyOn(window, 'alert').mockImplementation(() => { })

        // Mock console.error to avoid noise
        const consoleSpy = vi.spyOn(console, 'error').mockImplementation(() => { })

        render(<ResetPassword onBack={() => { }} />)
        const emailInput = screen.getByPlaceholderText(/Digite seu email/i)
        const submitButton = screen.getByText(/Enviar link de recuperação/i)

        fireEvent.change(emailInput, { target: { value: 'wrong@example.com' } })
        fireEvent.click(submitButton)

        await waitFor(() => {
            expect(alertMock).toHaveBeenCalledWith(expect.stringContaining('Email not found'))
        })

        alertMock.mockRestore()
        consoleSpy.mockRestore()
    })
})
