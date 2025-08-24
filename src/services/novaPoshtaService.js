const axios = require('axios');
const { logger } = require('../utils/logger');

class NovaPoshtaService {
    constructor() {
        this.apiUrl = process.env.NOVA_POSHTA_API_URL || 'https://api.novaposhta.ua/v2.0/json/';
        this.apiKey = process.env.NOVA_POSHTA_API_KEY;
        
        if (!this.apiKey) {
            logger.warn('Nova Poshta API key is not set. Some features may not work.');
        }
    }

    async trackShipment(trackingNumber, phone = '') {
        try {
            logger.info(`Tracking shipment: ${trackingNumber} with phone: ${phone}`);

            const requestData = {
                apiKey: this.apiKey,
                modelName: 'TrackingDocumentGeneral',
                calledMethod: 'getStatusDocuments',
                methodProperties: {
                    Documents: [
                        {
                            DocumentNumber: trackingNumber,
                            Phone: phone
                        }
                    ]
                }
            };

            const response = await axios.post(this.apiUrl, requestData, {
                headers: {
                    'Content-Type': 'application/json'
                },
                timeout: 10000
            });

            if (response.data && response.data.success) {
                const trackingData = this.parseTrackingResponse(response.data);
                return {
                    success: true,
                    data: trackingData
                };
            } else {
                logger.error('Nova Poshta API error:', response.data);
                return {
                    success: false,
                    error: response.data.errors || 'Unknown API error'
                };
            }

        } catch (error) {
            logger.error('Error tracking shipment:', error);
            return {
                success: false,
                error: error.message || 'Network error'
            };
        }
    }

    async trackMultipleShipments(documents) {
        try {
            logger.info(`Tracking multiple shipments: ${documents.length} documents`);

            const requestData = {
                apiKey: this.apiKey,
                modelName: 'TrackingDocumentGeneral',
                calledMethod: 'getStatusDocuments',
                methodProperties: {
                    Documents: documents.map(doc => ({
                        DocumentNumber: doc.documentNumber,
                        Phone: doc.phone || ''
                    }))
                }
            };

            const response = await axios.post(this.apiUrl, requestData, {
                headers: {
                    'Content-Type': 'application/json'
                },
                timeout: 15000 // Увеличиваем таймаут для множественных запросов
            });

            if (response.data && response.data.success) {
                const results = [];
                
                if (response.data.data && response.data.data.length > 0) {
                    response.data.data.forEach((item, index) => {
                        results.push({
                            documentNumber: documents[index]?.documentNumber || 'Неизвестно',
                            phone: documents[index]?.phone || '',
                            success: true,
                            data: this.parseTrackingResponseItem(item)
                        });
                    });
                } else {
                    // Если нет данных, создаем пустые результаты
                    documents.forEach(doc => {
                        results.push({
                            documentNumber: doc.documentNumber,
                            phone: doc.phone || '',
                            success: false,
                            error: 'Информация не найдена'
                        });
                    });
                }

                return {
                    success: true,
                    data: results
                };
            } else {
                logger.error('Nova Poshta API error:', response.data);
                return {
                    success: false,
                    error: response.data.errors || 'Unknown API error'
                };
            }

        } catch (error) {
            logger.error('Error tracking multiple shipments:', error);
            return {
                success: false,
                error: error.message || 'Network error'
            };
        }
    }

    parseTrackingResponse(apiResponse) {
        try {
            if (!apiResponse.data || !apiResponse.data.length) {
                return {
                    number: 'Не найдено',
                    status: 'Информация не найдена',
                    dateCreated: 'Не указана',
                    senderAddress: 'Не указано',
                    recipientAddress: 'Не указано',
                    cost: 'Не указана'
                };
            }

            const document = apiResponse.data[0];
            return this.parseTrackingResponseItem(document);

        } catch (error) {
            logger.error('Error parsing tracking response:', error);
            return {
                number: 'Ошибка парсинга',
                status: 'Ошибка получения данных',
                dateCreated: 'Не указана',
                senderAddress: 'Не указано',
                recipientAddress: 'Не указано',
                cost: 'Не указана'
            };
        }
    }

    parseTrackingResponseItem(document) {
        if (!document) {
            return {
                number: 'Не знайдено',
                status: 'Інформація не знайдена',
                dateCreated: 'Не вказана',
                scheduledDeliveryDate: 'Не вказана',
                recipientFullName: 'Не вказано',
                recipientAddress: 'Не вказано',
                phoneRecipient: 'Не вказано'
            };
        }

        return {
            number: document.Number || 'Не вказан',
            status: this.getStatusText(document.StatusCode || document.Status),
            dateCreated: document.DateCreated || 'Не вказана',
            scheduledDeliveryDate: document.ScheduledDeliveryDate || 'Не вказана',
            recipientFullName: document.RecipientFullName || 'Не вказано',
            recipientAddress: document.RecipientAddress || 'Не вказано',
            phoneRecipient: document.PhoneRecipient || 'Не вказано',
            cityRecipient: document.CityRecipient || 'Не вказано',
            warehouseRecipient: document.WarehouseRecipient || 'Не вказано',
            senderAddress: document.SenderAddress || 'Не вказано',
            cost: document.DocumentCost ? `${document.DocumentCost} грн` : 'Не вказана',
            weight: document.DocumentWeight ? `${document.DocumentWeight} кг` : 'Не вказан',
            cargoDescription: document.CargoDescriptionString || 'Не вказано'
        };
    }

    getStatusText(statusCode) {
        const statusMap = {
            '1': 'Відправник самостійно створив цю накладну, але ще не надав до відправки',
            '2': 'Видалено',
            '3': 'Номер не знайдено',
            '4': 'Відправлення у місті',
            '41': 'Відправлення у місті (локальна доставка)',
            '5': 'Відправлення прямує до міста призначення',
            '6': 'Відправлення у місті призначення, орієнтовна доставка до відділення',
            '7': 'Прибув на відділення',
            '8': 'Прибув на відділення (завантажено в Поштомат)',
            '9': 'Відправлення отримано',
            '10': 'Відправлення отримано. Протягом доби ви одержите SMS про грошовий переказ',
            '11': 'Відправлення отримано. Грошовий переказ видано одержувачу',
            '12': 'Нова Пошта комплектує ваше відправлення',
            '101': 'На шляху до одержувача',
            '102': 'Відмова від отримання (створено замовлення на повернення)',
            '103': 'Відмова від отримання',
            '104': 'Змінено адресу',
            '105': 'Припинено зберігання',
            '106': 'Одержано і створено ЄН зворотньої доставки',
            '111': 'Невдала спроба доставки через відсутність одержувача',
            '112': 'Дата доставки перенесена одержувачем'
        };

        return statusMap[statusCode] || `Невідомий статус ${statusCode}`;
    }

    async getWarehouses(cityRef) {
        try {
            const requestData = {
                apiKey: this.apiKey,
                modelName: 'Address',
                calledMethod: 'getWarehouses',
                methodProperties: {
                    CityRef: cityRef
                }
            };

            const response = await axios.post(this.apiUrl, requestData, {
                headers: {
                    'Content-Type': 'application/json'
                },
                timeout: 10000
            });

            if (response.data && response.data.success) {
                return {
                    success: true,
                    data: response.data.data
                };
            } else {
                return {
                    success: false,
                    error: response.data.errors || 'Unknown API error'
                };
            }

        } catch (error) {
            logger.error('Error getting warehouses:', error);
            return {
                success: false,
                error: error.message || 'Network error'
            };
        }
    }

    async getCities(searchString) {
        try {
            const requestData = {
                apiKey: this.apiKey,
                modelName: 'Address',
                calledMethod: 'getCities',
                methodProperties: {
                    FindByString: searchString
                }
            };

            const response = await axios.post(this.apiUrl, requestData, {
                headers: {
                    'Content-Type': 'application/json'
                },
                timeout: 10000
            });

            if (response.data && response.data.success) {
                return {
                    success: true,
                    data: response.data.data
                };
            } else {
                return {
                    success: false,
                    error: response.data.errors || 'Unknown API error'
                };
            }

        } catch (error) {
            logger.error('Error getting cities:', error);
            return {
                success: false,
                error: error.message || 'Network error'
            };
        }
    }
}

// Create singleton instance
const novaPoshtaService = new NovaPoshtaService();

// Export functions for backward compatibility
async function trackShipment(trackingNumber, phone = '') {
    return await novaPoshtaService.trackShipment(trackingNumber, phone);
}

async function trackMultipleShipments(documents) {
    return await novaPoshtaService.trackMultipleShipments(documents);
}

async function getWarehouses(cityRef) {
    return await novaPoshtaService.getWarehouses(cityRef);
}

async function getCities(searchString) {
    return await novaPoshtaService.getCities(searchString);
}

module.exports = {
    trackShipment,
    trackMultipleShipments,
    getWarehouses,
    getCities,
    NovaPoshtaService
}; 