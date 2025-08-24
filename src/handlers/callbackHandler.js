const { logger } = require('../utils/logger');
const { trackShipment } = require('../services/novaPoshtaService');
const { formatTrackingInfo, buildRefreshKeyboard } = require('../utils/formatters');

async function handleCallbackQuery(callbackQuery, bot) {
    const chatId = callbackQuery.message.chat.id;
    const data = callbackQuery.data;
    const username = callbackQuery.from.username || callbackQuery.from.first_name;

    logger.info(`Received callback query from ${username} (${chatId}): ${data}`);

    try {
        // Handle different callback types
        switch (true) {
            case data.startsWith('refresh|'): {
                const [, ttn, phone] = data.split('|');
                await handleRefresh(callbackQuery, bot, ttn, phone);
                break;
            }
            case 'help':
                await bot.answerCallbackQuery(callbackQuery.id); // close spinner
                await sendHelpMessage(chatId, bot);
                break;
            case 'track_again':
                await bot.answerCallbackQuery(callbackQuery.id); // close spinner
                await sendTrackAgainMessage(chatId, bot);
                break;
            default:
                logger.warn(`Unknown callback query: ${data}`);
                await bot.answerCallbackQuery(callbackQuery.id, { text: 'Невідома команда', show_alert: false });
                await bot.sendMessage(chatId, 'Неизвестная команда.');
        }

    } catch (error) {
        logger.error('Error handling callback query:', error);
        await bot.sendMessage(chatId, 'Произошла ошибка при обработке запроса. Попробуйте позже.');
    }
}

async function handleRefresh(callbackQuery, bot, ttn, phone) {
    const chatId = callbackQuery.message.chat.id;
    const messageId = callbackQuery.message.message_id;
    try {
        const res = await trackShipment(ttn, phone || '');
        if (res.success) {
            const text = formatTrackingInfo(res.data);
            const replyMarkup = buildRefreshKeyboard(ttn, phone || '');
            const currentText = (callbackQuery.message.text || callbackQuery.message.caption || '').trim();
            if (currentText === text.trim()) {
                await bot.answerCallbackQuery(callbackQuery.id, { text: 'Дані вже актуальні', show_alert: false });
                return;
            }
            await bot.editMessageText(text, {
                chat_id: chatId,
                message_id: messageId,
                parse_mode: 'HTML',
                reply_markup: replyMarkup
            });
            await bot.answerCallbackQuery(callbackQuery.id, { text: 'Оновлено', show_alert: false });
        } else {
            await bot.answerCallbackQuery(callbackQuery.id, { text: 'Інформацію не знайдено', show_alert: false });
        }
    } catch (e) {
        const msg = (e && e.message) || '';
        if (msg.includes('message is not modified')) {
            await bot.answerCallbackQuery(callbackQuery.id, { text: 'Дані вже актуальні', show_alert: false });
            return;
        }
        logger.error('Error on refresh:', e);
        await bot.answerCallbackQuery(callbackQuery.id, { text: 'Помилка оновлення', show_alert: false });
    }
}

async function sendHelpMessage(chatId, bot) {
    const helpText = `
📋 Справка по использованию бота:

1. Отправьте номер накладной (ТТН) для получения информации об отправлении
2. Номер должен содержать 14 цифр
3. Бот покажет статус, даты, адреса и другую информацию

Команды:
/start - Начать работу с ботом
/help - Показать эту справку

Если у вас есть вопросы, обратитесь к администратору.
    `;
    
    await bot.sendMessage(chatId, helpText.trim());
}

async function sendTrackAgainMessage(chatId, bot) {
    const message = `
🔍 Отправьте новый номер накладной для отслеживания:

Примеры номеров:
• 20400000000000
• 20400000000001
    `;
    
    await bot.sendMessage(chatId, message.trim());
}

module.exports = {
    handleCallbackQuery
}; 