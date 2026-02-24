import '@testing-library/jest-dom';
import { server } from './__mocks__/mswServer';

beforeAll(() => server.listen());
afterEach(() => server.resetHandlers());
afterAll(() => server.close());
