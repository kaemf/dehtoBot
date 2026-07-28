import { Context, Telegraf } from "telegraf";
import { Update } from "telegraf/typings/core/types/typegram";
import script from "../general/script";
import { CheckException } from "../../base/handlers/check";
import formattedName from "../process/nameFormatt";
import keyboards from "../keyboard/keyboards";
import { Message } from "../../base/main/types";

export default async function Start(onTextMessage: Message, onContactMessage: Message, bot: Telegraf<Context<Update>>, notifbot: Telegraf<Context<Update>>, db: any, dbProcess: any) {
    bot.start( (ctx) => {
        console.log('MAIN BOT STARTED');
    
        ctx.reply(script.entire.greeting).then().catch((err) => console.log(err));
    
        const username = ctx.chat.type === "private" ? ctx.chat.username ?? null : null;
        db.set(ctx.chat.id)('username')(username ?? 'unknown');
        db.set(ctx.chat.id)('state')('WaitingForName');
    });
    
    notifbot.start( (ctx) => {
        console.log('NOTIFICATION BOT STARTED');
    
        ctx.reply('Вітаю, я бот сповіщень, відтепер ви маєте змогу отримувати сповіщення від dehto, як адмін');
    });

    //Get real user name and root to get phone number with this.function
    onTextMessage('WaitingForName', async (ctx, user, set, data) => {
    if (CheckException.TextException(data)){
        const name = formattedName(data.text);
        
        console.log(`Name: ${name}`)
    
        await set('name')(name);
    
        ctx.reply(script.entire.niceNameAndGetPhone(name), {
            reply_markup: {
                one_time_keyboard: true,
                keyboard: keyboards.sharePhoneKeyboard()
            }
        });
        await set('state')('AskingForPhoneNumber')
    }
    else ctx.reply(script.errorException.nameGettingError);
    })

    //Get user phone number with using funciion of getting
    onContactMessage('AskingForPhoneNumber', async (ctx, user, set, data) => {
    if (CheckException.BackRoot(data)){
        ctx.reply(script.entire.greeting, {reply_markup: { remove_keyboard: true }});
        await set('state')('WaitingForName');
    }
    else if (!CheckException.PhoneException(data)){
        ctx.reply(script.errorException.phoneGettingError.defaultException, {
            reply_markup: {
                one_time_keyboard: true,
                keyboard: keyboards.sharePhoneKeyboard()
            }
        });
    }
    else{
        set('phone_number')(data.phone_number[0]);

        const userObject = await dbProcess.ShowOneUser(ctx?.chat?.id ?? -1);

        if (userObject){
            await dbProcess.UpdateUserData(userObject._id, data.phone_number[0], user['username']);
        }
        else dbProcess.AddUser({ id: ctx?.chat?.id ?? -1, name: user['name'], number: data.phone_number[0], username: user['username'], role: 'guest', count: 0 });

        ctx.reply(script.entire.chooseFunction, {
            reply_markup: {
                one_time_keyboard: true,
                keyboard: keyboards.mainMenu(ctx?.chat?.id ?? -1, userObject && userObject!.role !== undefined && userObject!.role !== null ? userObject!.role : 'guest')
            }
        })

        await set('state')('FunctionRoot');
    }
    });
}