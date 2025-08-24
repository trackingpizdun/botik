const { NovaPoshtaService } = require('../src/services/novaPoshtaService');

describe('NovaPoshtaService', () => {
    let service;

    beforeEach(() => {
        service = new NovaPoshtaService();
    });

    describe('validateTrackingNumber', () => {
        test('should validate correct tracking number', () => {
            const validNumbers = [
                '20400000000000',
                '20400000000001',
                '2040 0000 0000 00',
                '2040-0000-0000-00'
            ];

            validNumbers.forEach(number => {
                expect(service.validateTrackingNumber(number)).toBe(true);
            });
        });

        test('should reject invalid tracking numbers', () => {
            const invalidNumbers = [
                '123',
                '2040000000000',
                '204000000000000',
                'abc123def456',
                '',
                null,
                undefined
            ];

            invalidNumbers.forEach(number => {
                expect(service.validateTrackingNumber(number)).toBe(false);
            });
        });
    });

    describe('getStatusText', () => {
        test('should return correct status text for known codes', () => {
            const statusMap = {
                '1': 'Новая',
                '2': 'В пути',
                '3': 'Прибыла в отделение',
                '4': 'Получена',
                '5': 'Возвращена'
            };

            Object.entries(statusMap).forEach(([code, expectedText]) => {
                expect(service.getStatusText(code)).toBe(expectedText);
            });
        });

        test('should return fallback for unknown status codes', () => {
            expect(service.getStatusText('999')).toBe('Статус 999');
            expect(service.getStatusText('unknown')).toBe('Статус unknown');
        });
    });

    describe('parseTrackingResponse', () => {
        test('should parse valid API response', () => {
            const mockResponse = {
                data: [{
                    Number: '20400000000000',
                    Status: '1',
                    DateCreated: '2024-01-01',
                    SenderAddress: 'Киев',
                    RecipientAddress: 'Львов',
                    CostOnSite: '100',
                    Weight: '2.5',
                    Description: 'Тестовое отправление'
                }]
            };

            const result = service.parseTrackingResponse(mockResponse);

            expect(result.number).toBe('20400000000000');
            expect(result.status).toBe('Новая');
            expect(result.dateCreated).toBe('2024-01-01');
            expect(result.senderAddress).toBe('Киев');
            expect(result.recipientAddress).toBe('Львов');
            expect(result.cost).toBe('100 грн');
            expect(result.weight).toBe('2.5 кг');
            expect(result.description).toBe('Тестовое отправление');
        });

        test('should handle empty response', () => {
            const mockResponse = { data: [] };
            const result = service.parseTrackingResponse(mockResponse);

            expect(result.number).toBe('Не найдено');
            expect(result.status).toBe('Информация не найдена');
        });

        test('should handle missing fields', () => {
            const mockResponse = {
                data: [{
                    Number: '20400000000000'
                }]
            };

            const result = service.parseTrackingResponse(mockResponse);

            expect(result.number).toBe('20400000000000');
            expect(result.status).toBe('Неизвестно');
            expect(result.dateCreated).toBe('Не указана');
            expect(result.senderAddress).toBe('Не указано');
            expect(result.recipientAddress).toBe('Не указано');
            expect(result.cost).toBe('Не указана');
        });
    });
}); 