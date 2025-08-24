/**
 * Validates tracking number format
 * @param {string} trackingNumber - The tracking number to validate
 * @returns {boolean} - True if valid, false otherwise
 */
function validateTrackingNumber(trackingNumber) {
    if (!trackingNumber || typeof trackingNumber !== 'string') {
        return false;
    }

    // Remove spaces and dashes
    const cleanNumber = trackingNumber.replace(/[\s\-]/g, '');
    
    // Check if it's a 14-digit number (standard Nova Poshta format)
    const trackingNumberRegex = /^\d{14}$/;
    
    return trackingNumberRegex.test(cleanNumber);
}

/**
 * Parses input message to extract tracking numbers and phone
 * @param {string} message - The user message
 * @returns {Object} - Object with tracking data
 */
function parseTrackingMessage(message) {
    if (!message || typeof message !== 'string') {
        return { valid: false, data: [] };
    }

    const lines = message.trim().split('\n');
    const trackingData = [];
    let commonPhone = null;

    for (let line of lines) {
        line = line.trim();
        if (!line) continue;

        // Check for ТТН-ТЕЛЕФОН format
        if (line.includes('-')) {
            const parts = line.split('-');
            if (parts.length === 2) {
                const ttn = parts[0].trim();
                const phone = parts[1].trim();
                
                if (validateTrackingNumber(ttn) && validatePhoneNumber(phone)) {
                    trackingData.push({
                        documentNumber: ttn.replace(/[\s\-]/g, ''),
                        phone: normalizePhoneNumber(phone)
                    });
                }
            }
        } 
        // Check for just ТТН (will use common phone if available)
        else if (validateTrackingNumber(line)) {
            trackingData.push({
                documentNumber: line.replace(/[\s\-]/g, ''),
                phone: commonPhone || ''
            });
        }
        // Check if line is a phone number (to use as common phone)
        else if (validatePhoneNumber(line)) {
            commonPhone = normalizePhoneNumber(line);
            // Apply common phone to all previous entries without phone
            trackingData.forEach(item => {
                if (!item.phone) {
                    item.phone = commonPhone;
                }
            });
        }
    }

    return {
        valid: trackingData.length > 0,
        data: trackingData
    };
}

/**
 * Normalizes phone number to Ukrainian format
 * @param {string} phoneNumber - The phone number to normalize
 * @returns {string} - Normalized phone number
 */
function normalizePhoneNumber(phoneNumber) {
    if (!phoneNumber) return '';
    
    // Remove all non-digit characters
    let cleanNumber = phoneNumber.replace(/\D/g, '');
    
    // Handle only Ukrainian formats
    if (cleanNumber.startsWith('380')) {
        return cleanNumber;
    } else if (cleanNumber.startsWith('0')) {
        return '38' + cleanNumber;
    }
    
    return cleanNumber;
}

/**
 * Validates phone number format
 * @param {string} phoneNumber - The phone number to validate
 * @returns {boolean} - True if valid, false otherwise
 */
function validatePhoneNumber(phoneNumber) {
    if (!phoneNumber || typeof phoneNumber !== 'string') {
        return false;
    }

    // Remove all non-digit characters
    const cleanNumber = phoneNumber.replace(/\D/g, '');
    
    // Check Ukrainian phone formats:
    // 380xxxxxxxxx (12 digits) or 0xxxxxxxxx (10 digits)
    return (cleanNumber.startsWith('380') && cleanNumber.length === 12) ||
           (cleanNumber.startsWith('0') && cleanNumber.length === 10);
}

/**
 * Validates email format
 * @param {string} email - The email to validate
 * @returns {boolean} - True if valid, false otherwise
 */
function validateEmail(email) {
    if (!email || typeof email !== 'string') {
        return false;
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return emailRegex.test(email);
}

/**
 * Sanitizes user input to prevent injection attacks
 * @param {string} input - The input to sanitize
 * @returns {string} - Sanitized input
 */
function sanitizeInput(input) {
    if (!input || typeof input !== 'string') {
        return '';
    }

    // Remove potentially dangerous characters
    return input
        .replace(/[<>]/g, '') // Remove < and >
        .replace(/javascript:/gi, '') // Remove javascript: protocol
        .replace(/on\w+=/gi, '') // Remove event handlers
        .trim();
}

/**
 * Formats tracking number for display
 * @param {string} trackingNumber - The tracking number to format
 * @returns {string} - Formatted tracking number
 */
function formatTrackingNumber(trackingNumber) {
    if (!validateTrackingNumber(trackingNumber)) {
        return trackingNumber;
    }

    // Add spaces for better readability: 20400000000000 -> 2040 0000 0000 00
    const cleanNumber = trackingNumber.replace(/[\s\-]/g, '');
    return cleanNumber.replace(/(\d{4})(\d{4})(\d{4})(\d{2})/, '$1 $2 $3 $4');
}

/**
 * Validates chat ID format
 * @param {string|number} chatId - The chat ID to validate
 * @returns {boolean} - True if valid, false otherwise
 */
function validateChatId(chatId) {
    if (chatId === null || chatId === undefined) {
        return false;
    }

    // Convert to string and check if it's a valid number
    const chatIdStr = String(chatId);
    return /^-?\d+$/.test(chatIdStr);
}

module.exports = {
    validateTrackingNumber,
    validatePhoneNumber,
    validateEmail,
    sanitizeInput,
    formatTrackingNumber,
    validateChatId,
    parseTrackingMessage,
    normalizePhoneNumber
}; 