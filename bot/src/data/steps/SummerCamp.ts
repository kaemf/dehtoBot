import { Context, Telegraf } from "telegraf";
import { Message } from "../../base/main/types";
import { Update } from "telegraf/typings/core/types/typegram";
import { CheckException } from "../../base/handlers/check";
import DateRecord from "../../base/handlers/getTime";
import script from "../general/script";
import keyboards from "../keyboard/keyboards";
import { SendNotification } from "../notifications/notificationProcess";

export default async function SummerCamp(onTextMessage: Message, dbProcess: any, notifbot: Telegraf<Context<Update>>) {
    onTextMessage('SummerCampEntire', async(ctx, user, set, data) => {
        const userObject = await dbProcess.ShowOneUser(ctx?.chat?.id ?? -1);

        if (CheckException.BackRoot(data)){
            ctx.reply(script.entire.chooseFunction, {
                parse_mode: "Markdown",
                reply_markup: {
                one_time_keyboard: true,
                keyboard: keyboards.mainMenu(ctx?.chat?.id ?? -1, userObject && userObject!.role !== undefined && userObject!.role !== null ? userObject!.role : 'guest')
                }
            })

            await set('state')('FunctionRoot');
        }
        else if (CheckException.TextException(data)){
            switch(data.text){
                case "Так":
                    ctx.reply(script.summerCamp.chooseLevel, {
                        reply_markup: {
                            one_time_keyboard: true,
                            keyboard: keyboards.campLevelChoose()
                        }
                    })
                    await set('state')("SummerCampHandler");
                    break;

                case "Ні":
                    ctx.reply(script.speakingClub.trialLesson.ifNo, {
                        reply_markup: {
                            one_time_keyboard: true,
                            keyboard: keyboards.toMenu()
                        }
                    })
                    await set('state')('EndRootManager');
                    break;

                default:
                    ctx.reply(script.errorException.chooseButtonError, {
                        reply_markup: {
                            one_time_keyboard: true, 
                            keyboard: keyboards.yesNo(true)
                        }
                    })
                    break;
            }
        }
        else ctx.reply(script.errorException.chooseButtonError, {
            reply_markup: {
                one_time_keyboard: true, 
                keyboard: keyboards.yesNo(true)
            }
        })
    })

    onTextMessage('SummerCampHandler', async(ctx, user, set, data) => {
        if (CheckException.BackRoot(data)){
            ctx.reply(script.summerCamp.entire, {
                reply_markup: {
                    one_time_keyboard: true,
                    keyboard: keyboards.yesNo(true)
                }
            })

            await set('state')('SummerCampEntire');
        }
        else if (keyboards.campLevelChoose().map((object: any) => {return object[0].text}).includes(data.text)){
            const userObject = await dbProcess.ShowOneUser(ctx?.chat?.id ?? -1);

            ctx.reply(script.summerCamp.registerationComplet(user['name']), {
                reply_markup: {
                    one_time_keyboard: true,
                    keyboard: keyboards.toMenu()
                }
            })

            SendNotification(
                notifbot,
                script.summerCamp.notification(
                    userObject?.name ?? "‼️ імʼя студента не знайдено в базі даних ‼️",
                    userObject?.username ?? "‼️ телеграм користувача не знайдено в базі даних ‼️",
                    userObject?.number ?? "‼️ номер користувача не знайдено в базі даних ‼️",
                    data.text,
                    DateRecord()
                )
            );
            await set('state')('EndRootManager');
        }
        else ctx.reply(script.errorException.chooseButtonError, {
            reply_markup: {
                one_time_keyboard: true,
                keyboard: keyboards.campLevelChoose()
            }
        })
    })
}