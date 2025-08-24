const fs = require('fs');
const path = require('path');

class Logger {
    constructor() {
        this.logDir = path.join(__dirname, '../../logs');
        this.ensureLogDirectory();
    }

    ensureLogDirectory() {
        if (!fs.existsSync(this.logDir)) {
            fs.mkdirSync(this.logDir, { recursive: true });
        }
    }

    getTimestamp() {
        return new Date().toISOString();
    }

    formatMessage(level, message, data = null) {
        const timestamp = this.getTimestamp();
        let formattedMessage = `[${timestamp}] [${level.toUpperCase()}] ${message}`;
        
        if (data) {
            if (typeof data === 'object') {
                formattedMessage += ` ${JSON.stringify(data)}`;
            } else {
                formattedMessage += ` ${data}`;
            }
        }
        
        return formattedMessage;
    }

    writeToFile(level, message, data = null) {
        const formattedMessage = this.formatMessage(level, message, data);
        const logFile = path.join(this.logDir, `${level}.log`);
        
        try {
            fs.appendFileSync(logFile, formattedMessage + '\n');
        } catch (error) {
            console.error('Error writing to log file:', error);
        }
    }

    info(message, data = null) {
        const formattedMessage = this.formatMessage('info', message, data);
        console.log(formattedMessage);
        this.writeToFile('info', message, data);
    }

    warn(message, data = null) {
        const formattedMessage = this.formatMessage('warn', message, data);
        console.warn(formattedMessage);
        this.writeToFile('warn', message, data);
    }

    error(message, data = null) {
        const formattedMessage = this.formatMessage('error', message, data);
        console.error(formattedMessage);
        this.writeToFile('error', message, data);
    }

    debug(message, data = null) {
        if (process.env.NODE_ENV === 'development') {
            const formattedMessage = this.formatMessage('debug', message, data);
            console.log(formattedMessage);
            this.writeToFile('debug', message, data);
        }
    }
}

// Create singleton instance
const logger = new Logger();

module.exports = { logger }; 