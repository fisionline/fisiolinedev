import { setupServer } from 'msw/node'
import { http, HttpResponse } from 'msw'

const handlers = [
    http.get('*/rest/v1/users', () => {
        return HttpResponse.json([
            { id: '123', email: 'test@example.com', nome: 'Test User' }
        ])
    }),
    // Add more handlers as needed
]

export const server = setupServer(...handlers)
