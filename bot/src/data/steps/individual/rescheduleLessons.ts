import { Context, Telegraf } from "telegraf";
import { IndividualArray, Message } from "../../../base/main/types";
import { Update } from "telegraf/typings/core/types/typegram";
import { ObjectId } from "mongodb";
import { CheckException } from "../../../base/handlers/check";
import DateRecord, { Time } from "../../../base/handlers/getTime";
import checkAvailabilityForLesson from "../../general/lessonAvailabiltityCheck";
import script from "../../general/script";
import keyboards from "../../keyboard/keyboards";
import { SendNotification } from "../../notifications/notificationProcess";
import { SortSchedule, getDayOfWeek, DateProcessToPresentView, DateProcess, isDateNoInPast, TimeProcess, isTimeNotInPast, UniversalSingleDataProcess } from "../../process/dateAndTimeProcess";

export default async function RescheduleLesson(onTextMessage: Message, dbProcess: any, notifbot: Telegraf<Context<Update>>) {
    onTextMessage('IndividualLessonRescheduleFindLesson', async(ctx, user, set, data) => {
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
        if (isDateNoInPast(date[1])){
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

            const srtdActiveLessons = SortSchedule(activeLessons);
  
            for (let i = 0; i < srtdActiveLessons.length; i++){
              const User = await dbProcess.ShowOneUser(srtdActiveLessons[i].idStudent);
              keyboardChoose.push([{ text: (i + 1).toString() }])
              messageToSend += script.indivdual.rescheduleForTeacher(
                i + 1,
                srtdActiveLessons[i].time,
                srtdActiveLessons[i].duration,
                User!.name,
                User!.username,
                User!.number,
                srtdActiveLessons[i].type
              )
            }
  
            if (keyboardChoose?.length){
              await set('teacher_reschedule_lesson_date_of_lesson')(date[1]);
              ctx.reply('оберіть заняття, яке ви хочете перенести:', {
                reply_markup: {
                  one_time_keyboard: true,
                  keyboard: keyboardChoose
                }
              })
    
              await set('state')('IndividualLessonRescheduleRespondLessonAndGetReason');
            }
            else ctx.reply('на жаль або на щастя в цей день у вас немає занять - вкажіть іншу дату');
          }
          else ctx.reply('на жаль або на щастя в цей день у вас немає занять - вкажіть іншу дату');
        }
        else ctx.reply(`на жаль, ми не можемо змінити минуле, але можемо покращити майбутнє\nвведіть іншу дату наприклад, ${DateRecord()}`);
      }
    }
  })

  onTextMessage('IndividualLessonRescheduleRespondLessonAndGetReason', async(ctx, user, set, data) => {
    const lessons = await dbProcess.ShowAllInvdividualLessons();
    const activeLessons = [];

    for (let i = 0; i < lessons.length; i++){
      if (lessons[i].idTeacher === ctx?.chat?.id && lessons[i].date === user['teacher_reschedule_lesson_date_of_lesson']){
        activeLessons.push(lessons[i]);
      }
    }

    const srtdActiveLessons = SortSchedule(activeLessons);

    if (CheckException.BackRoot(data)){
      ctx.reply(`вкажіть дату заняття, яке ви хочете перенести у форматі: ${DateRecord()}`);
      await set('state')('IndividualLessonRescheduleFindLesson');
    }
    else if (!isNaN(parseInt(data.text)) && srtdActiveLessons[parseInt(data.text) - 1]){
      await set('teacher_reschedule_lesson_id_of_lesson')(srtdActiveLessons[parseInt(data.text) - 1]._id.toString());
      ctx.reply('вкажіть причину перенесення заняття:');
      await set('state')('IndividualLessonRescheduleRespondReasonAndGetNewDate');
    }
  })
  
  onTextMessage('IndividualLessonRescheduleRespondReasonAndGetNewDate', async(ctx, user, set, data) => {
    if (CheckException.BackRoot(data)){
      const date = DateProcess((DateProcessToPresentView(user['teacher_reschedule_lesson_date_of_lesson']))[1]),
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

        ctx.reply('оберіть заняття, яке ви хочете перенести:', {
          reply_markup: {
            one_time_keyboard: true,
            keyboard: keyboardChoose
          }
        })

        await set('state')('IndividualLessonRescheduleRespondLessonAndGetReason');
      }
      else ctx.reply('на жаль або на щастя в цей день у вас немає занять - вкажіть іншу дату');
    }
    else if (CheckException.TextException(data)){
      await set('teacher_reschedule_lesson_reason')(data.text);
      ctx.reply(`вкажіть дату на коли перенести заняття у форматі: ${DateRecord()}`);
      await set('state')('IndividualLessonRescheduleRespondDateAndCheckThis');
    }
    else ctx.reply(script.errorException.textGettingError.defaultException);
  })

  onTextMessage('IndividualLessonRescheduleRespondDateAndCheckThis', async(ctx, user, set, data) => {
    if (CheckException.BackRoot(data)){
      ctx.reply('вкажіть причину перенесення заняття:');
      await set('state')('IndividualLessonRescheduleRespondReasonAndGetNewDate')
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
          await set('state')('IndividualLessonRescheduleCheckTimeAndGetDuration');
        }
        else ctx.reply(`Ой, вибачте, ми ще не винахідливі настільки, щоб змінити минуле. Давайте зосередимося на майбутньому!\nвведіть дату за форматом: ${DateRecord()}`);
      }
    }
    else ctx.reply(script.errorException.textGettingError.defaultException);
  })
  
  onTextMessage('IndividualLessonRescheduleCheckTimeAndGetDuration', async(ctx, user, set, data) => {
    if (CheckException.BackRoot(data)){
      ctx.reply(`вкажіть дату на коли перенести заняття у форматі: ${DateRecord()}`);
      await set('state')('IndividualLessonRescheduleRespondDateAndCheckThis');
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
          lesson = (await dbProcess.GetSpecificIndividualLessons([ new ObjectId(user['teacher_reschedule_lesson_id_of_lesson']) ]))[0],
            User = await dbProcess.ShowOneUser(lesson?.idStudent),
            Teacher = await dbProcess.ShowOneUser(lesson?.idTeacher),
            newDate = user['teacher_date_individual_lesson_set'];
  
          let free: string | undefined;
  
          if (lesson?.type === 'trial'){
            free = checkAvailabilityForLesson(time, allLessons[0].date, allLessons, ctx?.chat?.id ?? -1, 'part_2', 60, true, lesson);
          }
          free = checkAvailabilityForLesson(time, allLessons[0].date, allLessons, ctx?.chat?.id ?? -1, 'part_1', undefined, true, lesson);
  
          if (free === 'free'){
            if (lesson?.type === 'trial'){
              const updatedLesson = await dbProcess.EditExistIndividualLesson(
                new ObjectId(user['teacher_reschedule_lesson_id_of_lesson']),
                user['teacher_date_individual_lesson_set'],
                time
              )
        
              ctx.telegram.sendMessage(User!.id,
                script.notification.forStudent.rescheduleTrialLesson(
                  UniversalSingleDataProcess(new Date(lesson!.date), 'day_of_week'),
                  UniversalSingleDataProcess(new Date(lesson!.date), 'day'),
                  UniversalSingleDataProcess(new Date(lesson!.date), 'month'),
                  lesson!.time,
                  UniversalSingleDataProcess(new Date(newDate), 'day_of_week'),
                  UniversalSingleDataProcess(new Date(newDate), 'day'),
                  UniversalSingleDataProcess(new Date(newDate), 'month'),
                  time
                ), {parse_mode: "HTML"}
              )
        
              SendNotification(notifbot, script.notification.forAdmins.rescheduleTrialLesson(
                User!.name,
                User!.username,
                User!.number,
                Teacher!.name,
                UniversalSingleDataProcess(new Date(newDate), 'day'),
                UniversalSingleDataProcess(new Date(newDate), 'day_of_week'),
                UniversalSingleDataProcess(new Date(newDate), 'month'),
                time,
                user['teacher_reschedule_lesson_reason']
              ))
        
              if (updatedLesson){
                if (User){
                  const date = DateProcessToPresentView(user['teacher_date_individual_lesson_set'])
                  ctx.reply(script.indivdual.individualTrialLessonReschduled(
                    User.name,
                    date[1],
                    date[0],
                    time
                  ), {
                    reply_markup: {
                      one_time_keyboard: true,
                      keyboard: [
                        [
                          { text: "Перенести ще одне заняття" }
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
              else ctx.reply(`у користувача ${User!.name} недостатньо хвилин для подібних змін (наразі у нього ${User!.individual_count ?? 0}хв)`);
            }
            else{
              await set('teacher_time_individual_lesson_set')(time);
              ctx.reply('вкажіть, скільки триватиме заняття:', {
                reply_markup: {
                  one_time_keyboard: true,
                  keyboard: keyboards.durationChoose()
                }
              })
      
              await set('state')('IndividualLessonRescheduleSetDurationAndCreate');
            }
          }
          else ctx.reply(`на жаль, на цей час у вас заплановане заняття з ${(await dbProcess.ShowOneUser(parseInt(free!)))!.name}(\n\nвкажіть інший час у форматі: ${Time()}`)
        }
        else ctx.reply(`час не обертається назад, але ми можемо зробити ваші дні світлішими. давайте рухатися вперед разом за форматом ${Time()}!`)
      }
    }
    else ctx.reply(script.errorException.textGettingError.defaultException);
  })

  onTextMessage('IndividualLessonRescheduleSetDurationAndCreate', async(ctx, user, set, data) => {
    if (CheckException.BackRoot(data)){
      ctx.reply(`вкажіть години та хвилини за Києвом 🇺🇦 у форматі: ${Time()}`);
      await set('state')('IndividualLessonRescheduleCheckTimeAndGetDuration');
    }
    else if (data.text === '60хв' || data.text === '90хв' || data.text === '30хв'){
      const lesson = (await dbProcess.GetSpecificIndividualLessons([new ObjectId(user['teacher_reschedule_lesson_id_of_lesson'])]))[0],
        User = await dbProcess.ShowOneUser(parseInt(lesson!.idStudent)),
        Teacher = await dbProcess.ShowOneUser(parseInt(lesson!.idTeacher)),
        newDate = user['teacher_date_individual_lesson_set'],
        allLessons = await dbProcess.ShowAllInvdividualLessons(),
        free = checkAvailabilityForLesson(
          user['teacher_time_individual_lesson_set'],
          user['teacher_date_individual_lesson_set'],
          allLessons, ctx?.chat?.id ?? -1,
          'part_2',
          parseInt(data.text.replace(/хв/g, '').trim()),
          true, lesson
        );

      if (free === 'free'){
        const updatedLesson = await dbProcess.EditExistIndividualLesson(
          new ObjectId(user['teacher_reschedule_lesson_id_of_lesson']),
          user['teacher_date_individual_lesson_set'],
          user['teacher_time_individual_lesson_set'],
          parseInt(data.text.replace(/хв/g, '').trim())
        )
  
        const newUserObject = await dbProcess.ShowOneUser(parseInt(lesson!.idStudent));
  
        if (updatedLesson){
          if (User){
            ctx.telegram.sendMessage(User!.id,
              script.notification.forStudent.rescheduleLesson(
                UniversalSingleDataProcess(new Date(lesson!.date), 'day_of_week'),
                UniversalSingleDataProcess(new Date(lesson!.date), 'day'),
                UniversalSingleDataProcess(new Date(lesson!.date), 'month'),
                lesson!.time,
                UniversalSingleDataProcess(new Date(newDate), 'day_of_week'),
                UniversalSingleDataProcess(new Date(newDate), 'day'),
                UniversalSingleDataProcess(new Date(newDate), 'month'),
                user['teacher_time_individual_lesson_set'],
                newUserObject!.individual_count ?? 0
              ))
      
            SendNotification(notifbot, script.notification.forAdmins.rescheduleLesson(
              User!.name,
              User!.username,
              User!.number,
              Teacher!.name,
              UniversalSingleDataProcess(new Date(newDate), 'day'),
              UniversalSingleDataProcess(new Date(newDate), 'day_of_week'),
              UniversalSingleDataProcess(new Date(newDate), 'month'),
              user['teacher_time_individual_lesson_set'],
              user['teacher_reschedule_lesson_reason'],
              newUserObject!.individual_count
            ))
            const date = DateProcessToPresentView(user['teacher_date_individual_lesson_set'])
            ctx.reply(script.indivdual.individualLessonCreated(
              User.name,
              date[1],
              date[0],
              user['teacher_time_individual_lesson_set'],
              newUserObject!.individual_count ?? 0
            ), {
              reply_markup: {
                one_time_keyboard: true,
                keyboard: [
                  [
                    { text: "Перенести ще одне заняття" }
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
        else ctx.reply(`у користувача ${User!.name} недостатньо хвилин для подібних змін (наразі у нього ${User!.individual_count ?? 0}хв)`, {
          reply_markup: {
            one_time_keyboard: true,
            keyboard: keyboards.durationChoose()
          }
        });
      }
      else{
        ctx.reply(`на жаль, але це заняття вже зайнято з ${(await dbProcess.ShowOneUser(parseInt(free!)))!.name}(\n\nвкажіть інший час у форматі: ${Time()}`);
        await set('state')('IndividualLessonRescheduleCheckTimeAndGetDuration');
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