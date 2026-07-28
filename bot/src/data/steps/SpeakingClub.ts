import { Message } from "../../base/main/types";
import Payment from "./speakingClub/payment";
import Handler from "./speakingClub/handler";
import { Context, Telegraf } from "telegraf";
import { Update } from "telegraf/typings/core/types/typegram";
import Registration from "./speakingClub/registration";
import CreateClub from "./speakingClub/create";
import DeleteClub from "./speakingClub/delete";
import EditClub from "./speakingClub/edit";
import PersonalStudentHandler from "./speakingClub/students/PersonalStudentHandler";
import SpeakingClubPersonalUser from "./speakingClub/users/SpeakingClubPersonalUser";

export default async function SpeakingClub(onTextMessage: Message, onPhotoMessage: Message, onDocumentationMessage: Message, dbProcess: any, db: any, bot: Telegraf<Context<Update>>, notifbot: Telegraf<Context<Update>>) {
    await Handler(onTextMessage, onPhotoMessage, dbProcess);
    await Payment(onTextMessage, onPhotoMessage, dbProcess, db, bot);
    await Registration(onTextMessage, dbProcess, notifbot);
    await CreateClub(onTextMessage, onDocumentationMessage, dbProcess);
    await DeleteClub(onTextMessage, dbProcess, db);
    await EditClub(onTextMessage, onDocumentationMessage, dbProcess, db);

    await PersonalStudentHandler(onTextMessage, dbProcess, db);
    await SpeakingClubPersonalUser(onTextMessage, dbProcess, db);
}