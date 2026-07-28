import { CheckException } from "../../../base/handlers/check";
import Role from "../../../base/values/changeRoleValue";
import { Message } from "../../../base/main/types";
import script from "../../general/script";
import keyboards from "../../keyboard/keyboards";

export default async function ChangeRole(onTextMessage: Message, dbProcess: any, db: any) {
    onTextMessage('AdminChangeRoleForUserHadnler', async(ctx, user, set, data) => {
        if (CheckException.BackRoot(data)){
            const User = await dbProcess.FindUser(user['admin_tmp_usersoperation_user_id']);

            if (User){
                const teacher = await dbProcess.ShowOneUser(User.teacher);

                ctx.reply(script.studentFind.diffUserFind(
                    User.role,
                    User.id,
                    User.name,
                    User.username,
                    User.number,
                    teacher? teacher.name: "відсутній",
                    User.individual_count ?? 0,
                    User.count ?? 0,
                    User.miro_link ?? "відсутнє",
                    await db.get(User.id)('club-typeclub') ?? false,
                    User.registered_students?.length ?? 0
                ), {
                    reply_markup: {
                        one_time_keyboard: true,
                        keyboard: keyboards.usersOperations(User.role)
                    }
                })

                await set('state')('OperationWithUserHandler');
            }
            else ctx.reply('такого користувача в базі даних немає, або ви неправильно ввели дані, спробуйте ще раз');
        }
        else if (CheckException.TextException(data)){
            const User = await dbProcess.ShowOneUser(parseInt(user['admin_tmp_usersoperation_user_id']))

            if (User){
                await dbProcess.ChangeKeyData(User, 'role', Role(data.text), false);

                const updatedUser = await dbProcess.ShowOneUser(User.id);

                await ctx.reply('роль користувача успішно змінена!');

                if (updatedUser){
                    const teacher = await dbProcess.ShowOneUser(User.teacher);

                    ctx.reply(script.studentFind.diffUserFind(
                        updatedUser.role,
                        updatedUser.id,
                        updatedUser.name,
                        updatedUser.username,
                        updatedUser.number,
                        teacher? teacher.name: "відсутній",
                        updatedUser.individual_count ?? 0,
                        updatedUser.count ?? 0,
                        updatedUser.miro_link ?? "відсутнє",
                        await db.get(User.id)('club-typeclub') ?? false
                    ), {
                        reply_markup: {
                            one_time_keyboard: true,
                            keyboard: keyboards.toMenu()
                        }
                    })
                    
                    await set('state')('EndRootManager');
                }
                else ctx.reply('виникла помилка :( (помилка: не знайдено оновлений образ користувача)');
            }
            else ctx.reply('виникла помилка :( (помилка: не знайдено потрібного користувача)');
        }
    })
}