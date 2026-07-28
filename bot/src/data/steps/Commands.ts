import { Context, Telegraf } from "telegraf";
import { Update } from "telegraf/typings/core/types/typegram";
import keyboards, { CheckDeveloper } from "../keyboard/keyboards";
import script from "../general/script";
import { versionBot } from "../general/chats";

export default async function BotCommands(bot: Telegraf<Context<Update>>, notifbot: Telegraf<Context<Update>>, db: any, dbProcess: any) {
    bot.command('menu', async (ctx) => {
        const userRegularInformation = db.get(ctx?.chat?.id ?? -1);
    
        console.log('MENU PRESSED');
    
        if (!(await userRegularInformation('name'))) {
          ctx.reply('для початку Вам потрібно ввести своє ім`я, щоб ми знали як до вас звертатись');
          await db.set(ctx.chat.id)('state')('WaitingForName');
        }
        else if (!(await userRegularInformation('username'))) {
          const username = ctx.chat.type === "private" ? ctx.chat.username ?? null : null;
          db.set(ctx.chat.id)('username')(username ?? 'unknown')
        }
        else if (!(await userRegularInformation('phone_number'))) {
          ctx.reply(`${(await userRegularInformation('name')) ?? "користувач"}, Вам потрібно натиснути на кнопку "Поділитись своїм номером телефону"`), {
            reply_markup: {
              one_time_keyboard: true,
              keyboard: keyboards.sharePhoneKeyboard()
            }
          };
          await db.set(ctx.chat.id)('state')('AskingForPhoneNumber');
        }
        else{
          const set = db.set(ctx?.chat?.id ?? -1),
            userI = await dbProcess.ShowOneUser(ctx?.chat?.id ?? -1);
      
          // if (CheckDeveloper(ctx?.chat?.id ?? -1)) {
          //   await dbProcess.ChangeKeyData(userI!, 'role', 'developer', false);
          // }
      
          await set('teacher_content_detask')('');
          await set('teacher_filecontent_detask')('');
          await set('teacher_typeofcontent_detask')('');
          await set('tmp_userid_detask')('');
          await set('detask_teacher_temp_message_continue')('');
          await set('student_content_detask')('');
          await set('student_filecontent_detask')('');
          await set('student_typeofcontent_detask')('');
      
          ctx.reply(script.entire.chooseFunction, {
            reply_markup: {
              one_time_keyboard: true,
              keyboard: keyboards.mainMenu(ctx?.chat?.id ?? -1, userI!.role ?? 'guest')
            }
          })
      
          await set('state')('FunctionRoot');
        }
      });
    
      bot.command('sysinfo', async (ctx) => {
        console.log('DEV CHECK SYSTEM INFO');
    
        const set = db.set(ctx?.chat?.id ?? -1),
          userI = await dbProcess.ShowOneUser(ctx?.chat?.id ?? -1);
    
        ctx.reply(script.about(versionBot), {
          reply_markup: {
            one_time_keyboard: true,
            keyboard: keyboards.mainMenu(ctx?.chat?.id ?? -1, userI!.role ?? 'guest')
          }
        })
    
        await set('state')('FunctionRoot');
      })
}
