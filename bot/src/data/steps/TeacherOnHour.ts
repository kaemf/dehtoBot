import { Context, Telegraf } from "telegraf";
import { Message } from "../../base/main/types";
import Questions from "./teacherOnHour/questions";
import Register from "./teacherOnHour/register";
import { Update } from "telegraf/typings/core/types/typegram";

export default async function TeacherOnHour(onTextMessage: Message, dbProcess: any, notifbot: Telegraf<Context<Update>>, notiftoken: string) {
    await Register(onTextMessage, dbProcess);
    await Questions(onTextMessage);
}