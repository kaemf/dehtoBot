import { CheckException } from "../../base/handlers/check";
import { Message } from "../../base/main/types";
import script from "../general/script";
import keyboards from "../keyboard/keyboards";

export default async function Web(onTextMessage: Message, dbProcess: any, db: any) {
    onTextMessage('WebPChangePassword', async(ctx, user, set, data) => {
        if (CheckException.BackRoot(data)) {
            const userI = await dbProcess.ShowOneUser(ctx?.chat?.id ?? -1);

            ctx.reply(script.entire.chooseFunction, {
                reply_markup: {
                    one_time_keyboard: true,
                    keyboard: keyboards.mainMenu(ctx?.chat?.id ?? -1, userI!.role)
                }
            })

            await set('state')('FunctionRoot');
        }
        else if (data.text === 'Змінити пароль') {
            ctx.reply('Чудно, яким він буде на цей раз?');
            await set('state')('WebChangedPassword');
        }
        else ctx.reply(script.errorException.chooseButtonError, {
            reply_markup: {
                one_time_keyboard: true,
                keyboard: [[{text: 'Змінити пароль'}]]
            }
        })
    })

    onTextMessage('WebChangedPassword', async(ctx, user, set, data) => {
        if (CheckException.BackRoot(data)) {
            ctx.reply(`Ваш id для входу: <b>${ctx?.chat?.id ?? -1}</b>\n\nЯкщо ви забули пароль, ви можете його змінити нажавши на кнопку "Змінити пароль"`, {
                reply_markup: {
                    one_time_keyboard: true,
                    keyboard: [[{ text: "Змінити пароль" }]]
                }
            });

            await set('state')('WebPChangePassword');
        }
        else if (CheckException.TextException(data)) {
            const userI = await dbProcess.ShowOneUser(ctx?.chat?.id ?? -1);

            await dbProcess.SetNewPasswordWeb(userI!._id, data.text);

            ctx.reply('Чудово, записали!', {
                reply_markup: {
                    one_time_keyboard: true,
                    keyboard: keyboards.toMenu()
                }
            });
            await set('state')('EndRootManager');
        }
        else ctx.reply(script.errorException.textGettingError.defaultException)
    })
}