// Mock environment variables for testing
process.env.NODE_ENV = 'test';
process.env.TELEGRAM_BOT_TOKEN = 'test_token';
process.env.NOVA_POSHTA_API_KEY = 'test_api_key';
process.env.NOVA_POSHTA_API_URL = 'https://api.novaposhta.ua/v2.0/json/';
process.env.PORT = '3001';

// Mock console methods to reduce noise in tests
global.console = {
    ...console,
    log: jest.fn(),
    warn: jest.fn(),
    error: jest.fn(),
    info: jest.fn(),
    debug: jest.fn()
}; 