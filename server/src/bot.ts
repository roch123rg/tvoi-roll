import { Bot } from 'grammy';
import { pool } from './db.js';

const BOT_TOKEN = process.env.BOT_TOKEN!;
const WEBAPP_URL = process.env.WEBAPP_URL!;

export const bot = new Bot(BOT_TOKEN);

bot.command('start', async (ctx) => {
  await ctx.reply('Добро пожаловать в «Твой ролл»! 🍣\nНажмите кнопку ниже, чтобы открыть меню.', {
    reply_markup: {
      inline_keyboard: [[{ text: '🍣 Открыть меню', web_app: { url: WEBAPP_URL } }]],
    },
  });
});

export async function notifyAdmins(text: string, orderId: number) {
  const { rows } = await pool.query('SELECT telegram_id FROM admins');
  for (const row of rows) {
    try {
      await bot.api.sendMessage(row.telegram_id, text, {
        reply_markup: {
          inline_keyboard: [
            [{ text: '✅ Подтвердить оплату', callback_data: `confirm_${orderId}` }],
            [{ text: '📋 Открыть админку', web_app: { url: `${WEBAPP_URL}?admin=1` } }],
          ],
        },
      });
    } catch (e) {
      console.error('Не смог отправить', row.telegram_id, e);
    }
  }
}

bot.callbackQuery(/^confirm_(\d+)$/, async (ctx) => {
  const orderId = ctx.match![1];
  await pool.query("UPDATE orders SET status='paid', updated_at=NOW() WHERE id=$1", [orderId]);
  await ctx.answerCallbackQuery('Оплата подтверждена ✅');
  await ctx.editMessageReplyMarkup({ reply_markup: undefined });
});

export async function startBot() {
  bot.start();
  console.log('Бот запущен');
}
