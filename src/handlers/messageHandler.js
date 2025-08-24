const { trackShipment, trackMultipleShipments } = require('../services/novaPoshtaService');
const { logger } = require('../utils/logger');
const { validateTrackingNumber, parseTrackingMessage } = require('../utils/validators');
const { formatTrackingInfo, formatTrackingInfoShort, splitMessage, buildRefreshKeyboard } = require('../utils/formatters');

async function handleMessage(msg, bot) {
    const chatId = msg.chat.id;
    const text = msg.text;
    const username = msg.from.username || msg.from.first_name;

    logger.info(`Received message from ${username} (${chatId}): ${text}`);

    try {
        // Handle /start command
        if (text === '/start') {
            await sendWelcomeMessage(chatId, bot);
            return;
        }

        // Handle /help command
        if (text === '/help') {
            await sendHelpMessage(chatId, bot);
            return;
        }

        // Parse tracking message (supports multiple formats)
        const parsedMessage = parseTrackingMessage(text);
        if (parsedMessage.valid) {
            if (parsedMessage.data.length === 1) {
                // Single tracking number
                const trackingData = parsedMessage.data[0];
                await handleSingleTrackingRequest(chatId, trackingData.documentNumber, trackingData.phone, bot);
            } else {
                // Multiple tracking numbers
                await handleMultipleTrackingRequest(chatId, parsedMessage.data, bot);
            }
            return;
        }

        // Handle simple tracking number (backward compatibility)
        if (validateTrackingNumber(text)) {
            await handleSingleTrackingRequest(chatId, text, '', bot);
            return;
        }

        // Default response for unrecognized input
        await sendDefaultMessage(chatId, bot);

    } catch (error) {
        logger.error('Error handling message:', error);
        await bot.sendMessage(chatId, 'Произошла ошибка при обработке вашего запроса. Попробуйте позже.');
    }
}

async function sendWelcomeMessage(chatId, bot) {
    const welcomeText = `
🚚 Вітаємо в боті відстеження Нової Пошти!

📦 <b>Підтримувані формати:</b>

1️⃣ <b>Простий ТТН:</b>
<code>20400000000000</code>

2️⃣ <b>ТТН з телефоном:</b>
<code>20400000000000-380501234567</code>

3️⃣ <b>Кілька відправлень:</b>
<code>20400000000000-380501234567
20400000000001-380501234567</code>

4️⃣ <b>Спільний телефон:</b>
<code>380501234567
20400000000000
20400000000001</code>

📞 <b>Формати телефонів:</b>
• <code>380501234567</code> - повний формат
• <code>0501234567</code> - без +38

Для отримання довідки використовуйте /help
    `;
    
    await bot.sendMessage(chatId, welcomeText.trim(), { parse_mode: 'HTML' });
}

async function sendHelpMessage(chatId, bot) {
    const helpText = `
📋 <b>Довідка з використання бота:</b>

🔍 <b>Що показує бот:</b>
• Дата створення відправлення
• Орієнтовна дата доставки  
• Поточний статус
• ПІБ отримувача
• Адреса та місто отримувача
• Номер телефону отримувача

📝 <b>Формати запитів:</b>
• Один ТТН: <code>20400000000000</code>
• ТТН з телефоном: <code>20400000000000-380501234567</code>
• Кілька ТТН у одному повідомленні

⚡ <b>Команди:</b>
/start - Почати роботу з ботом
/help - Показати цю довідку

❓ <b>Вимоги:</b>
• ТТН повинен містити 14 цифр
• Телефон в українському форматі (380XXXXXXXXX або 0XXXXXXXXX)

Якщо у вас є питання, зверніться до адміністратора.
    `;
    
    await bot.sendMessage(chatId, helpText.trim(), { parse_mode: 'HTML' });
}

async function handleSingleTrackingRequest(chatId, trackingNumber, phone, bot) {
    try {
        // Send "typing" indicator
        await bot.sendChatAction(chatId, 'typing');
        
        // Get tracking information
        const trackingInfo = await trackShipment(trackingNumber, phone);
        
        if (trackingInfo.success) {
            await sendTrackingInfo(chatId, trackingInfo.data, bot, trackingNumber, phone);
        } else {
            await bot.sendMessage(chatId, `❌ Не удалось найти информацию по номеру ${trackingNumber}. Проверьте правильность номера.`);
        }
    } catch (error) {
        logger.error('Error tracking shipment:', error);
        await bot.sendMessage(chatId, 'Произошла ошибка при получении информации об отправлении. Попробуйте позже.');
    }
}

async function handleMultipleTrackingRequest(chatId, documents, bot) {
    try {
        // Send "typing" indicator
        await bot.sendChatAction(chatId, 'typing');
        
        // Get tracking information for multiple documents
        const trackingInfo = await trackMultipleShipments(documents);
        
        if (trackingInfo.success && trackingInfo.data.length > 0) {
            // Send each shipment as a separate message with its own refresh button
            for (const result of trackingInfo.data) {
                const ttn = result.documentNumber;
                const phone = result.phone || '';
                if (result.success) {
                    const message = formatTrackingInfo(result.data);
                    const keyboard = buildRefreshKeyboard(ttn, phone);
                    await bot.sendMessage(chatId, message, { parse_mode: 'HTML', reply_markup: keyboard });
                } else {
                    const header = `<b>ТТН ${ttn}</b>\n`;
                    await bot.sendMessage(chatId, header + `❌ Помилка: ${result.error || 'Інформацію не знайдено'}`, { parse_mode: 'HTML' });
                }
                // small delay to respect rate limits
                await new Promise(r => setTimeout(r, 100));
            }
        } else {
            await bot.sendMessage(chatId, '❌ Не удалось найти информацию по указанным номерам. Проверьте правильность номеров и телефонов.');
        }
    } catch (error) {
        logger.error('Error tracking multiple shipments:', error);
        await bot.sendMessage(chatId, 'Произошла ошибка при получении информации об отправлениях. Попробуйте позже.');
    }
}

async function sendTrackingInfo(chatId, trackingData, bot, ttn, phone) {
    const message = formatTrackingInfo(trackingData);
    const keyboard = buildRefreshKeyboard(ttn, phone);
    await bot.sendMessage(chatId, message, { parse_mode: 'HTML', reply_markup: keyboard });
}

// sendMultipleTrackingInfo is no longer used; each shipment is sent separately with its own button

// formatting helpers moved to utils/formatters

async function sendDefaultMessage(chatId, bot) {
    const defaultText = `
❓ Я не розумію ваш запит.

Надішліть мені номер накладної (ТТН) для отримання інформації про відправлення, або використовуйте команду /help для довідки.

📝 <b>Приклади правильних запитів:</b>
• <code>20400000000000</code>
• <code>20400000000000-380501234567</code>
    `;
    
    await bot.sendMessage(chatId, defaultText.trim(), { parse_mode: 'HTML' });
}

module.exports = {
    handleMessage
}; 