import { Context, Telegraf } from "telegraf";
import { Message } from "../../base/main/types";
import Handler from "./individual/handler";
import TrialLessons from "./individual/trialLessons";
import { Update } from "telegraf/typings/core/types/typegram";
import Payment from "./individual/payment";
import ScheduleLesson from "./individual/scheduleLesson";
import RescheduleLesson from "./individual/rescheduleLessons";
import CreateTrialLesson from "./individual/createTrialLessons";
import DeleteLesson from "./individual/deleteLesson";
import TeacherHandler from "./individual/teacherHandler";

export default async function IndividualLessons(onTextMessage: Message, onPhotoMessage: Message, dbProcess: any, db: any, notifbot: Telegraf<Context<Update>>, notiftoken: string) {
    await Handler(onTextMessage, dbProcess);
    await TrialLessons(onTextMessage, dbProcess, notifbot);
    await Payment(onTextMessage, onPhotoMessage, dbProcess, notifbot, notiftoken);
    await TeacherHandler(onTextMessage, dbProcess);
    await ScheduleLesson(onTextMessage, dbProcess, notifbot);
    await RescheduleLesson(onTextMessage, dbProcess, notifbot);
    await CreateTrialLesson(onTextMessage, dbProcess, notifbot, db);
    await DeleteLesson(onTextMessage, dbProcess, notifbot, notiftoken);
}