function formatTrackingInfo(data) {
    return `
📦 <b>Інформація про відправлення</b>

🔢 <b>Номер ТТН:</b> ${data.number || 'Не вказан'}
📅 <b>Дата створення:</b> ${data.dateCreated || 'Не вказана'}
📅 <b>Орієнтовна доставка:</b> ${data.scheduledDeliveryDate || 'Не вказана'}
📊 <b>Статус:</b> ${data.status || 'Невідомо'}

👤 <b>Отримувач:</b>
📝 ПІБ: ${data.recipientFullName || 'Не вказано'}
📍 Адреса: ${data.recipientAddress || 'Не вказано'}
📞 Телефон: ${data.phoneRecipient || 'Не вказано'}

📦 <b>Деталі:</b>
💰 Вартість доставки: ${data.cost || 'Не вказана'}
⚖️ Вага: ${data.weight || 'Не вказан'}
📝 Опис вантажу: ${data.cargoDescription || 'Не вказано'}
    `;
}

function formatTrackingInfoShort(data) {
    return `📊 ${data.status || 'Невідомо'}
👤 ${data.recipientFullName || 'Не вказано'}
📍 ${data.recipientAddress || 'Не вказано'}
📞 ${data.phoneRecipient || 'Не вказано'}\n`;
}

function splitMessage(message, maxLength) {
    const chunks = [];
    let currentChunk = '';
    const lines = message.split('\n');
    
    for (const line of lines) {
        if (currentChunk.length + line.length + 1 > maxLength) {
            if (currentChunk) {
                chunks.push(currentChunk.trim());
                currentChunk = '';
            }
        }
        currentChunk += line + '\n';
    }
    
    if (currentChunk.trim()) {
        chunks.push(currentChunk.trim());
    }
    
    return chunks;
}

function buildRefreshKeyboard(ttn, phone) {
    const payload = `refresh|${ttn}|${phone || ''}`;
    return {
        inline_keyboard: [[{ text: '🔄 Оновити', callback_data: payload }]]
    };
}

module.exports = {
    formatTrackingInfo,
    formatTrackingInfoShort,
    splitMessage,
    buildRefreshKeyboard
};
