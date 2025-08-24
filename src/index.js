require('dotenv').config();
const TelegramBot = require('node-telegram-bot-api');
const express = require('express');
const cors = require('cors');
const { handleMessage } = require('./handlers/messageHandler');
const { handleCallbackQuery } = require('./handlers/callbackHandler');
const { logger } = require('./utils/logger');

// Initialize Express app
const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(cors());
app.use(express.json());

// Initialize Telegram Bot
const bot = new TelegramBot(process.env.TELEGRAM_BOT_TOKEN, { polling: true });

// Bot event handlers
bot.on('message', (msg) => handleMessage(msg, bot));
bot.on('callback_query', (callbackQuery) => handleCallbackQuery(callbackQuery, bot));

// Error handling
bot.on('error', (error) => {
    logger.error('Bot error:', error);
});

bot.on('polling_error', (error) => {
    logger.error('Polling error:', error);
});

// Health check endpoint
app.get('/health', (req, res) => {
    res.json({ status: 'OK', timestamp: new Date().toISOString() });
});

// Start server
app.listen(PORT, () => {
    logger.info(`Server is running on port ${PORT}`);
    logger.info('Bot is starting...');
});

// Graceful shutdown
process.on('SIGINT', () => {
    logger.info('Shutting down bot...');
    bot.stopPolling();
    process.exit(0);
});

module.exports = { bot, app }; 