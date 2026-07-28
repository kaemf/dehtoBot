import { Context, Telegraf } from "telegraf";
import { CheckException } from "../../../base/handlers/check";
import DateRecord from "../../../base/handlers/getTime";
import { Message } from "../../../base/main/types";
import script from "../../general/script";
import keyboards from "../../keyboard/keyboards";
import { SendNotification } from "../../notifications/notificationProcess";
import { Update } from "telegraf/typings/core/types/typegram";

export default async function TrialLessons(onTextMessage: Message, dbProcess: any, notifbot: Telegraf<Context<Update>>) {
    onTextMessage('GraphicRespondAndCountRequest', async(ctx, user, set, data) => {
        const userI = await dbProcess.ShowOneUser(ctx?.chat?.id ?? -1);

        if (CheckException.BackRoot(data)) {
            ctx.reply(script.entire.chooseFunction, {
                parse_mode: "Markdown",
                reply_markup: {
                one_time_keyboard: true,
                keyboard: keyboards.mainMenu(ctx?.chat?.id ?? -1, userI!.role)
                }
            })
            await set('state')('FunctionRoot'); 
        }
        else if (CheckException.TextException(data)){
            await set('graphic')(data.text);
            ctx.reply(script.trialLesson.countOfLessonsRequest)
            await set('state')('CountRespondAndLevelRequest');
        }
        else ctx.reply(script.errorException.textGettingError.defaultException);
    })

    onTextMessage('CountRespondAndLevelRequest', async(ctx, user, set, data) => {
        if (CheckException.BackRoot(data)) {
            ctx.reply(script.trialLesson.niceWhatATime);
            await set('state')('GraphicRespondAndCountRequest');
        }
        else if (CheckException.TextException(data)){
            await set('countOfLessons')(data.text);
            ctx.reply(script.trialLesson.levelLanguageRequest);
            await set('state')('LevelRespondAndRequestQuestions');
        }
        else ctx.reply(script.errorException.textGettingError.defaultException);
    })

    onTextMessage('LevelRespondAndRequestQuestions', async (ctx, user, set, data) => {
        if (CheckException.BackRoot(data)){
            ctx.reply(script.trialLesson.countOfLessonsRequest)
            await set('state')('CountRespondAndLevelRequest');
        }
        else if (CheckException.TextException(data)){
            await set('languagelevel')(data.text);
        
            ctx.reply(script.trialLesson.goalLearnRequest);
            await set('state')('RespondGoalAndSendData');
        }
        else ctx.reply(script.errorException.textGettingError.defaultException);
    })

    onTextMessage('RespondGoalAndSendData', async(ctx, user, set, data) => {
        if (CheckException.BackRoot(data)){
            ctx.reply(script.trialLesson.levelLanguageRequest);
            await set('state')('LevelRespondAndRequestQuestions');
        }
        else if (CheckException.TextException(data)){
            SendNotification(notifbot, script.trialLesson.report(user['name'], user['username'], user['phone_number'], user['graphic'], user['languagelevel'], data.text, DateRecord()))
            const userObject = await dbProcess.ShowOneUser(ctx?.chat?.id ?? -1);

            ctx.reply(script.trialLesson.thanksPartTwo(user['graphic']), {
                reply_markup: {
                one_time_keyboard: true,
                keyboard: keyboards.mainMenu(ctx?.chat?.id ?? -1, userObject!.role)
                }
            })

            await set('state')('FunctionRoot');
        }
        else ctx.reply(script.errorException.textGettingError.defaultException);
    })
}