import { CheckException } from "../../base/handlers/check";
import { Message } from "../../base/main/types";
import script from "../general/script";
import keyboards from "../keyboard/keyboards";
import AddUserToTeacher from "./userHandler/addUserToTeacher";
import AddUserToTeacherForTrial from "./userHandler/addUserToTeacherForTrial";
import ChangeName from "./userHandler/changeName";
import ChangeRole from "./userHandler/changeRole";

export default async function UserHandler(onTextMessage: Message, dbProcess: any, db: any) {
    onTextMessage('AdminUsersOperationHandler', async(ctx, user, set, data) => {
        if (CheckException.BackRoot(data)){
            const userObject = await dbProcess.ShowOneUser(ctx?.chat?.id ?? -1);

            ctx.reply(script.entire.chooseFunction, {
                reply_markup: {
                    one_time_keyboard: true,
                    keyboard: keyboards.mainMenu(ctx?.chat?.id ?? -1, userObject && userObject!.role !== undefined && userObject!.role !== null ? userObject!.role : 'guest')
                }
            })

            await set('state')('FunctionRoot');
        }
        else{
            switch(data.text){
                case "Знайти користувача за даними":
                    ctx.reply('введіть його ID / повне ім’я / номер телефону / нік в телеграмі');
                    await set('state')('FindUserAndGoToOperationWithHim');

                    break;

                case "Показати усіх користувачів":
                    const users = await dbProcess.ShowAllUsers();
                    let userNumber = 1;

                    for (let i = 0; i < users.length; i++){
                        if (users[i].individual_count > 0 || users[i].count > 0){
                            if (i % 10 === 0){
                                const messageDelay = await ctx.reply('зачекайте, підгружаємо ще студентів...');
                                new Promise((resolve: any) => setTimeout(() => resolve(), 2000));
                                ctx.telegram.deleteMessage(ctx?.chat?.id ?? -1, messageDelay.message_id);
                            }

                            const teacher = await dbProcess.ShowOneUser(users[i].teacher) ? await dbProcess.ShowOneUser(users[i].teacher) : false;

                            await ctx.reply(script.studentFind.userFind(
                                userNumber,
                                users[i].id,
                                users[i].name,
                                users[i].username,
                                users[i].number,
                                users[i].role,
                                teacher? teacher.name: "відсутній",
                                users[i].individual_count ?? 0,
                                users[i].count ?? 0,
                                users[i].miro_link,
                                await db.get(users[i].id)('club-typeclub') ?? false
                            ), {
                                reply_markup: {
                                    one_time_keyboard: true,
                                    keyboard: keyboards.usersMenu()
                                }
                            })

                            userNumber++;
                        }
                    }

                    break;

                default:
                    ctx.reply(script.errorException.chooseButtonError, {
                        reply_markup: {
                        one_time_keyboard: true,
                        keyboard: keyboards.usersMenu()
                        }
                    })

                    break;
            }
        }
    })

    onTextMessage('FindUserAndGoToOperationWithHim', async(ctx, user, set, data) => {
        if (CheckException.BackRoot(data)){
            ctx.reply('оберіть одну із кнопок нижче:', {
                reply_markup: {
                one_time_keyboard: true,
                keyboard: keyboards.usersMenu()
                }
            })

            await set('state')('AdminUsersOperationHandler');
        }
        else if (CheckException.TextException(data)){
            const User = await dbProcess.FindUser(data.text);

            if (User){
                const teacher = await dbProcess.ShowOneUser(User.teacher);

                await set('admin_tmp_usersoperation_user_role')(User.role);
                await set('admin_tmp_usersoperation_user_id')(User.id);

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
        else ctx.reply("Помилка. Вам потрібно ввести ID / повне ім’я / номер телефону / нік в телеграмі");
    })

    onTextMessage('OperationWithUserHandler', async(ctx, user, set, data) => {
        if (CheckException.BackRoot(data)){
            ctx.reply('оберіть одну із кнопок нижче:', {
                reply_markup: {
                    one_time_keyboard: true,
                    keyboard: keyboards.usersMenu()
                }
            })

            await set('state')('AdminUsersOperationHandler');
        }
        else{
            switch(data.text){
                case "Змінити роль користувачу":
                    ctx.reply('оберіть нову роль користувача:', {
                        reply_markup: {
                        one_time_keyboard: true,
                        keyboard: keyboards.roleChange()
                        }
                    })

                    await set('state')('AdminChangeRoleForUserHadnler');
                    
                    break;

                case "Змінити ім’я користувачу":
                    ctx.reply('введіть нове ім’я');
                    await set('state')('AdminChangeNameForUserHadnler');

                    break;

                case "Додати на пробне":
                    const users = await dbProcess.ShowAllUsers(),
                        actualStudent = await dbProcess.ShowOneUser(parseInt(user['admin_tmp_usersoperation_user_id']))
                    const teachersKeyboard = []

                    for (let i = 0; i < users.length; i++){
                        if (users[i].role === 'teacher' && !users[i].registered_students?.includes(actualStudent) && !users[i].trial_students?.includes(actualStudent)){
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

                    break;

                case "Додати викладачеві":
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

                    break;

                default:
                    ctx.reply(script.errorException.chooseButtonError, {
                        reply_markup: {
                            one_time_keyboard: true,
                            keyboard: keyboards.usersOperations(user['admin_tmp_usersoperation_user_role'])
                        }
                    })

                    break;
            }
        }
    })

    await ChangeRole(onTextMessage, dbProcess, db);
    await ChangeName(onTextMessage, dbProcess, db);
    await AddUserToTeacher(onTextMessage, dbProcess, db);
    await AddUserToTeacherForTrial(onTextMessage, dbProcess, db);
}