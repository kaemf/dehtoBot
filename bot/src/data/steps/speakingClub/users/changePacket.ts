import { CheckException } from "../../../../base/handlers/check";
import { Message } from "../../../../base/main/types";
import script from "../../../general/script";
import keyboards from "../../../keyboard/keyboards";

export default async function ChangePacket(onTextMessage: Message, dbProcess: any, db: any) {
    onTextMessage('AdminChangeUserActivePacketHandler', async(ctx, user, set, data) => {
        if (CheckException.BackRoot(data)){
            const User = await dbProcess.FindUser(user['admin_speakingclub_personal_find_user']);

            if (User){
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
        else if (CheckException.RegularButtons(keyboards.payPacketLessonsClub(), data.text)){
            const User = await dbProcess.ShowOneUser(parseInt(user['admin_speakingclub_personal_find_user'])),
                teacher = await dbProcess.ShowOneUser(User!.teacher);

            await db.set(User!.id)('club-typeclub')(data.text);

            await ctx.reply('✅ успішно виконана операція!');

            await ctx.reply(script.studentFind.diffUserFind(
                User!.role,
                User!.id,
                User!.name,
                User!.username,
                User!.number,
                teacher? teacher.name: "відсутній",
                User!.individual_count ?? 0,
                User!.count ?? 0,
                User!.miro_link ?? "відсутнє",
                data.text
            ), {
                reply_markup: {
                    one_time_keyboard: true,
                    keyboard: keyboards.usersOperationInTheClub()
                }
            });

            await set('state')('AdminSpeakingClubPersonalUserOperationHandler');
        }
        else ctx.reply(script.errorException.chooseButtonError);
    })
}