import { Markup } from "telegraf";
import { CheckException } from "../../../base/handlers/check";
import { Message } from "../../../base/main/types";
import script from "../../general/script";
import keyboards from "../../keyboard/keyboards";
import { inlineScheduleTrialLessonTeacher } from "../../keyboard/paymentButtons";

export default async function AddUserToTeacherForTrial(onTextMessage: Message, dbProcess: any, db: any) {
    onTextMessage('AdminAddUserToTeacherAndTrial_RespondTeacher', async(ctx, user, set, data) => {
        const users = await dbProcess.ShowAllUsers(),
            actualStudent = await dbProcess.ShowOneUser(parseInt(user['admin_tmp_usersoperation_user_id']))
        const teachersReg = [], teachersKeyboard = [];

        for (let i = 0; i < users.length; i++){
            if (users[i].role === 'teacher' && !users[i].registered_students?.includes(actualStudent)){
                teachersKeyboard.push([{ text: users[i].name}]);
            }
        }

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

                await set('state')('OperationWithUserHandler')
            }
            else ctx.reply('такого користувача в базі даних немає, або ви неправильно ввели дані, спробуйте ще раз');
        }
        else if (CheckException.TextException(data)){
            for (let i = 0; i < users.length; i++){
                if (users[i].role === 'teacher' && !users[i].registered_students?.includes(actualStudent)){
                    teachersReg.push(users[i].name);
                }
            }

            if (teachersReg.includes(data.text)){
                await set('admin_tmp_usersoperation_teacher_id')(await dbProcess.GetUserIDByName(data.text));

                ctx.reply('додайте лінк на дошку студента');

                await set('state')('AdminAddUserToTeacherAndTrial_RespondMiro');
            }
            else ctx.reply(script.errorException.chooseButtonError, {
                reply_markup: {
                    one_time_keyboard: true,
                    keyboard: teachersKeyboard
                }
            })
        }
        else ctx.reply(script.errorException.chooseButtonError, {
            reply_markup: {
                one_time_keyboard: true,
                keyboard: teachersKeyboard
            }
        })
    })

    onTextMessage('AdminAddUserToTeacherAndTrial_RespondMiro', async(ctx, user, set, data) => {
        if (CheckException.BackRoot(data)){
            const users = await dbProcess.ShowAllUsers(),
                actualStudent = await dbProcess.ShowOneUser(parseInt(user['admin_tmp_usersoperation_user_id']))
            const teachersKeyboard = []

            for (let i = 0; i < users.length; i++){
                if (users[i].role === 'teacher' && !users[i].registered_students?.includes(actualStudent)){
                    teachersKeyboard.push([{ text: users[i].name }])
                }
            }

            ctx.reply('оберіть викладача, до якого ви хочете додати студента:', {
                reply_markup: {
                    one_time_keyboard: true,
                    keyboard: teachersKeyboard
                }
            })

            await set('state')('AdminAddUserToTeacherAndTrial_RespondTeacher');
        }
        else if (data.text.startsWith("https://miro")){
            const student = await dbProcess.ShowOneUser(parseInt(user['admin_tmp_usersoperation_user_id'])),
                teacher = await dbProcess.ShowOneUser(parseInt(user['admin_tmp_usersoperation_teacher_id'])),
                inline = inlineScheduleTrialLessonTeacher(teacher!.id, student!.id);

            ctx.telegram.sendMessage(teacher!.id, script.notification.forTeachers.addStudentForTeacherForTrialLesson(
                student!.name,
                student!.username,
                student!.number,
                data.text
            ), { ...Markup.inlineKeyboard(inline)});

            await dbProcess.UsersOperationWithGuest(student!.id, teacher!.id, data.text, 0, 'trial_teacher');

            ctx.reply(script.operationWithGuest(student!.name, teacher!.name, data.text, 0, true), {
                reply_markup: {
                    one_time_keyboard: true,
                    keyboard: keyboards.toMenu()
                }
            });

            await set('state')('EndRootManager');
        }
        else ctx.reply('це не схоже на лінк для міро...');
    })
}