import { CheckException } from "../../../../base/handlers/check";
import { Message } from "../../../../base/main/types";
import script from "../../../general/script";
import keyboards from "../../../keyboard/keyboards";
import { ConvertToPrice } from "../../../process/convertPaymentPerLesson";
import ChangePacket from "./changePacket";

export default async function SpeakingClubPersonalUser(onTextMessage: Message, dbProcess: any, db: any) {
    onTextMessage('AdminSpeakingClubPersonalFindUser', async(ctx, user, set, data) => {
        if (CheckException.BackRoot(data)){
            ctx.reply('прекрасно, над ким сьогодні будемо знущатись?)', {
                reply_markup: {
                    one_time_keyboard: true,
                    keyboard: keyboards.personalStudentAdminPanel()
                }
            })

            await set('state')('PeronalStudentHandler');
        }
        else if (CheckException.TextException(data)){
            const User = await dbProcess.FindUser(data.text);

            if (User){
                await set('admin_speakingclub_personal_find_user')(User.id);

                const teacher = await dbProcess.ShowOneUser(User.teacher);

                ctx.reply(script.studentFind.diffUserFind(
                    User.role,
                    User.id,
                    User.name,
                    User.username,
                    User.number,
                    teacher? teacher.name : "відсутній",
                    User.individual_count ?? 0,
                    User.count ?? 0,
                    User.miro_link ?? "відсутнє",
                    await db.get(User.id)('club-typeclub') ?? false
                ), {
                    reply_markup: {
                        one_time_keyboard: true,
                        keyboard: keyboards.usersOperationInTheClub()
                    }
                })

                await set('state')('AdminSpeakingClubPersonalUserOperationHandler')
            }
            else ctx.reply('такого користувача в базі даних немає або ви неправильно ввели дані, спробуйте ще раз');
        }
        else ctx.reply(script.errorException.textGettingError.defaultException);
    })

    onTextMessage('AdminSpeakingClubPersonalUserOperationHandler', async(ctx, user, set, data) => {
        if (CheckException.BackRoot(data)){
            ctx.reply('введіть його ID / повне ім’я / номер телефону / нік в телеграмі');
            await set('state')('AdminSpeakingClubPersonalFindUser');
        }
        else{
            switch(data.text){
                case "Редагувати заняття":
                    const userOperation = await dbProcess.ShowOneUser(parseInt(user['admin_speakingclub_personal_find_user']));

                    await ctx.reply(`введіть число занять, яке має бути у користувача (наразі є: ${userOperation!.count} занять по ${ConvertToPrice(await db.get(userOperation!.id)('club-typeclub') ?? '') ?? 0}uah)`);

                    await set('state')('CheckAvaibleActivePacketAndChangeCountLesson');

                    break;

                case "Змінити активний пакет":
                    ctx.reply('оберіть пакет, на який ви хочете змінити актуальний:', {
                        reply_markup: {
                            one_time_keyboard: true,
                            keyboard: keyboards.payPacketLessonsClub()
                        }
                    })

                    await set('state')('AdminChangeUserActivePacketHandler');

                    break;

                default:
                    ctx.reply(script.errorException.chooseButtonError, {
                        reply_markup: {
                        one_time_keyboard: true,
                        keyboard: keyboards.usersOperationInTheClub()
                        }
                    })

                    break;
            }
        }
    })

    await ChangePacket(onTextMessage, dbProcess, db);
}