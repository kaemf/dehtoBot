import { CheckException } from "../../../base/handlers/check";
import DateRecord from "../../../base/handlers/getTime";
import { Message } from "../../../base/main/types";
import script from "../../general/script";
import keyboards from "../../keyboard/keyboards";

export default async function TeacherHandler(onTextMessage: Message, dbProcess: any) {
    onTextMessage('TeacherSchduleHandler', async(ctx, user, set, data) => {
    const userI = await dbProcess.ShowOneUser(ctx?.chat?.id ?? -1);
    if (CheckException.BackRoot(data)){
      ctx.reply(script.indivdual.entire(userI!.role), {
        reply_markup: {
          one_time_keyboard: true,
          keyboard: keyboards.indiviualMenu(userI!.role)
        }
      })

      await set('state')('IndividualHandler');
    }
    else{
      switch(data.text){
        case "Запланувати заняття":
          const teachersStudents = await dbProcess.ShowOneUser(ctx?.chat?.id ?? -1)
          ?
          (await dbProcess.ShowOneUser(ctx?.chat?.id ?? -1))?.registered_students : false;
          if (teachersStudents){
            const studentsKeyboard = [];
            for (let i = 0; i < teachersStudents.length; i++){
              studentsKeyboard.push([{ text: (await dbProcess.ShowOneUser(teachersStudents[i]))!.name }]);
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
          break;

        case "Перенести заняття":
          ctx.reply(`вкажіть дату заняття, яке ви хочете перенести у форматі: ${DateRecord()}`);
          await set('state')('IndividualLessonRescheduleFindLesson');
          break;

        case "Видалити заняття":
          ctx.reply(`вкажіть дату заняття, яке ви хочете видалити у форматі: ${DateRecord()}`);
          await set('state')('IndividualLessonDeleteLessonFindLesson');
          break;

        case "Запланувати пробне заняття":
          const keyboardTrials = [];
          const trialStudents = (await dbProcess.ShowOneUser(ctx?.chat?.id ?? -1))!.trial_students,
            allLessons = await dbProcess.ShowAllInvdividualLessons();

          if (trialStudents?.length){
            for (let i = 0; i < trialStudents.length; i++){
              let alreadyHaveLesson = false;
              for (let j = 0; j < allLessons.length; j++){
                if (allLessons[j].type === 'trial' && allLessons[j].idStudent === trialStudents[i]){
                  alreadyHaveLesson = true;
                  break;
                }
              }
              if (!alreadyHaveLesson) keyboardTrials.push([{ text: (await dbProcess.ShowOneUser(trialStudents[i]))!.name } ]);
            }

            if (keyboardTrials.length){
              ctx.reply('оберіть студента, з яким потрібно запланувати пробне заняття:', {
                reply_markup: {
                  one_time_keyboard: true,
                  keyboard: keyboardTrials
                }
              })
    
              await set('state')('IndividualLessonsTrialLessonRespondStudent');
            }
            else ctx.reply('на данний момент ви не маєте студентів для запланування пробних занять', {
              reply_markup: {
                one_time_keyboard: true,
                keyboard: keyboards.myScheduleTeacher()
              }
            })
          }
          else ctx.reply('на данний момент ви не маєте студентів для проведення пробних занять', {
            reply_markup: {
              one_time_keyboard: true,
              keyboard: keyboards.myScheduleTeacher()
            }
          });
          break;

        default:
          ctx.reply(script.errorException.chooseButtonError, {
            reply_markup: {
              one_time_keyboard: true,
              keyboard: keyboards.myScheduleTeacher()
            }
          })
          break;
      }
    }
  })
}