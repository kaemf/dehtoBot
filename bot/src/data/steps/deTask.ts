import { Context, Telegraf } from "telegraf";
import { Message } from "../../base/main/types";
import { Update } from "telegraf/typings/core/types/typegram";
import Teacher from "./deTask/teacher";
import Student from "./deTask/student";

export default async function DeTask(onTextMessage: Message, onPhotoMessage: Message, dbProcess: any, db: any, notifbot: Telegraf<Context<Update>>, notiftoken: string) {
    await Teacher(onTextMessage, dbProcess);
    await Student(onTextMessage, dbProcess);
}