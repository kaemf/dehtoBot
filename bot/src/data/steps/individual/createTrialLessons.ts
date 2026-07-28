import { Context, Telegraf } from "telegraf";
import { CheckException } from "../../../base/handlers/check";
import DateRecord, { Time } from "../../../base/handlers/getTime";
import { IndividualArray, Message } from "../../../base/main/types";
import checkAvailabilityForLesson from "../../general/lessonAvailabiltityCheck";
import script from "../../general/script";
import keyboards from "../../keyboard/keyboards";
import { SendNotification } from "../../notifications/notificationProcess";
import { SortSchedule, getDayOfWeek, DateProcessToPresentView, DateProcess, isDateNoInPast, TimeProcess, isTimeNotInPast, UniversalSingleDataProcess } from "../../process/dateAndTimeProcess";
import { Update } from "telegraf/typings/core/types/typegram";

export default async function CreateTrialLesson(onTextMessage: Message, dbProcess: any, notifbot: Telegraf<Context<Update>>, db: any) {
    onTextMessage('IndividualLessonsTrialLessonRespondStudent', async(ctx, user, set, data) => {
        const keyboardGuest = [];
        const AllTrials = (await dbProcess.ShowOneUser(ctx?.chat?.id ?? -1))!.trial_students;

        for (let i = 0; i < AllTrials.length; i++){
            keyboardGuest.push([{ text: AllTrials[i] }]);
        }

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
            const User = await dbProcess.FindUser(data.text);

            if (User){
                await set('teacher_individual_trial_lesson_user_id')(User.id);
                await ctx.reply(script.studentFind.diffUserFind(
                    User.role,
                    User.id,
                    User.name,
                    User.username,
                    User.number,
                    "відсутній",
                    User.individual_count ?? 0,
                    User.count ?? 0,
                    User.miro_link ?? "відсутнє",
                    await db.get(User.id)('club-typeclub') ?? false
                ))
                await ctx.reply(`вкажіть день, місяць та рік у форматі:\n${DateRecord()}`);
                await set('state')('IndividualLessonsTrialLessonRespondDate');
            }
            else ctx.reply('такого користувача не знайдено в базі даних');
        }
        else ctx.reply(script.errorException.chooseButtonError, {
            reply_markup: {
                one_time_keyboard: true,
                keyboard: keyboardGuest
            }
        })
    })

    onTextMessage('IndividualLessonsTrialLessonRespondDate', async(ctx, user, set, data) => {
        if (CheckException.BackRoot(data)){
            const keyboardTrials = [];
            const trialStudents = (await dbProcess.ShowOneUser(ctx?.chat?.id ?? -1))!.trial_students;

            for (let i = 0; i < trialStudents.length; i++){
                keyboardTrials.push([{ text: trialStudents[i] }]);
            }

            ctx.reply('оберіть студента, з яким потрібно запланувати пробне заняття:', {
                reply_markup: {
                one_time_keyboard: true,
                keyboard: keyboardTrials
                }
            })

            await set('state')('IndividualLessonsTrialLessonRespondStudent');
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
                if (isDateNoInPast(date[1])){
                    await set('teacher_trial_date_of_lesson')(date[1]);
                    ctx.reply(`вкажіть години та хвилини за Києвом у форматі: ${Time()}`);
            
                    await set('state')('IndividualLessonTrialLessonRespondTime');
                }
                else ctx.reply(`На жаль, наш часовий маршрут обмежується лише до майбутнього\nвведіть дату у форматі: ${DateRecord()}`)
            }
        }
    })

    onTextMessage('IndividualLessonTrialLessonRespondTime', async(ctx, user, set, data) => {
        if (CheckException.BackRoot(data)){
            const User = await dbProcess.FindUser(user['teacher_individual_trial_lesson_user_id']);

            if (User){
                await ctx.reply(script.studentFind.diffUserFind(
                    User.role,
                    User.id,
                    User.name,
                    User.username,
                    User.number,
                    "відсутній",
                    User.individual_count ?? 0,
                    User.count ?? 0,
                    User.miro_link ?? "відсутнє",
                    await db.get(User.id)('club-typeclub') ?? false
                ))
                await ctx.reply(`вкажіть день, місяць та рік у форматі:\n${DateRecord()}`);
                await set('state')('IndividualLessonsTrialLessonRespondDate');
            }
            else ctx.reply('такого користувача не знайдено в базі даних');
        }
        else if (CheckException.TextException(data)){
            const time = TimeProcess(data.text);

            if (time === 'time_uncorrect'){
                ctx.reply('боженьки.. ви ввели не правильний час...\n\nповторіть, будь ласка, ще раз :)')
            }
            else if (time === 'format_of_time_uncorrect'){
                ctx.reply(`от халепа.. ви ввели час в неправильному форматі, якщо то взагалі час\nслідуйте цьому формату ${Time()}\n\nповторіть, будь ласка, ще раз :)`)
            }
            else{
                if (isTimeNotInPast(user['teacher_trial_date_of_lesson'], time)){
                const allLessons = await dbProcess.ShowAllInvdividualLessons(),
                    free = checkAvailabilityForLesson(time, user['teacher_trial_date_of_lesson'], allLessons, ctx?.chat?.id ?? -1, 'part_2', 60);
        
                if (free === 'free'){
                    await set('teacher_time_individual_lesson_set')(time);
                    ctx.reply('додайте посилання на конференцію зі студентом:');
            
                    await set('state')('IndividualLessonTrialRespondLinkAndCreate');
                }
                else ctx.reply(`на жаль, на цей час у вас заплановане заняття з ${(await dbProcess.ShowOneUser(parseInt(free!)))!.name}(\n\nвкажіть інший час у форматі: ${Time()}`)
                }
                else ctx.reply(`ой, якби ми могли повернутися в часі, але навіть ми не можемо переписати минуле. Але ми можемо розпочати майбутнє разом! Тому введіть, будь ласка, дату у форматі: ${Time()}`)
            }
        }
        else ctx.reply(script.errorException.textGettingError.defaultException);
    })

    onTextMessage('IndividualLessonTrialRespondLinkAndCreate', async(ctx, user, set, data) => {
        if (CheckException.BackRoot(data)){
            ctx.reply(`вкажіть години та хвилини за Києвом у форматі: ${Time()}`);

            await set('state')('IndividualLessonTrialLessonRespondTime');
        }
        else if (CheckException.TextException(data)){
            const User = await dbProcess.ShowOneUser(parseInt(user['teacher_individual_trial_lesson_user_id'])),
                date = DateProcessToPresentView(user['teacher_trial_date_of_lesson']),
                teacher = await dbProcess.ShowOneUser(ctx?.chat?.id ?? -1);

            await dbProcess.CreateTrialLesson(
                User!.id,
                ctx?.chat?.id ?? -1,
                user['teacher_trial_date_of_lesson'],
                user['teacher_time_individual_lesson_set'],
                data.text,
            )
            ctx.reply(script.indivdual.trialFinal(
                User!.name,
                date[1],
                date[0],
                user['teacher_time_individual_lesson_set'],
                User!.miro_link ?? "відсутнє",
                data.text
            ), {
                reply_markup: {
                    one_time_keyboard: true,
                    keyboard: keyboards.toMenu()
                }
            })
            
            ctx.telegram.sendMessage(User!.id, script.notification.forStudent.trialLessonByTeacher(
                UniversalSingleDataProcess(new Date(user['teacher_trial_date_of_lesson']), 'day_of_week'),
                UniversalSingleDataProcess(new Date(user['teacher_trial_date_of_lesson']), 'day'),
                UniversalSingleDataProcess(new Date(user['teacher_trial_date_of_lesson']), 'month'),
                user['teacher_time_individual_lesson_set'],
                teacher!.name,
                User!.miro_link ?? "відсутнє",
                data.text
            ));

            SendNotification(notifbot, script.notification.forAdmins.trialLessonByTeacher(
                UniversalSingleDataProcess(new Date(user['teacher_trial_date_of_lesson']), 'day_of_week'),
                UniversalSingleDataProcess(new Date(user['teacher_trial_date_of_lesson']), 'day'),
                UniversalSingleDataProcess(new Date(user['teacher_trial_date_of_lesson']), 'month'),
                user['teacher_time_individual_lesson_set'],
                User!.name,
                teacher!.name,
                User!.miro_link ?? "відсутнє",
                data.text
            ))

            await set('state')('EndRootManager');
        }
        else ctx.reply(script.errorException.textGettingError.defaultException);
    })
}