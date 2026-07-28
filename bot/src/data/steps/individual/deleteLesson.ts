import { ObjectId } from "mongodb";
import { CheckException } from "../../../base/handlers/check";
import DateRecord from "../../../base/handlers/getTime";
import { IndividualArray, Message } from "../../../base/main/types";
import script from "../../general/script";
import keyboards from "../../keyboard/keyboards";
import { SendNotification } from "../../notifications/notificationProcess";
import { SortSchedule, getDayOfWeek, DateProcessToPresentView, DateProcess, UniversalSingleDataProcess } from "../../process/dateAndTimeProcess";
import { Context, Telegraf } from "telegraf";
import { Update } from "telegraf/typings/core/types/typegram";

export default async function DeleteLesson(onTextMessage: Message, dbProcess: any, notifbot: Telegraf<Context<Update>>, notiftoken: string) {
    onTextMessage('IndividualLessonDeleteLessonFindLesson', async(ctx, user, set, data) => {
        if (CheckException.BackRoot(data)){
            const userObject = await dbProcess.ShowOneUser(ctx?.chat?.id ?? -1),
                trialLessons = await dbProcess.GetUserTrialLessons(ctx?.chat?.id ?? -1);

            if (userObject!.set_individual_lessons || trialLessons.length){
                const lessons = SortSchedule([
                    ...(userObject?.set_individual_lessons?.length ? await dbProcess.GetSpecificIndividualLessons(userObject?.set_individual_lessons) : []),
                    ...(trialLessons?.length ? trialLessons : [])
                ].filter((lesson: any) => Object.keys(lesson).length));
                const lastDateLoop = '', lessonProcess: IndividualArray = {};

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
                    let message = `📋 ${getDayOfWeek(new Date(key))} ${(DateProcessToPresentView(key))[1]}\n\n`;
            
                    for (let j = 0; j < lessonProcess[key].length; j++) {
                        const lesson = lessonProcess[key][j],
                            student = await dbProcess.ShowOneUser(lesson.idStudent) ? await dbProcess.ShowOneUser(lesson.idStudent) : false;
                        message += script.indivdual.rescheduleForTeacher(
                            j + 1,
                            lesson.time,
                            lesson.duration,
                            student? student.name : "Не вдалося знайти ім'я в БД :(",
                            student? student.username : "unknown",
                            student? student.number : "не вдалося знайти номеру :(",
                            lesson.type
                        )
                    }
            
                    await ctx.reply(message, {
                        reply_markup: {
                            one_time_keyboard: true,
                            keyboard: keyboards.myScheduleTeacher()
                        }
                    });
                }
                await set('state')('TeacherSchduleHandler');
            }
            else {
                ctx.reply('на данний момент у вас відсутні заняття', {
                    reply_markup: {
                    one_time_keyboard: true,
                    keyboard: keyboards.myScheduleTeacher()
                    }
                });
                await set('state')('TeacherSchduleHandler');
            }
        }
        else if (CheckException.TextException(data)){
            const date = DateProcess(data.text);

            if (date[0] === 'date_uncorrect'){
                ctx.reply('вибачте, але ви не правильно ввели дату :( повторіть, будь ласка, ще раз');
            }
            else if (date[0] === 'format_of_date_uncorrect'){
                ctx.reply('перепрошую, але формат введеної вами дати не є корректним :(\n\nслідуйте, будь ласка, за данним прикладом 19.03.2024');
            }
            else{
                const lessons = await dbProcess.ShowAllInvdividualLessons();
                const activeLessons = [];

                for (let i = 0; i < lessons.length; i++){
                    if (lessons[i].idTeacher === ctx?.chat?.id && lessons[i].date === date[1]){
                        activeLessons.push(lessons[i]);
                    }
                }

                if (activeLessons){
                    let messageToSend = `📋 ${getDayOfWeek(new Date(date[1]))} ${(DateProcessToPresentView(date[1]))[1]}\n\n`,
                        keyboardChoose = [];

                    for (let i = 0; i < activeLessons.length; i++){
                        const User = await dbProcess.ShowOneUser(activeLessons[i].idStudent);
                        keyboardChoose.push([{ text: (i + 1).toString() }])
                        messageToSend += script.indivdual.rescheduleForTeacher(
                        i + 1,
                        activeLessons[i].time,
                        activeLessons[i].duration,
                        User!.name,
                        User!.username,
                        User!.number,
                        activeLessons[i].type
                        )
                    }

                    await set('teacher_delete_lesson_date_of_lesson')(date[1]);
                    if (keyboardChoose.length){
                        ctx.reply('оберіть заняття, яке ви хочете видалити:', {
                        reply_markup: {
                            one_time_keyboard: true,
                            keyboard: keyboardChoose
                        }
                        })
            
                        await set('state')('IndividualLessonDeleteLessonRespondLessonAndGetReason');
                    }
                    else ctx.reply('на жаль або на щастя в цей день у вас немає занять - вкажіть іншу дату');
                }
                else ctx.reply('на жаль або на щастя в цей день у вас немає занять - вкажіть іншу дату');
            }
        }
    })

    onTextMessage('IndividualLessonDeleteLessonRespondLessonAndGetReason', async(ctx, user, set, data) => {
        const lessons = await dbProcess.ShowAllInvdividualLessons();
        const activeLessons = [],
            keyboardChoose = [];

        if (CheckException.BackRoot(data)){
            ctx.reply(`вкажіть дату заняття, яке ви хочете видалити у форматі: ${DateRecord()}`);
            await set('state')('IndividualLessonDeleteLessonFindLesson');
        }

        for (let i = 0; i < lessons.length; i++){
            if (lessons[i].idTeacher === ctx?.chat?.id && lessons[i].date === user['teacher_delete_lesson_date_of_lesson']){
                activeLessons.push(lessons[i]);
            }
        }

        const srtdActiveLessons = SortSchedule(activeLessons);

        if (srtdActiveLessons){
            for (let i = 0; i < srtdActiveLessons.length; i++){
                keyboardChoose.push([{ text: (i + 1).toString() }]);
            }
        }

        if (CheckException.BackRoot(data)){
            ctx.reply(`вкажіть дату заняття, яке ви хочете видалити у форматі: ${DateRecord()}`);
            await set('state')('IndividualLessonDeleteLessonFindLesson');
        }
        else if (!isNaN(parseInt(data.text)) && srtdActiveLessons[parseInt(data.text) - 1]){
            await set('teacher_delete_lesson_id_of_lesson')(srtdActiveLessons[parseInt(data.text) - 1]._id.toString());
            ctx.reply('вкажіть причину видалення заняття:');
            await set('state')('IndividualLessonDeleteRespondReasonAndVerifyDelete');
        }
        else ctx.reply(script.errorException.chooseButtonError, {
            reply_markup: {
                one_time_keyboard: true,
                keyboard: keyboardChoose
            }
        })
    })

    onTextMessage('IndividualLessonDeleteRespondReasonAndVerifyDelete', async(ctx, user, set, data) => {
        if (CheckException.BackRoot(data)){
            const date = DateProcess((DateProcessToPresentView(user['teacher_delete_lesson_date_of_lesson']))[1]),
                lessons = await dbProcess.ShowAllInvdividualLessons();
            const activeLessons = [];

            for (let i = 0; i < lessons.length; i++){
                if (lessons[i].idTeacher === ctx?.chat?.id && lessons[i].date === date[1]){
                    activeLessons.push(lessons[i]);
                }
            }

            if (activeLessons){
                let messageToSend = `📋 ${getDayOfWeek(new Date(date[1]))} ${(DateProcessToPresentView(date[1]))[1]}\n\n`,
                    keyboardChoose = [];

                for (let i = 0; i < activeLessons.length; i++){
                    const User = await dbProcess.ShowOneUser(activeLessons[i].idStudent);
                    keyboardChoose.push([{ text: (i + 1).toString() }])
                    messageToSend += script.indivdual.rescheduleForTeacher(
                        i + 1,
                        activeLessons[i].time,
                        activeLessons[i].duration,
                        User!.name,
                        User!.username,
                        User!.number,
                        activeLessons[i].type
                    )
                }

                ctx.reply('оберіть заняття, яке ви хочете видалити:', {
                    reply_markup: {
                        one_time_keyboard: true,
                        keyboard: keyboardChoose
                    }
                })

                await set('state')('IndividualLessonDeleteLessonRespondLessonAndGetReason');
            }
            else ctx.reply('на жаль або на щастя в цей день у вас немає занять - вкажіть іншу дату');
        }
        else if (CheckException.TextException(data)){
            await set('teacher_individual_lesson_delete_reason')(data.text);
            ctx.reply('ви впевнені, що хочете видалити заняття?', {
                reply_markup: {
                    one_time_keyboard: true,
                    keyboard: keyboards.yesNo(true)
                }
            });
            await set('state')('IndividualLessonDeleteFinalHandler');
        }
        else ctx.reply(script.errorException.textGettingError.defaultException);
    })

    onTextMessage('IndividualLessonDeleteFinalHandler', async(ctx, user, set, data) => {
        if (CheckException.BackRoot(data)){
            ctx.reply('вкажіть причину видалення заняття:');
            await set('state')('IndividualLessonDeleteRespondReasonAndVerifyDelete');
        }
        else{
            switch(data.text){
                case "Так":
                    const lessonToDelete = (await dbProcess.GetSpecificIndividualLessons([new ObjectId(user['teacher_delete_lesson_id_of_lesson'])]))[0],
                        User = await dbProcess.ShowOneUser(lessonToDelete!.idStudent),
                        Teacher = await dbProcess.ShowOneUser(lessonToDelete!.idTeacher);

                    await dbProcess.DeleteIndividualLesson(new ObjectId(user['teacher_delete_lesson_id_of_lesson']));

                    if (lessonToDelete?.type === 'trial'){
                        ctx.telegram.sendMessage(User!.id, script.notification.forStudent.deleteIndividualTrialLesson(
                            UniversalSingleDataProcess(new Date(lessonToDelete!.date), 'day_of_week'),
                            UniversalSingleDataProcess(new Date(lessonToDelete!.date), 'day'),
                            UniversalSingleDataProcess(new Date(lessonToDelete!.date), 'month'),
                            lessonToDelete!.time
                        ))
            
                        SendNotification(notifbot, script.notification.forAdmins.deleteIndividualTrialLesson(
                            User!.name,
                            User!.username,
                            User!.number,
                            Teacher!.name,
                            UniversalSingleDataProcess(new Date(lessonToDelete!.date), 'day_of_week'),
                            UniversalSingleDataProcess(new Date(lessonToDelete!.date), 'day'),
                            UniversalSingleDataProcess(new Date(lessonToDelete!.date), 'month'),
                            lessonToDelete!.time,
                            user['teacher_individual_lesson_delete_reason']
                        ))

                        ctx.reply('✅ пробне заняття видалено', {
                            reply_markup: {
                                one_time_keyboard: true,
                                keyboard: [
                                    [
                                        { text: "Видалити ще одне заняття" }
                                    ],[
                                        { text: "В МЕНЮ" }
                                    ]
                                ]
                            }
                        })
                    }
                    else{
                        const newUserObject = await dbProcess.ShowOneUser(lessonToDelete!.idStudent);
                        ctx.telegram.sendMessage(User!.id, script.notification.forStudent.deleteIndividualLesson(
                            UniversalSingleDataProcess(new Date(lessonToDelete!.date), 'day_of_week'),
                            UniversalSingleDataProcess(new Date(lessonToDelete!.date), 'day'),
                            UniversalSingleDataProcess(new Date(lessonToDelete!.date), 'month'),
                            lessonToDelete!.time,
                            newUserObject!.individual_count ?? 0
                        ))
            
                        SendNotification(notifbot, script.notification.forAdmins.deleteIndividualLesson(
                            User!.name,
                            User!.username,
                            User!.number,
                            Teacher!.name,
                            UniversalSingleDataProcess(new Date(lessonToDelete!.date), 'day_of_week'),
                            UniversalSingleDataProcess(new Date(lessonToDelete!.date), 'day'),
                            UniversalSingleDataProcess(new Date(lessonToDelete!.date), 'month'),
                            lessonToDelete!.time,
                            user['teacher_individual_lesson_delete_reason'],
                            newUserObject!.individual_count ?? 0
                        ))

                        ctx.reply('✅ заняття видалено', {
                            reply_markup: {
                                one_time_keyboard: true,
                                keyboard: [
                                    [
                                        { text: "Видалити ще одне заняття" }
                                    ],[
                                        { text: "В МЕНЮ" }
                                    ]
                                ]
                            }
                        })
                    }
                    
                    await set('state')('EndRootManager');
                    break;

                case "Ні":
                    ctx.reply('фуух, так і знали, що це якась помилка)', {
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