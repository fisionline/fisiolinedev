// @vitest-environment node
import { describe, it, expect, vi, beforeEach } from 'vitest'
import request from 'supertest'
import app from '../index'
import { supabase } from '../client'

// Mock Supabase client
vi.mock('../client', () => ({
    supabase: {
        auth: {
            signInWithPassword: vi.fn(),
            getUser: vi.fn(),
        },
        from: vi.fn(() => ({
            select: vi.fn(() => ({
                eq: vi.fn(() => ({
                    single: vi.fn(),
                })),
            })),
        })),
    },
}))

describe('POST /auth/login', () => {
    beforeEach(() => {
        vi.clearAllMocks()
    })

    it('should return 200 and user data on valid credentials', async () => {
        const mockUser = { id: '123', email: 'test@example.com' }
        const mockSession = { access_token: 'token' }

        // Setup Supabase mock success
        const signInMock = vi.mocked(supabase.auth.signInWithPassword).mockResolvedValue({
            data: { user: mockUser, session: mockSession } as any,
            error: null
        })

        const response = await request(app)
            .post('/auth/login')
            .send({ email: 'test@example.com', password: 'password' })

        expect(response.status).toBe(200)
        expect(response.body.status).toBe('success')
        expect(response.body.data.user.id).toBe('123')
    })

    it('should return error status on invalid credentials', async () => {
        // Setup Supabase mock failure
        const signInMock = vi.mocked(supabase.auth.signInWithPassword).mockResolvedValue({
            data: { user: null, session: null },
            error: { message: 'Invalid login credentials' } as any
        })

        const response = await request(app)
            .post('/auth/login')
            .send({ email: 'wrong@example.com', password: 'wrong' })

        expect(response.ok).toBeTruthy() // Express returns 200 even for errors in this app structure based on res.json({ status: 'error' })
        expect(response.body.status).toBe('error')
        expect(response.body.message).toBe('Invalid login credentials')
    })
})
