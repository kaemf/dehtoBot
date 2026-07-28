import { CheckException } from "../../../base/handlers/check";
import { Message } from "../../../base/main/types";
import script from "../../general/script";
import keyboards from "../../keyboard/keyboards";

export default async function AddUserToTeacher(onTextMessage: Message, dbProcess: any, db: any) {
    onTextMessage('AdminAddUserToTeacher_RespondTeacher', async(ctx, user, set, data) => {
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

                await set('state')('AdminAddUserToTeacher_RespondMiro');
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

    onTextMessage('AdminAddUserToTeacher_RespondMiro', async(ctx, user, set, data) => {
        if (CheckException.BackRoot(data)){
            const _users = await dbProcess.ShowAllUsers(),
                _actualStudent = await dbProcess.ShowOneUser(parseInt(user['admin_tmp_usersoperation_user_id']))
            const _teachersKeyboard = []

            for (let i = 0; i < _users.length; i++){
                if (_users[i].role === 'teacher' && !_users[i].registered_students?.includes(_actualStudent)){
                    _teachersKeyboard.push([{ text: _users[i].name }])
                }
            }

            ctx.reply('оберіть викладача, до якого ви хочете додати студента:', {
                reply_markup: {
                    one_time_keyboard: true,
                    keyboard: _teachersKeyboard
                }
            })

            await set('state')('AdminAddUserToTeacher_RespondTeacher');
        }
        else if (data.text.startsWith("https://miro")){
            await set('admin_tmp_usersoperation_miro_link')(data.text);

            ctx.reply('впишіть кількість хвилин на балансі студента');

            await set('state')('AdminAddUserToTeacher_RespondCount');
        }
        else ctx.reply('це не схоже на лінк для міро...');
    })

    onTextMessage('AdminAddUserToTeacher_RespondCount', async(ctx, user, set, data) => {
        if (CheckException.BackRoot(data)){
            ctx.reply('додайте лінк на дошку студента');
            await set('state')('AdminAddUserToTeacher_RespondMiro');
        }
        else if (!isNaN(parseInt(data.text)) && parseInt(data.text) >= 0){
            const student = await dbProcess.ShowOneUser(parseInt(user['admin_tmp_usersoperation_user_id'])),
                teacher = await dbProcess.ShowOneUser(parseInt(user['admin_tmp_usersoperation_teacher_id']));

            ctx.telegram.sendMessage(teacher!.id, script.notification.forTeachers.addStudentForTeacher(
                student!.name,
                student!.username,
                student!.number,
                user['admin_tmp_usersoperation_miro_link'],
                parseInt(data.text)
            ))

            ctx.telegram.sendMessage(student!.id, script.notification.forStudent.addStudentForTeacher(
                student!.name,
                teacher!.name,
                teacher!.username,
                teacher!.number,
                user['admin_tmp_usersoperation_miro_link'],
                parseInt(data.text)
            ))
            
            await dbProcess.UsersOperationWithGuest(student!.id, teacher!.id, user['admin_tmp_usersoperation_miro_link'], parseInt(data.text), 'just_teacher');

            ctx.reply(script.operationWithGuest(student!.name, teacher!.name, user['admin_tmp_usersoperation_miro_link'], parseInt(data.text)), {
                reply_markup: {
                    one_time_keyboard: true,
                    keyboard: keyboards.toMenu()
                }
            });
            await set('state')('EndRootManager');
        }
        else ctx.reply('значення не може бути менше 0-ля');
    })
}