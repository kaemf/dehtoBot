import { CheckException } from "../../../../base/handlers/check";
import { Message } from "../../../../base/main/types";
import script from "../../../general/script";
import keyboards from "../../../keyboard/keyboards";
import { ConvertToPrice } from "../../../process/convertPaymentPerLesson";

export default async function ChangeCountClubLessons(onTextMessage: Message, dbProcess: any, db: any) {
    onTextMessage('CheckAvaibleActivePacketAndChangeCountLesson', async(ctx, user, set, data) => {
        if (CheckException.BackRoot(data)){
            ctx.reply('введіть його ID / повне ім’я / номер телефону / нік в телеграмі');
            await set('state')('StudentFindHandler');
        }
        else if (CheckException.TextException(data) && !isNaN(parseInt(data.text)) && parseInt(data.text) >= 0){
            await set('AP_UserChangeCountLesson_New')(data.text);

            await ctx.reply('✅ число занять змінено!');
            await ctx.reply('оберіть, за яким пакетом будуть додані заняття:', {
                reply_markup: {
                one_time_keyboard: true,
                keyboard: keyboards.payPacketLessonsClub()
                }
            });
            
            await set('state')('ChangeCountUserLessonsAndPacket');
        }
        else ctx.reply('вам потрібно ввести число більше або рівне одиниці.');
    })

    onTextMessage('ChangeCountUserLessonsAndPacket', async(ctx, user, set, data) => {
        const User = await dbProcess.ShowOneUser(parseInt(user['admin_speakingclub_personal_find_user'])),
            teacher = await dbProcess.ShowOneUser(User!.teacher);

        if (CheckException.BackRoot(data)){
            await ctx.reply(`введіть число занять, яке має бути у користувача  (наразі є: ${User!.count} занять по ${ConvertToPrice(await db.get(User!.id)('club-typeclub') ?? '0')}uah)`);
            await set('state')('CheckAvaibleActivePacketAndChangeCountLesson');
        }
        else if (CheckException.RegularButtons(keyboards.payPacketLessonsClub(), data.text)){
            const toWrite = parseInt(user['AP_UserChangeCountLesson_New']);
            await dbProcess.ChangeCountUser(User!._id, toWrite);
            await db.set(User!.id)('club-typeclub')(data.text);

            await ctx.reply(`✅ успішно виконана операція!`);
            await ctx.reply(script.studentFind.diffUserFind(
                User!.role,
                User!.id,
                User!.name,
                User!.username,
                User!.number,
                teacher? teacher.name: "відсутній",
                User!.individual_count ?? 0,
                toWrite ?? 0,
                User!.miro_link ?? "відсутнє",
                data.text
            ), {
                reply_markup: {
                    one_time_keyboard: true,
                    keyboard: keyboards.usersOperationInTheClub()
                },
            })

            ctx.telegram.sendMessage(User!.id, script.notification.forStudent.changeCountLessonsOnClub(toWrite ?? 0));

            await set('state')('AdminSpeakingClubPersonalUserOperationHandler');
        }
        else ctx.reply(script.errorException.chooseButtonError, {
            reply_markup: {
                one_time_keyboard: true,
                keyboard: keyboards.payPacketLessons()
            }
        })
    })
}