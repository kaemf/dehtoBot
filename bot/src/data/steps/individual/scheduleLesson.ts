import { Context, Markup, Telegraf } from "telegraf";
import { CheckException } from "../../../base/handlers/check";
import DateRecord, { Time } from "../../../base/handlers/getTime";
import { IndividualArray, Message } from "../../../base/main/types";
import checkAvailabilityForLesson from "../../general/lessonAvailabiltityCheck";
import script from "../../general/script";
import keyboards from "../../keyboard/keyboards";
import { inlinePayButton } from "../../keyboard/paymentButtons";
import { SendNotification } from "../../notifications/notificationProcess";
import { SortSchedule, getDayOfWeek, 
    DateProcessToPresentView, DateProcess, 
    isDateNoInPast, TimeProcess, isTimeNotInPast, 
    UniversalSingleDataProcess } 
from "../../process/dateAndTimeProcess";
import { Update } from "telegraf/typings/core/types/typegram";

export default async function ScheduleLesson(onTextMessage: Message, dbProcess: any, notifbot: Telegraf<Context<Update>>) {
    onTextMessage('IndividualLessonScheduleCheckAvailibilityStudentAndGetDateTime', async(ctx, user, set, data) => {
    const teacherStudents = (await dbProcess.ShowOneUser(ctx?.chat?.id ?? -1))?.registered_students;
    const students = [];
    
    for (let i = 0; i < teacherStudents.length; i++){
      students.push([{ text: (await dbProcess.ShowOneUser(teacherStudents[i])!)!.name }]);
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
      if (teacherStudents.includes(User?.id)){
        if (User){
          await ctx.reply(script.studentFind.checkIndividualCountShowStudent(
            User.name,
            User.username,
            User.number,
            User.individual_count ?? 0
          ))
  
          if (User.individual_count > 0){
            await set('teacher_individual_lesson_schedule_student_id')(User.id);
            await ctx.reply(`вкажіть день, місяць та рік у форматі:\n${DateRecord()}`);
            await set('state')('IndividualLessonScheduleRespondDateAndCheckThis');
          }
          else await ctx.reply(`не можна запланувати заняття, у ${User.name} немає проплачених занять - повідомте в підтримку та оберіть іншого студента:`, {
            reply_markup: {
              one_time_keyboard: true,
              keyboard: students
            }
          })
        }
        else ctx.reply(`на жаль, такого користувача як ${data.text} не знайдено в базі данних`);
      }
      else ctx.reply(`на жаль, такого користувача як ${data.text} не знайдено в базі данних`);
    }
    else ctx.reply(script.errorException.chooseButtonError, {
      reply_markup: {
        one_time_keyboard: true, 
        keyboard: students
      }
    })
  })

  onTextMessage('IndividualLessonScheduleRespondDateAndCheckThis', async(ctx, user, set, data) => {
    if (CheckException.BackRoot(data)){
      const teachersStudents = await dbProcess.ShowOneUser(ctx?.chat?.id ?? -1)
      ?
      (await dbProcess.ShowOneUser(ctx?.chat?.id ?? -1))?.registered_students : false;
      if (teachersStudents){
        const studentsKeyboard = [];
        for (let i = 0; i < teachersStudents.length; i++){
          studentsKeyboard.push([{ text: teachersStudents[i] }]);
        }
        ctx.reply('оберіть студента, з яким плануєте заняття:', {
          reply_markup: {
            one_time_keyboard: true,
            keyboard: studentsKeyboard
          }
        })

        await set('state')('IndividualLessonScheduleCheckAvailibilityStudentAndGetDateTime')
      }
      else ctx.reply('на жаль, на данний момент ви не маєте жодного активного студента');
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
          await set('teacher_date_individual_lesson_set')(date[1]);
          ctx.reply(`вкажіть години та хвилини за Києвом 🇺🇦 у форматі: ${Time()}`);
          await set('state')('IndividualLessonScheduleCheckTimeAndGetDuration');
        }
        else ctx.reply(`на жаль... ми не можемо планувати заняття в минуле :(\n\nвиберіть, будь ласка, щось більш реальне в форматі: ${DateRecord()}`);
      }
    }
    else ctx.reply(script.errorException.textGettingError.defaultException);
  })

  onTextMessage('IndividualLessonScheduleCheckTimeAndGetDuration', async(ctx, user, set, data) => {
    if (CheckException.BackRoot(data)){
      const teacherStudents = (await dbProcess.ShowOneUser(ctx?.chat?.id ?? -1))?.registered_students;
      const students = [];
      
      for (let i = 0; i < teacherStudents.length; i++){
        students.push([{ text: teacherStudents[i] }]);
      }
      const User = await dbProcess.FindUser(user['teacher_individual_lesson_schedule_student_id']);
      if (User){
        await ctx.reply(script.studentFind.checkIndividualCountShowStudent(
          User.name,
          User.username,
          User.number,
          User.individual_count ?? 0
        ))

        if (User.individual_count > 0){
          await ctx.reply(`вкажіть день, місяць та рік у форматі:\n${DateRecord()}`);
          await set('state')('IndividualLessonScheduleRespondDateAndCheckThis');
        }
        else await ctx.reply(`не можна запланувати заняття, у ${User.name} немає проплачених занять - повідомте в підтримку та оберіть іншого студента:`, {
          reply_markup: {
            one_time_keyboard: true,
            keyboard: students
          }
        })
      }
      else ctx.reply(`на жаль, такого користувача як ${data.text} не знайдено в базі данних`);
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
        if (isTimeNotInPast(user['teacher_date_individual_lesson_set'], time)){
          const allLessons = await dbProcess.ShowAllInvdividualLessons(),
            free = checkAvailabilityForLesson(time, user['teacher_date_individual_lesson_set'], allLessons, ctx?.chat?.id ?? -1, 'part_1');
  
          if (free === 'free'){
            await set('teacher_time_individual_lesson_set')(time);
            ctx.reply('вкажіть, скільки триватиме заняття:', {
              reply_markup: {
                one_time_keyboard: true,
                keyboard: keyboards.durationChoose()
              }
            })
    
            await set('state')('IndividualLessonScheduleSetDurationAndCreate')
          }
          else ctx.reply('на жаль, ви не маєте змогу запланувати заннятя на цей час, бо воно заплановане заняттям з ' +(await dbProcess.ShowOneUser(parseInt(free!)))!.name);
        }
        else ctx.reply(`вибачте, час не підкорюється нашому мистецтву повернення минулого. але давайте зробимо вашу подорож у майбутнє незабутньою! для цього введіть час у форматі ${Time()}`);
      }
    }
    else ctx.reply(script.errorException.textGettingError.defaultException);
  })

  onTextMessage('IndividualLessonScheduleSetDurationAndCreate', async(ctx, user, set, data) => {
    if (CheckException.BackRoot(data)){
      ctx.reply(`вкажіть години та хвилини за Києвом 🇺🇦 у форматі: ${Time()}`);
      await set('state')('IndividualLessonScheduleCheckTimeAndGetDuration');
    }
    else if (data.text === '60хв' || data.text === '90хв' || data.text === '30хв'){
      const allLessons = await dbProcess.ShowAllInvdividualLessons(),
        free = checkAvailabilityForLesson(
          user['teacher_time_individual_lesson_set'],
          user['teacher_date_individual_lesson_set'],
          allLessons,
          ctx?.chat?.id ?? -1,
          'part_2',
          parseInt(data.text.replace(/хв/g, '').trim())
        );

      if (free === 'free'){
        const minuteCheck = await dbProcess.CreateNewIndividualLesson(
          parseInt(user['teacher_individual_lesson_schedule_student_id']),
          ctx?.chat?.id ?? -1,
          user['teacher_date_individual_lesson_set'],
          user['teacher_time_individual_lesson_set'],
          parseInt(data.text.replace(/хв/g, '').trim())
        ),
        count = (await dbProcess.ShowOneUser(parseInt(user['teacher_individual_lesson_schedule_student_id'])))!.individual_count;

        if (minuteCheck === 'success'){
          const Teacher = await dbProcess.ShowOneUser(ctx?.chat?.id ?? -1),
            User = await dbProcess.ShowOneUser(parseInt(user['teacher_individual_lesson_schedule_student_id']));
    
          ctx.telegram.sendMessage(parseInt(user['teacher_individual_lesson_schedule_student_id']), 
            script.notification.forStudent.scheduleLesson(
              UniversalSingleDataProcess(new Date(user['teacher_date_individual_lesson_set']), 'day_of_week'),
              UniversalSingleDataProcess(new Date(user['teacher_date_individual_lesson_set']), 'day'),
              UniversalSingleDataProcess(new Date(user['teacher_date_individual_lesson_set']), 'month'),
              user['teacher_time_individual_lesson_set'],
              Teacher? Teacher.name: "не вдалося знайти вчителя",
              User?.miro_link ?? "відсутнє",
              User?.individual_count ?? 0
            ))
          
          if (User!.individual_count === 0){
            const inline = inlinePayButton(User!.id);
            SendNotification(notifbot, script.notification.forAdmins.notEnoughCountOfLessons(User!.name, User!.username, User!.number, Teacher!.name));
            ctx.telegram.sendMessage(parseInt(user['teacher_individual_lesson_schedule_student_id']),
              script.notification.forStudent.notEnoughCountOfLessons(User!.name), {
                ...Markup.inlineKeyboard(inline)
              }
            )
          }
    
          if (User){
            const date = DateProcessToPresentView(user['teacher_date_individual_lesson_set'])
            ctx.reply(script.indivdual.individualLessonCreated(
              User.name,
              date[1],
              date[0],
              user['teacher_time_individual_lesson_set'],
              User.individual_count
            ), {
              reply_markup: {
                one_time_keyboard: true,
                keyboard: [
                  [
                    { text: "Запланувати ще одне заняття" }
                  ],
                  [
                    { text: "В МЕНЮ" }
                  ]
                ]
              }
            })
    
            await set('state')('EndRootManager');
          }
        }
        else ctx.reply(`залишок у студента всього ${count}, будь ласка, оберіть інший час із кнопок нижче`, {
          reply_markup: {
            one_time_keyboard: true,
            keyboard: keyboards.durationChoose()
          }
        })
      }
      else{
        await ctx.reply('на жаль, ви не маєте змогу запланувати заннятя на цей час, бо воно заплановане з ' +(await dbProcess.ShowOneUser(parseInt(free!)))!.name);
        await ctx.reply(`вкажіть години та хвилини за Києвом 🇺🇦 у форматі: ${Time()}`);
        await set('state')('IndividualLessonScheduleCheckTimeAndGetDuration');
      }
    }
    else ctx.reply(script.errorException.chooseButtonError, {
      reply_markup: {
        one_time_keyboard: true,
        keyboard: keyboards.durationChoose()
      }
    })
  })
}