// DehtoBot for Zhytomir Politechnical University
// Developed by Yaroslav Volkivskyi (TheLaidSon)

// Actual vDiploma

// Initialization File

import { Telegraf } from "telegraf";
import { createClient } from "redis";
import { MongoClient } from "mongodb";
import { versionBot } from "../../data/general/chats";
import dotenv from 'dotenv';
import { InputFile } from "telegraf/typings/core/types/typegram";

dotenv.config();

const MONGO_URI_DEFAULT = 'mongodb://localhost:27017/?family=4';

async function connectToClubDB() {
  try {
    const client = new MongoClient(process.env.MONGO_URI || MONGO_URI_DEFAULT);

    await client.connect();

    console.log("Done");
    return client;
  } catch (error) {
    console.error('\n\nFatal Error to connect to MongoDB:\n', error);
    process.exit(1);
  }
}

export default async function init() {

  console.log(`\n     DehtoBot ${versionBot}\n\n   Developed by Yaroslav Volkivskyi (TheLaidSon)\n\n\n`);

  console.log("Creating redis client...");
  const redis = createClient();
  redis.on("error", (err) => console.log("Redis Client Error", err));
  console.log("Done");

  console.log("Connecting to redis server...");
  await redis.connect();
  console.log("Done");

  console.log("Connecting to mongodb...")
  const botdb = await connectToClubDB();

  console.log("Creating telegraf bots instanse...");
  const bot = new Telegraf(process.env.MAIN!),
    bot_notification = new Telegraf(process.env.NOTIF!);
  console.log("Done\n");

  bot.use(async (ctx, next) => {
    const originalSendMessage = ctx.telegram.sendMessage,
      originalSendPhoto = ctx.telegram.sendPhoto,
      originalSendDocument = ctx.telegram.sendDocument,
      originalReply = ctx.reply;

    ctx.telegram.sendMessage = async (chatId: string | number, text: string, extra?: any) => {
      const finalExtra = { ...extra, parse_mode: 'HTML' };
      if (extra && !extra.reply_markup) {
        finalExtra.reply_markup = { remove_keyboard: true };
      }
      return originalSendMessage.call(ctx.telegram, chatId, text, finalExtra);
    };

    ctx.telegram.sendPhoto = async (chatId: string | number, photo: string | InputFile, extra?: any) => {
      const finalExtra = { ...extra, parse_mode: 'HTML' };
      if (extra && !extra.reply_markup) {
        finalExtra.reply_markup = { remove_keyboard: true };
      }
      return originalSendPhoto.call(ctx.telegram, chatId, photo, finalExtra);
    };

    ctx.telegram.sendDocument = async (chatId: string | number, document: string | InputFile, extra?: any) => {
      const finalExtra = { ...extra, parse_mode: 'HTML' };
      if (extra && !extra.reply_markup) {
        finalExtra.reply_markup = { remove_keyboard: true };
      }
      return originalSendDocument.call(ctx.telegram, chatId, document, finalExtra);
    };

    ctx.reply = async (text: string, extra?: any) => {
      const finalExtra = { ...extra, parse_mode: 'HTML' };
      if (extra && !extra.reply_markup) {
        finalExtra.reply_markup = { remove_keyboard: true };
      }
      return originalReply.call(ctx, text, finalExtra);
    };

    await next();
  })

  console.warn('\n\n  BOT READY TO WORK!\n\n')

  // wrap redis with helper functions
  const wRedis = ({
    getAll: (id: number) => async () => redis.hGetAll(`${id}`),
    get: (id: number) => async (property: string) => await redis.hGet(`${id}`, property),
    set: (id: number) => (property: string) => async (new_value: string) => await redis.hSet(`${id}`, property, new_value)
  })

  return [bot, bot_notification, process.env.MAIN, wRedis, botdb] as const;
}