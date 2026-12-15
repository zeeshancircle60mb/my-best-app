const express = require('express');
const http = require('http');
const TelegramBot = require('node-telegram-bot-api');

const app = express();
const server = http.createServer(app);

// Telegram Bot Setup
const BOT_TOKEN = process.env.TELEGRAM_BOT_TOKEN;
const CHAT_ID = process.env.TELEGRAM_CHAT_ID;

if (!BOT_TOKEN || !CHAT_ID) {
  console.error('Missing TELEGRAM_BOT_TOKEN or TELEGRAM_CHAT_ID environment variables');
  process.exit(1);
}

const bot = new TelegramBot(BOT_TOKEN, { polling: true });

// Store active sessions
const activeSessions = new Map();

// Bot Commands
bot.onText(/\/start/, (msg) => {
  const chatId = msg.chat.id;
  activeSessions.set(chatId, { active: true });
  
  bot.sendMessage(chatId, '✅ FlashBot Server Started!\n\n' +
    '📷 Send /flash to take a photo\n' +
    '📤 Send /upload to upload last photo\n' +
    '⏹️ Send /stop to stop the bot');
});

bot.onText(/\/flash/, (msg) => {
  const chatId = msg.chat.id;
  
  // Send signal to mobile app to take photo
  const signal = {
    type: 'flash',
    timestamp: Date.now(),
    chatId: chatId
  };
  
  // You can add Webhook or WebSocket here to send signal to mobile app
  console.log('Flash signal sent:', signal);
  
  bot.sendMessage(chatId, '📸 Taking photo...');
});

bot.onText(/\/upload/, (msg) => {
  const chatId = msg.chat.id;
  
  // Get last photo and send it
  const lastPhoto = activeSessions.get(chatId)?.lastPhoto;
  
  if (lastPhoto) {
    bot.sendPhoto(chatId, lastPhoto, { caption: '📤 Here is your photo!' });
  } else {
    bot.sendMessage(chatId, '⚠️ No photo available. Use /flash first!');
  }
});

bot.onText(/\/stop/, (msg) => {
  const chatId = msg.chat.id;
  activeSessions.delete(chatId);
  bot.sendMessage(chatId, '⏹️ FlashBot Server Stopped!');
});

// Health Check Endpoint
app.get('/', (req, res) => {
  res.json({
    status: 'FlashBot Server Running',
    time: new Date().toISOString(),
    sessions: activeSessions.size
  });
});

// Listen on port
const PORT = process.env.PORT || 3000;
server.listen(PORT, () => {
  console.log(`🚀 FlashBot Server running on port ${PORT}`);
  console.log(`📱 Telegram Bot connected`);
});

// Handle WebSocket for real-time communication (optional)
const WebSocket = require('ws');
const wss = new WebSocket.Server({ server });

wss.on('connection', (ws) => {
  console.log('WebSocket connected');
  
  ws.on('message', (message) => {
    const data = JSON.parse(message);
    console.log('Received:', data);
    
    // Handle photo upload from mobile app
    if (data.type === 'photo') {
      const chatId = data.chatId;
      const session = activeSessions.get(chatId);
      
      if (session) {
        session.lastPhoto = data.photo;
        console.log(`Photo stored for chat ${chatId}`);
      }
    }
  });
});