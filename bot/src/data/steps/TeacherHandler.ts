import { CheckException } from "../../base/handlers/check";
import { IndividualArray, Message } from "../../base/main/types";
import script from "../general/script";
import keyboards from "../keyboard/keyboards";
import { DateProcessToPresentView, getDayOfWeek, SortSchedule } from "../process/dateAndTimeProcess";

export default async function TeacherHandler(onTextMessage: Message, dbProcess: any) {
    onTextMessage('AdminTeachersOperationHandler', async(ctx, user, set, data) => {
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
            const userID = await dbProcess.GetUserIDByName(data.text),
                teacher = await dbProcess.ShowOneUser(userID);

            if (teacher && teacher.role === 'teacher'){
                await set('admin_teachersoperation_idone')(teacher.id);

                ctx.reply(script.studentFind.showTeacher(
                    teacher.name,
                    teacher.id,
                    teacher.role,
                    teacher.username,
                    teacher.number,
                    teacher.registered_students?.length ?? 0
                ), {
                    reply_markup: {
                        one_time_keyboard: true,
                        keyboard: keyboards.ourTeachersMenu()
                    }
                })

                await set('state')('AdminOurTeachersHandler');
            }
            else{
                const teachers = await dbProcess.ShowAllUsers();
                const teachersKeyboard = [];

                for (let i = 0; i < teachers.length; i++){
                    if (teachers[i].role === 'teacher'){
                        teachersKeyboard.push([{ text: teachers[i].name }]);
                    }
                }

                ctx.reply(script.errorException.chooseButtonError, {
                    reply_markup: {
                        one_time_keyboard: true,
                        keyboard: teachersKeyboard
                    }
                });
            }
        }
        else{
            const teachers = await dbProcess.ShowAllUsers();
            const teachersKeyboard = [];

            for (let i = 0; i < teachers.length; i++){
                if (teachers[i].role === 'teacher'){
                    teachersKeyboard.push([{ text: teachers[i].name }]);
                }
            }

            ctx.reply(script.errorException.chooseButtonError, {
                reply_markup: {
                    one_time_keyboard: true,
                    keyboard: teachersKeyboard
                }
            })
        }
    })

    onTextMessage('AdminOurTeachersHandler', async(ctx, user, set, data) => {
        if (CheckException.BackRoot(data)){
            const teachers = await dbProcess.ShowAllUsers();
            const teachersKeyboard = [];

            for (let i = 0; i < teachers.length; i++){
                if (teachers[i].role === 'teacher'){
                    teachersKeyboard.push([{ text: teachers[i].name }]);
                }
            }

            ctx.reply('оберіть зі списку викладача з яким ви хочете щось зробити:', {
                reply_markup: {
                    one_time_keyboard: true,
                    keyboard: teachersKeyboard
                }
            });

            await set('state')('AdminTeachersOperationHandler');
        }
        else{
            const teacher = await dbProcess.ShowOneUser(parseInt(user['admin_teachersoperation_idone']));

            switch(data.text){
                case "Переглянути розклад викладача":
                    const trialLessons = await dbProcess.GetUserTrialLessons(teacher!.id);

                    if (teacher!.set_individual_lessons?.length || trialLessons.length){
                        const lessons = SortSchedule([
                            ...(teacher?.set_individual_lessons?.length ? await dbProcess.GetSpecificIndividualLessons(teacher?.set_individual_lessons) : []),
                            ...(trialLessons?.length ? trialLessons : [])
                        ].filter((lesson: any) => Object.keys(lesson).length));

                        const lastDateLoop = '', lessonProcess: IndividualArray = {}
            
                        for (let i = 0; i < lessons.length; i++){
                            if (lastDateLoop === lessons[i]!.date) continue;
                            else lessonProcess[lessons[i]!.date] = []
                        }
            
                        const keys = Object.keys(lessonProcess);
                        for (let i = 0; i < keys.length; i++){
                            for (let j = 0; j < lessons.length; j++){
                                if (keys[i] === lessons[j]!.date){
                                    lessonProcess[keys[i]].push(lessons[j])
                                }
                            }
                        }
            
                        for (let i = 0; i < keys.length; i++){
                            const key = keys[i];
                            let message = `📋 <b>${getDayOfWeek(new Date(key))} ${(DateProcessToPresentView(key))[1]}</b>\n\n`;
                    
                            for (let j = 0; j < lessonProcess[key].length; j++) {
                                const lesson = lessonProcess[key][j],
                                    student = await dbProcess.ShowOneUser(lesson.idStudent) ? await dbProcess.ShowOneUser(lesson.idStudent) : false;

                                message += script.indivdual.rescheduleForTeacher(
                                    j + 1,
                                    lesson.time,
                                    lesson.duration ?? 60,
                                    student? student.name : "Не вдалося знайти ім'я в БД :(",
                                    student? student.username : "unknown",
                                    student? student.number : "не вдалося знайти номеру :(",
                                    lesson.type
                                )
                            }
                    
                            await ctx.reply(message, {
                                reply_markup: {
                                    one_time_keyboard: true,
                                    keyboard: keyboards.ourTeachersMenu()
                                }
                            });
                        }
                    
                    }
                    else ctx.reply('на данний момент у викладача відсутні заняття', {
                        reply_markup: {
                            one_time_keyboard: true,
                            keyboard: keyboards.ourTeachersMenu()
                        }
                    });

                    break;

                case "Показати усіх студентів викладача":
                    const teacherStudents = teacher!.registered_students;
                    const teachersStudentsObjects = [],
                        teachersStudentsObjectsKeyboard = [];
                        
                    if (teacherStudents){
                        for (let i = 0; i < teacherStudents.length; i++){
                            teachersStudentsObjects.push(await dbProcess.ShowOneUser(teacherStudents[i]));
                        }
            
                        const sortedStudents = teachersStudentsObjects.slice().sort((a: any, b: any) => a.name.localeCompare(b.name));
                        for (let i = 0; i < sortedStudents.length; i++){
                            teachersStudentsObjectsKeyboard.push([{ text: sortedStudents[i]!.name }])
                        }

                        for (let i = 0; i < sortedStudents.length; i++){
                            await ctx.reply(script.studentFind.individualFind(
                                sortedStudents[i]!.name,
                                sortedStudents[i]!.id,
                                sortedStudents[i]!.role,
                                sortedStudents[i]!.username,
                                sortedStudents[i]!.number,
                                sortedStudents[i]!.individual_count ?? 0,
                                sortedStudents[i]!.miro_link ?? "Відсутнє"
                            ))
                        }

                        await ctx.reply('оберіть студента, який вас цікавить:', {
                            reply_markup: {
                                one_time_keyboard: true,
                                keyboard: teachersStudentsObjectsKeyboard
                            }
                        })
                    }
                    else ctx.reply('у викладача немає студентів');

                    await set('state')('StudentFindHandler');

                    break;

                case "Видалити викладача":
                    ctx.reply('ви впевнені, що хочете видалити викладача?', {
                        reply_markup: {
                            one_time_keyboard: true,
                            keyboard: keyboards.yesNo(true)
                        }
                    })

                    await set('state')('AdminTeacherDeleteFromPost');

                    break;

                default:
                    ctx.reply("Вам потрібно натиснути на одну з кнопок", {
                        reply_markup: {
                            one_time_keyboard: true,
                            keyboard: keyboards.ourTeachersMenu()
                        }
                    })
                    break;
            }
        }
    })

    onTextMessage('AdminTeacherDeleteFromPost', async(ctx, user, set, data) => {
        if (CheckException.BackRoot(data)){
            const teacher = await dbProcess.ShowOneUser(parseInt(user['admin_teachersoperation_idone']));

            ctx.reply(script.studentFind.showTeacher(
                teacher!.name,
                teacher!.id,
                teacher!.role,
                teacher!.username,
                teacher!.number,
                teacher?.registered_students?.length ?? 0
            ), {
                reply_markup: {
                    one_time_keyboard: true,
                    keyboard: keyboards.ourTeachersMenu()
                }
            })

            await set('state')('AdminOurTeachersHandler');
        }
        else{
            const teacher = await dbProcess.ShowOneUser(parseInt(user['admin_teachersoperation_idone']));

            switch(data.text){
                case "Так":
                    await dbProcess.DeleteTeacherFromPost(parseInt(user['admin_teachersoperation_idone']))
                    ?
                    ctx.reply(`✅ викладача ${teacher!.name} було успішно видалено`, {
                        reply_markup: {
                        one_time_keyboard: true,
                        keyboard: keyboards.toMenu()
                        }
                    })
                    :
                    ctx.reply('✅ помилка при видаленні викладача', {
                        reply_markup: {
                        one_time_keyboard: true,
                        keyboard: keyboards.toMenu()
                        }
                    })

                    await set('state')('EndRootManager')

                    break;

                case "Ні":
                    await ctx.reply('фухх, а то думаємо якась помилка вже..');

                    await ctx.reply(script.studentFind.showTeacher(
                        teacher!.name,
                        teacher!.id,
                        teacher!.role,
                        teacher!.username,
                        teacher!.number,
                        teacher!.registered_students.length
                    ), {
                        reply_markup: {
                        one_time_keyboard: true,
                        keyboard: keyboards.ourTeachersMenu()
                        }
                    })

                    await set('state')('AdminOurTeachersHandler');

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