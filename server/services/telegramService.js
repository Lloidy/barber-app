const TelegramBot = require('node-telegram-bot-api');

const token = process.env.TELEGRAM_BOT_TOKEN || '';
const chatId = process.env.TELEGRAM_CHAT_ID || '';

let bot = null;

// Only create bot if token is provided
if (token) {
    bot = new TelegramBot(token, { polling: false });
}

const sendNotification = async (message) => {
    if (!token || !chatId) {
        console.log('Telegram notifications not configured');
        return null;
    }
    
    if (!bot) {
        console.error('Telegram bot not initialized');
        return null;
    }
    
    try {
        const result = await bot.sendMessage(chatId, message);
        return result;
    } catch (error) {
        console.error('Error sending Telegram notification:', error.message);
        return null;
    }
};

const sendAppointmentNotification = async (appointment, clientName) => {
    const message = `Новая запись!\n\nКлиент: ${clientName}\nДата/Время: ${new Date(appointment.appointment_date).toLocaleString('ru-RU')}\nСтатус: ${appointment.status}`;
    return sendNotification(message);
};

const sendUpdateNotification = async (appointment, clientName) => {
    const message = `Запись обновлена!\n\nКлиент: ${clientName}\nДата/Время: ${new Date(appointment.appointment_date).toLocaleString('ru-RU')}\nСтатус: ${appointment.status}`;
    return sendNotification(message);
};

module.exports = {
    sendNotification,
    sendAppointmentNotification,
    sendUpdateNotification
};
