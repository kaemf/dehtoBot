import { CheckException } from "../../base/handlers/check";
import { Message } from "../../base/main/types";
import script from "../general/script";
import keyboards from "../keyboard/keyboards";

export default async function StudentHandler(onTextMessage: Message, dbProcess: any) {
    onTextMessage('StudentFindHandler', async(ctx, user, set, data) => {
        if (CheckException.BackRoot(data)){
            const userI = await dbProcess.ShowOneUser(ctx?.chat?.id ?? -1);

            ctx.reply(script.indivdual.entire(userI!.role), {
                reply_markup: {
                    one_time_keyboard: true,
                    keyboard: keyboards.indiviualMenu(userI!.role)
                }
            })

            await set('state')('IndividualHandler');
        }
        else if (CheckException.TextException(data)){
            const User = await dbProcess.FindUser(data.text);

            if (User){
                if (User.role !== 'student') ctx.reply('<b>УВАГА!</b> ЦЕЙ КОРИСТУВАЧ <b>НЕ</b> Є <b>СТУДЕНТОМ</b>')

                const teacher = await dbProcess.ShowOneUser(User.teacher);

                await set('user_to_change_individual_id')(User.id);

                ctx.reply(script.studentFind.generalFind(
                    User.name,
                    User.id,
                    User.role,
                    User.username,
                    User.number,
                    User.typeOfLessons ?? "Індивідуальні",
                    teacher?.name ?? "Відсутній",
                    User.individual_count ?? 0,
                    User.miro_link ?? "Відсутня"
                ), {
                    reply_markup: {
                        one_time_keyboard: true,
                        keyboard: keyboards.individualFindUser()
                    }
                })

                await set('state')('IndividualUserChangehandler');
            }
            else ctx.reply('такого студента в базі даних немає, спробуйте ще раз');
        }
        else ctx.reply(script.errorException.textGettingError.defaultException);
    })

    onTextMessage('IndividualUserChangehandler', async(ctx, user, set, data) => {
        if (CheckException.BackRoot(data)){
            ctx.reply('введіть його ID / повне ім’я / номер телефону / нік в телеграмі');
            await set('state')('StudentFindHandler');
        }
        else{
            const User = await dbProcess.ShowOneUser(parseInt(user['user_to_change_individual_id']));

            switch(data.text){
                case "Редагувати кількість занять":
                    ctx.reply(`введіть кількість хвилин, яка має бути у студента (наразі є: ${User?.individual_count ? User.individual_count / 60 : 0} занять (${User!.individual_count ?? 0} хв))`);

                    await set('admin_parametr_to_change_individual')('individual_count');
                    await set('state')('IndividualChangeUserDataHandler');

                    break;

                case "Редагувати лінк":
                    ctx.reply('вкажіть новий лінк на дошку студента');

                    await set('admin_parametr_to_change_individual')('miro_link');
                    await set('state')('IndividualChangeUserDataHandler');

                    break;
                
                case "Перевести до іншого викладача":
                    const AllUsers = await dbProcess.ShowAllUsers();
                    const keyboardTeacher = []

                    for (let i = 0; i < AllUsers.length; i++){
                        if (AllUsers[i].role === 'teacher' && AllUsers[i].id !== User?.teacher){
                            keyboardTeacher.push([{ text: AllUsers[i].name }]);
                        }
                    }

                    ctx.reply('оберіть викладача, до якого ви хочете перевести студента:', {
                        reply_markup: {
                            one_time_keyboard: true,
                            keyboard: keyboardTeacher
                        }
                    })

                    await set('admin_parametr_to_change_individual')('translate_to_another_teacher');
                    await set('state')('IndividualChangeUserDataHandler');

                    break;

                case "Видалити студента":
                    await set('admin_parametr_to_change_individual')('delete_student');

                    ctx.reply('ви впевнені, що хочете видалити студента від викладача?', {
                        reply_markup: {
                        one_time_keyboard: true,
                        keyboard: keyboards.yesNo(true)
                        }
                    })

                    await set('state')('DeleteStudentFromTeacherIndividualHandler');

                    break;

                default:
                    ctx.reply("Вам потрібно натиснути на одну з кнопок", {
                        reply_markup: {
                            one_time_keyboard: true,
                            keyboard: keyboards.individualFindUser()
                        }
                    })
                    break;
            }
        }
    })

    onTextMessage('IndividualChangeUserDataHandler', async(ctx, user, set, data) => {
        if (CheckException.BackRoot(data)){
            const User = await dbProcess.FindUser(user['user_to_change_individual_id']);

            if (User){
                const teacher = await dbProcess.ShowOneUser(User.teacher);
                ctx.reply(script.studentFind.generalFind(
                    User.name,
                    User.id,
                    User.role,
                    User.username,
                    User.number,
                    User.typeOfLessons ?? "Індивідуальні",
                    teacher?.name ?? "Відсутній",
                    User.individual_count ?? 0,
                    User.miro_link ?? "Відсутня"
                ), {
                    reply_markup: {
                        one_time_keyboard: true,
                        keyboard: keyboards.individualFindUser()
                    }
                })

                await set('state')('IndividualUserChangehandler');
            }
        }
        else if (CheckException.TextException(data)){
            switch(user['admin_parametr_to_change_individual']){
                case "individual_count":
                    if (!isNaN(parseInt(data.text)) && parseInt(data.text) >= 0){
                        await dbProcess.IndividualChangeUserData(
                            parseInt(user['user_to_change_individual_id']),
                            user['admin_parametr_to_change_individual'],
                            parseInt(data.text)
                        );

                        const User = await dbProcess.FindUser(user['user_to_change_individual_id']),
                            teacher = await dbProcess.ShowOneUser(User.teacher);

                        if (teacher){
                            ctx.telegram.sendMessage(teacher?.id, script.notification.forTeachers.changeCountStudentIndividualLesson(
                                User.name,
                                User.username,
                                User.number,
                                User.miro_link ?? "якогось дідька відсутнє",
                                User.individual_count ?? "якогось дідька 0"
                            ));
                        }

                        ctx.telegram.sendMessage(User!.id, script.notification.forStudent.changeCountStudentIndividualLesson(
                            teacher!.name,
                            teacher!.username,
                            teacher!.number,
                            User.miro_link ?? "якогось дідька відсутнє",
                            User.individual_count ?? "якогось дідька 0"
                        ))

                        await ctx.reply('✅ число занять змінено!');
                            ctx.reply(script.studentFind.generalFind(
                            User.name,
                            User.id,
                            User.role,
                            User.username,
                            User.number,
                            User.typeOfLessons ?? "Індивідуальні",
                            teacher?.name ?? "Відсутній",
                            User.individual_count ?? 0,
                            User.miro_link ?? "Відсутня"
                        ), {
                            reply_markup: {
                                one_time_keyboard: true,
                                keyboard: keyboards.individualFindUser()
                            }
                        })

                        await set('state')('IndividualUserChangehandler');
                    }
                    else ctx.reply('введіть будь ласка цифру рівну або більше 0-ля');

                    break;

                default:
                    const oldTeacher = (await dbProcess.ShowOneUser(parseInt(user['user_to_change_individual_id'])))?.teacher;
                    const returnable_result = await dbProcess.IndividualChangeUserData(
                        parseInt(user['user_to_change_individual_id']),
                        user['admin_parametr_to_change_individual'],
                        data.text
                    );
                    const User = await dbProcess.FindUser(user['user_to_change_individual_id']),
                        teacher = await dbProcess.ShowOneUser(User.teacher);
                    const probably_deleted = ctx.reply(script.studentFind.generalFind(
                        User.name,
                        User.id,
                        User.role,
                        User.username,
                        User.number,
                        User.typeOfLessons ?? "Індивідуальні",
                        teacher?.name ?? "Відсутній",
                        User.individual_count ?? 0,
                        User.miro_link ?? "Відсутня"
                    ), {
                        reply_markup: {
                        one_time_keyboard: true,
                        keyboard: keyboards.individualFindUser()
                        }
                    })

                    if (user['admin_parametr_to_change_individual'] === 'translate_to_another_teacher'){
                        ctx.telegram.sendMessage(User!.id, script.notification.forStudent.studentTransfer(
                            User!.name,
                            teacher!.name,
                            teacher!.username,
                            teacher!.number,
                            User!.miro_link ?? "відсутнє",
                            User!.individual_count ?? 0
                        ));

                        ctx.telegram.sendMessage(teacher!.id, script.notification.forTeachers.studentTransfer(
                            User!.name,
                            User!.username,
                            User!.number,
                            User!.miro_link ?? "відсутнє",
                            User!.individual_count ?? 0
                        ))

                        ctx.telegram.sendMessage(oldTeacher, script.notification.forTeachers.forOldTeacher(
                            User!.name,
                            User!.username,
                            User!.number
                        ))

                        await ctx.reply('студента переведено!');
                        ctx.telegram.deleteMessage(ctx?.chat?.id ?? -1, (await probably_deleted).message_id); // probably_deleted

                        await ctx.reply(script.studentFind.generalFind(
                            User.name,
                            User.id,
                            User.role,
                            User.username,
                            User.number,
                            User.typeOfLessons ?? "Індивідуальні",
                            teacher?.name ?? "Відсутній",
                            User.individual_count ?? 0,
                            User.miro_link ?? "Відсутня"
                        ), {
                            reply_markup: {
                                one_time_keyboard: true,
                                keyboard: keyboards.individualFindUser()
                            }
                        })
                    }
                    else if (user['admin_parametr_to_change_individual'] === 'delete_student'){
                        ctx.telegram.sendMessage(User!.id, script.notification.forStudent.deleteStudent(returnable_result!.name));

                        ctx.telegram.sendMessage(returnable_result!.id, script.notification.forTeachers.deleteStudent(
                            User!.name,
                            User!.username,
                            User!.number
                        ))

                        ctx.reply(`✅ студента ${User.name} було успішно видалено від викладача ${returnable_result!.name}`)
                    }
                    else{
                        ctx.telegram.sendMessage(teacher!.id, script.notification.forTeachers.miroLinkChanged(
                            User!.name,
                            User!.username,
                            User!.number,
                            User!.miro_link,
                            User!.individual_count
                        ));
                        
                        ctx.telegram.sendMessage(User!.id, script.notification.forStudent.miroLinkChanged(
                            teacher!.name,
                            teacher!.username,
                            teacher!.number,
                            User!.miro_link,
                            User!.individual_count
                        ));

                        await ctx.reply('лінк змінено!');
                        ctx.telegram.deleteMessage(ctx?.chat?.id ?? -1, (await probably_deleted).message_id); // probably_deleted

                        await ctx.reply(script.studentFind.generalFind(
                            User.name,
                            User.id,
                            User.role,
                            User.username,
                            User.number,
                            User.typeOfLessons ?? "Індивідуальні",
                            teacher?.name ?? "Відсутній",
                            User.individual_count ?? 0,
                            User.miro_link ?? "Відсутня"
                        ), {
                            reply_markup: {
                                one_time_keyboard: true,
                                keyboard: keyboards.individualFindUser()
                            }
                        })
                    }
                    await set('state')('IndividualUserChangehandler');
                    break;
            }
        }
        else ctx.reply(script.errorException.textGettingError.defaultException);
    })

    onTextMessage('DeleteStudentFromTeacherIndividualHandler', async(ctx, user, set, data) => {
        if (CheckException.BackRoot(data)){
            const User = await dbProcess.FindUser(user['user_to_change_individual_id']);

            if (User){
                const teacher = await dbProcess.ShowOneUser(User.teacher);
                ctx.reply(script.studentFind.generalFind(
                    User.name,
                    User.id,
                    User.role,
                    User.username,
                    User.number,
                    User.typeOfLessons ?? "Індивідуальні",
                    teacher?.name ?? "Відсутній",
                    User.individual_count ?? 0,
                    User.miro_link ?? "Відсутня"
                ), {
                    reply_markup: {
                        one_time_keyboard: true,
                        keyboard: keyboards.individualFindUser()
                    }
                })

                await set('state')('IndividualUserChangehandler');
            }
            else ctx.reply('такого студента в базі даних немає, спробуйте ще раз');
        }
        else{
            const User = await dbProcess.FindUser(user['user_to_change_individual_id']),
                teacher = await dbProcess.ShowOneUser(User!.teacher);

            switch(data.text){
                case "Так":
                    await dbProcess.IndividualChangeUserData(
                        parseInt(user['user_to_change_individual_id']),
                        user['admin_parametr_to_change_individual'],
                        data.text
                    );

                    ctx.telegram.sendMessage(User!.id, script.notification.forStudent.deleteStudent(teacher!.name));

                    ctx.telegram.sendMessage(teacher!.id, script.notification.forTeachers.deleteStudent(
                        User!.name,
                        User!.username,
                        User!.number
                    ));

                    ctx.reply(script.indivdual.studentDeleteFromTeacher(teacher!.name, User!.name), {
                        reply_markup: {
                        one_time_keyboard: true,
                        keyboard: keyboards.toMenu()
                        }
                    });

                    await set('state')('EndRootManager');

                    break;

                case "Ні":
                    await ctx.reply('фухх, а то думаємо якась помилка вже..');

                    await ctx.reply(script.studentFind.generalFind(
                        User!.name,
                        User!.id,
                        User!.role,
                        User!.username,
                        User!.number,
                        User!.typeOfLessons ?? "Індивідуальні",
                        teacher?.name ?? "Відсутній",
                        User!.individual_count ?? 0,
                        User!.miro_link ?? "Відсутня"
                    ), {
                        reply_markup: {
                            one_time_keyboard: true,
                            keyboard: keyboards.toMenu()
                        }
                    })

                    await set('state')('EndRootManager');

                    break;

                default:
                    ctx.reply(script.errorException.chooseButtonError, {
                        reply_markup: {
                            one_time_keyboard: true,
                            keyboard: keyboards.yesNo(true)
                        }
                    })

                    break;
            }
        }
    })
}