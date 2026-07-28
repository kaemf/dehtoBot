import { Context, Markup, Telegraf } from "telegraf";
import { Update } from "telegraf/typings/core/types/typegram";
import keyboards from "../keyboard/keyboards";
import { devChat } from "../general/chats";
import script from "../general/script";
import DateRecord from "../../base/handlers/getTime";
import { ObjectId } from "mongodb";
import { liveKeyboard } from "../keyboard/livekeyboard";
import { inlineAcceptOncePayment, inlineApprovePayment, inlinePay } from "../keyboard/paymentButtons";
import { SendNotification } from "../notifications/notificationProcess";
import Monobank from "../../base/payment/mono";

export default async function Actions(bot: Telegraf<Context<Update>>, dbProcess: any, db: any, notifbot: Telegraf<Context<Update>>) {
    bot.action(/^goToDetaskCheck:(\d+)$/, async (ctx) => {
        const student = await dbProcess.ShowOneUser(parseInt(ctx.match[1])),
            teacher = await dbProcess.ShowOneUser(ctx?.chat?.id ?? -1),
            teacherTasks = teacher ? teacher.set_detasks : false,
            teacherRegisterStudents = teacher ? teacher.registered_students : false;
          let teacherHaveThisTask = false;
    
          for (let i = 0; i < teacherTasks.length; i++){
            if (teacherTasks[i].toString() === student?.detask?.toString()){
              teacherHaveThisTask = true;
              break;
            }
          }
    
          if (student && teacherTasks && teacherRegisterStudents.includes(student.id)){
            const answer = await dbProcess.GetStudentAnswerForDeTask(student.id),
              task = await dbProcess.GetDeTaskForStudent(student.detask);
            await ctx.reply(`супер!\n👉 завдання, яке було дано студентові:`);
            
            if (task){
              if (task.content){
                const content = task.content;
                for (let i = 0; i < content.length; i++){
                  await ctx.reply(content[i]);
                }
              }
              if (task.files && task.typeOfFiles){
                const files = task.files,
                  idAddress = ctx?.chat?.id ?? -1;
                for (let i = 0; i < files.length; i++){
                  switch (task.typeOfFiles[i]) {
                    case "file":
                      const file = files[i].split(';');
                      await ctx.telegram.sendDocument(idAddress, file[0], {caption: file[1] ? file[1] : ''});
                      break;
    
                    case "photo":
                      const photo = files[i].split(';');
                      await ctx.telegram.sendPhoto(idAddress, photo[0], {caption: photo[1] ? photo[1] : ''});
                      break;
    
                    case "audio":
                      await ctx.telegram.sendAudio(idAddress, files[i]);
                      break;
    
                    case "location":
                      const loc = files[i].split(';');
                      await ctx.telegram.sendLocation(idAddress, loc[0], loc[1]);
                      break;
    
                    case "video_circle":
                      await ctx.telegram.sendVideoNote(idAddress, files[i]);
                      break;
    
                    case "voice":
                      await ctx.telegram.sendVoice(idAddress, files[i]);
                      break;
    
                    case "contact":
                      const phone = files[i].split(';');
                      await ctx.telegram.sendContact(idAddress, phone[0], phone[1]);
                      break;
    
                    case "sticker":
                      await ctx.telegram.sendSticker(idAddress, files[i]);
                      break;
    
                    case "video":
                      const video = files[i].split(';');
                      await ctx.telegram.sendVideo(idAddress, video[0], {caption: video[1] ? video[1] : ''});
                      break;
    
                    default:
                      ctx.reply('нам прикро, але надісланий вами тип файлу наразі не підтримується, вибачте за труднощі...');
    
                  }
                }
              }
            }
    
            await db.set(ctx?.chat?.id ?? -1)('tmp_userid_detask')(student.id);
    
            if (student.detask){
              if (teacherHaveThisTask){
                console.log(answer[0])
                if (answer[0] !== 'no_answer_available'){
                  await ctx.reply('✅ виконане завдання:');
                  new Promise(resolve => setTimeout(() => resolve, 2000));
                  if (answer){
                    if (answer[0]){
                      const content = answer[0];
                      for (let i = 0; i < content.length; i++){
                        await ctx.reply(content[i]);
                      }
                    }
                    if (answer[1] && answer[2]){
                      const files = answer[1],
                        idAddress = ctx?.chat?.id ?? -1;
                      for (let i = 0; i < files.length; i++){
                        switch (answer[2][i]) {
                          case "file":
                            const file = files[i].split(';');
                            await ctx.telegram.sendDocument(idAddress, file[0], {caption: file[1] ? file[1] : ''});
                            break;
          
                          case "photo":
                            const photo = files[i].split(';');
                            await ctx.telegram.sendPhoto(idAddress, photo[0], {caption: photo[1] ? photo[1] : ''});
                            break;
          
                          case "audio":
                            await ctx.telegram.sendAudio(idAddress, files[i]);
                            break;
          
                          case "location":
                            const loc = files[i].split(';');
                            await ctx.telegram.sendLocation(idAddress, loc[0], loc[1]);
                            break;
          
                          case "video_circle":
                            await ctx.telegram.sendVideoNote(idAddress, files[i]);
                            break;
          
                          case "voice":
                            await ctx.telegram.sendVoice(idAddress, files[i]);
                            break;
          
                          case "contact":
                            const phone = files[i].split(';');
                            await ctx.telegram.sendContact(idAddress, phone[0], phone[1]);
                            break;
    
                          case "sticker":
                            await ctx.telegram.sendSticker(idAddress, files[i]);
                            break;
    
                          case "video":
                            const video = files[i].split(';');
                            await ctx.telegram.sendVideo(idAddress, video[0], {caption: video[1] ? video[1] : ''});
                            break;
          
                          default:
                            ctx.reply('нам прикро, але надісланий студентом тип файлу наразі не підтримується, вибачте за труднощі...');
                            break;
          
                        }
                      }
                    }
                    await ctx.reply('всі відповіді студента :)', {
                      reply_markup: {
                        one_time_keyboard: true,
                        keyboard: keyboards.deTaskMenu('have_task')
                      }
                    });
    
                    await db.set(ctx?.chat?.id ?? -1)('state')('EndTeacherDeTaskHandler');
                  }
                }
                else{
                  await db.set(ctx?.chat?.id ?? -1)('detask_tmp_endkeyboard')('have_task');
                  ctx.reply('на жаль, студент ще не дав відповіді на ваше завдання :(', {
                    reply_markup: {
                      one_time_keyboard: true,
                      keyboard: keyboards.deTaskMenu('have_task')
                    }
                  });
                  await db.set(ctx?.chat?.id ?? -1)('state')('EndTeacherDeTaskHandler');
                }
                return ctx.answerCbQuery(`Завантажено всі доступні відповіді`);
              }
              else{
                ctx.reply('вибачте, але схоже виникла помилка, ви не давали цьому студенту деЗавдання...', {
                  reply_markup: {
                    one_time_keyboard: true,
                    keyboard: keyboards.toMenu()
                  }
                });
                ctx.telegram.sendMessage(devChat, `ERROR:\n\nTeacher ${await db.get(ctx?.chat?.id ?? -1)('name')} (id: ${ctx?.chat?.id ?? -1}, tg: @${await db.get(ctx?.chat?.id ?? -1)('username')}) has a student who did not give the assignment\n\nвибачте, але ви не давали цьому студенту деЗавдання...`);
                await db.set(ctx?.chat?.id ?? -1)('state')('EndRootManager');
                return ctx.answerCbQuery(`Помилка, доповідаю в підтримку`);
              }
            }
            else{
              await db.set(ctx?.chat?.id ?? -1)('detask_tmp_endkeyboard')('not_have_task');
              ctx.reply('перепрошуємо, але схоже виникла помилка, студент не має деЗавдання, але ви можете виправити це ;)', {
                reply_markup: {
                  one_time_keyboard: true,
                  keyboard: keyboards.deTaskMenu('not_have_task')
                }
              })
    
              await db.set(ctx?.chat?.id ?? -1)('state')('EndTeacherDeTaskHandler');
              return ctx.answerCbQuery(`Помилка, студент не має деЗавдання`);
            }
          }
          else{
            ctx.reply('вибачте, але схоже виникла помилка, у вас немає цього студента або ви просто не давали йому завдання.\n\nякщо ви давали йому деЗавдання, то наразі воно не є активним');
            return ctx.answerCbQuery(`Єрор :()`);
          }
      })
    
      bot.action(/^goToDetaskSolution:(\d+)$/, async (ctx) => {
        const userData = await dbProcess.ShowOneUser(parseInt(ctx.match[1])),
            actualTask = userData ? userData.detask : false;
    
          if (actualTask){
            const task = await dbProcess.GetDeTaskForStudent(actualTask);
            await ctx.reply(`😏 ${await db.get(userData!.id)('name')}, ваше актуальне завдання:`);
            
            if (task){
              if (task.content){
                const content = task.content;
                for (let i = 0; i < content.length; i++){
                  await ctx.reply(content[i]);
                }
              }
              if (task.files && task.typeOfFiles){
                const files = task.files,
                  idAddress = ctx?.chat?.id ?? -1;
                for (let i = 0; i < files.length; i++){
                  switch (task.typeOfFiles[i]) {
                    case "file":
                      const file = files[i].split(';');
                      await ctx.telegram.sendDocument(idAddress, file[0], {caption: file[1] ? file[1] : ''});
                      break;
    
                    case "photo":
                      const photo = files[i].split(';');
                      await ctx.telegram.sendPhoto(idAddress, photo[0], {caption: photo[1] ? photo[1] : ''});
                      break;
    
                    case "audio":
                      await ctx.telegram.sendAudio(idAddress, files[i]);
                      break;
    
                    case "location":
                      const loc = files[i].split(';');
                      await ctx.telegram.sendLocation(idAddress, loc[0], loc[1]);
                      break;
    
                    case "video_circle":
                      await ctx.telegram.sendVideoNote(idAddress, files[i]);
                      break;
    
                    case "voice":
                      await ctx.telegram.sendVoice(idAddress, files[i]);
                      break;
    
                    case "contact":
                      const phone = files[i].split(';');
                      await ctx.telegram.sendContact(idAddress, phone[0], phone[1]);
                      break;
    
                    case "sticker":
                      await ctx.telegram.sendSticker(idAddress, files[i]);
                      break;
    
                    case "video":
                      const video = files[i].split(';');
                      await ctx.telegram.sendVideo(idAddress, video[0], {caption: video[1] ? video[1] : ''});
                      break;
    
                    default:
                      ctx.reply('нам прикро, але надісланий викладачем тип файлу наразі не підтримується, вибачте за труднощі...');
    
                  }
                }
              }
              await ctx.reply('*можна надсилати текстові повідомлення та усі види файлів (фото, відео, кружечки, войси і тд)');
              await db.set(userData!.id)('state')('RespondStudentDeTaskHandler');
              return ctx.answerCbQuery(`Завдання успішно завантажені`);
            }
          }
          else{
            ctx.reply('вибачте, але у вас немає активних деЗавдань :(');
            return ctx.answerCbQuery(`Помилка, завдань не знайдено.`);
          }
      })
    
      bot.action(/^scheduleTrialLessonTeacher:(\d+),(.+)$/, async (ctx) => {
        const User = await dbProcess.FindUser(ctx.match[2]);
    
        if (User){
          await db.set(parseInt(ctx.match[1]))('teacher_individual_trial_lesson_user_id')(User.id);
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
          await db.set(parseInt(ctx.match[1]))('state')('IndividualLessonsTrialLessonRespondDate');
          return ctx.answerCbQuery(`Ви прийняли цього користувача.`);
        }
        else{
          ctx.reply('помилка :( користувача не знайдено');
          return ctx.answerCbQuery(`Помилка :(`);
        }
      });
    

      // Accept Support Button Handler
      bot.action(/^acceptSupport:(\d+),(.+)$/, async (ctx) => {
        const id = Number.parseInt(ctx.match[1]),
          object = ctx.match[2],
          [ messages, chats ] = await dbProcess.GetMessageIDsLiveSupport(new ObjectId(object)),
          serviceCare = await dbProcess.GetServiceCareObject(new ObjectId(object));
        let operator: string | undefined = '';
    
        try {
          for(let n = 0; n < messages.length; n++){
            if (messages[n] === ctx.callbackQuery.message?.message_id){
              await ctx.editMessageReplyMarkup(Markup.inlineKeyboard(liveKeyboard(id, 'accepted', ctx.match[2])).reply_markup);
              operator = await db.get(chats[n])('name');
              await db.set(id)('activeHelperLiveSupport')(chats[n]);
              await db.set(id)('userObjectCloseLiveSupport')(object);
              await db.set(chats[n])('operatorObjectCloseLiveSupport')(object);
              await db.set(chats[n])('activeUserLiveSupport')(id.toString());
              await db.set(chats[n])('state')('OperatorLiveSupportHandler');
              await db.set(id)('state')('UserLiveSupportHandler');
              await dbProcess.ChangeAvaibiltyForOperator(chats[n], false);
              await db.set(chats[n])('temp_thanks_care_message')('');
            }
            else await ctx.telegram.editMessageReplyMarkup(chats[n], messages[n], undefined, Markup.inlineKeyboard(liveKeyboard(id, 'busy', ctx.match[2])).reply_markup)
          }
          const userObject = await dbProcess.ShowOneUser(id);
          ctx.telegram.sendMessage(id, `вітаємо, ${userObject!.name}! я - ${operator}, служба турботи dehto 💪`, {
            reply_markup: {
              one_time_keyboard: true,
              keyboard: keyboards.liveSupportProbablyCancel()
            }
          });
          await ctx.reply('ви успішно прийняли запит користувача, можете працювати', {
            reply_markup: {
              one_time_keyboard: true,
              keyboard: keyboards.liveSupportProbablyCancel()
            }
          })
    
          if (serviceCare?.question?.length){
            for (let u = 0; u < serviceCare?.question?.length; u++){
              await ctx.reply(serviceCare?.question[u], {
                reply_markup: {
                  one_time_keyboard: true,
                  keyboard: keyboards.liveSupportProbablyCancel()
                }
              })
            }
          }
          if (serviceCare?.questionsType?.length){
            const files = serviceCare.questionsFiles,
              idAddress = ctx?.chat?.id ?? -1;
            for (let u = 0; u < serviceCare.questionsType.length; u++){
              switch (serviceCare.questionsType[u]) {
                case "file":
                  const file = files[u].split(';');
                  await ctx.telegram.sendDocument(idAddress, file[0], {caption: file[1] ? file[1] : ''});
                  break;
    
                case "photo":
                  const photo = files[u].split(';');
                  await ctx.telegram.sendPhoto(idAddress, photo[0], {caption: photo[1] ? photo[1] : ''});
                  break;
    
                case "audio":
                  await ctx.telegram.sendAudio(idAddress, files[u]);
                  break;
    
                case "location":
                  const loc = files[u].split(';');
                  await ctx.telegram.sendLocation(idAddress, loc[0], loc[1]);
                  break;
    
                case "video_circle":
                  await ctx.telegram.sendVideoNote(idAddress, files[u]);
                  break;
    
                case "voice":
                  await ctx.telegram.sendVoice(idAddress, files[u]);
                  break;
    
                case "contact":
                  const phone = files[u].split(';');
                  await ctx.telegram.sendContact(idAddress, phone[0], phone[1]);
                  break;
    
                case "sticker":
                  await ctx.telegram.sendSticker(idAddress, files[u]);
                  break;
    
                case "video":
                  const video = files[u].split(';');
                  await ctx.telegram.sendVideo(idAddress, video[0], {caption: video[1] ? video[1] : ''});
                  break;
    
                default:
                  ctx.reply('нам прикро, але надісланий викладачем тип файлу наразі не підтримується, вибачте за труднощі...');
    
              }
            }
          }
          return ctx.answerCbQuery(`Ви успішно взяли замовлення`);
        } catch (e) {
          console.log(e);
          return ctx.answerCbQuery(`Помилка :(`);
        }
      });
    
      bot.action(/^acceptedCheck$/, (ctx) => {
        return ctx.answerCbQuery(`Ви вже прийняли цього користувача.`);
      });
    
      bot.action(/^busyCheck$/, (ctx) => {
        return ctx.answerCbQuery(`Цього користувача прийняв ішний оператор.`);
      });
    
      bot.action(/^declinedCheck$/, (ctx) => {
        return ctx.answerCbQuery(`Канал вже закритий, не актуально.`);
      });
    
      bot.action(/^errorCheck$/, (ctx) => {
        return ctx.answerCbQuery(`Помилка, повідомте підтримку.`);
      });
    
      // Payment Main Bot Function Action
      bot.action(/^approvePayment:(\d+)$/, async (ctx) => {
        const id = Number.parseInt(ctx.match[1]);
    
        try {
          // set up payment status "paid"
          await db.set(id)('paymentStatus')('paid');
          const newInlineKeyboardButtons = inlineApprovePayment(id, 'paid'),
            newInlineKeyboardMarkup = Markup.inlineKeyboard(newInlineKeyboardButtons).reply_markup;
          await ctx.editMessageReplyMarkup(newInlineKeyboardMarkup);
    
        } catch (e) {
          console.log(e);
        }
    
        return ctx.answerCbQuery(`Встановлений статус "ОПЛАЧЕНО" для користувача: ${id}`);
      });
    
      // bot.action(/^rejectPayment:(\d+)$/, async (ctx) => {
      //   const id = Number.parseInt(ctx.match[1]);
    
      //   try {
      //     // set up payment status "no paid"
      //     await db.set(id)('paymentStatus')('nopaid');
      //     const newInlineKeyboardButtons = inlineApprovePayment(id, 'nopaid'),
      //       newInlineKeyboardMarkup = Markup.inlineKeyboard(newInlineKeyboardButtons).reply_markup;
      //     await ctx.editMessageReplyMarkup(newInlineKeyboardMarkup);
    
      //   } catch (e) {
      //     console.log(e);
      //   }
    
      //   return ctx.answerCbQuery(`Встановлений статус "НЕ ОПЛАЧЕНО" для користувача: ${id}`);
      // });
    
      // bot.action(/^resetPaymentStatus:(\d+)$/, async (ctx) => {
      //   const id = Number.parseInt(ctx.match[1]);
    
      //   try {
      //     // set up payment status "unknown"
      //     await db.set(id)('paymentStatus')('unknown');
      //     const newInlineKeyboardButtons = inlineApprovePayment(id, 'unknown'),
      //       newInlineKeyboardMarkup = Markup.inlineKeyboard(newInlineKeyboardButtons).reply_markup;
      //     await ctx.editMessageReplyMarkup(newInlineKeyboardMarkup);
    
      //   } catch (e) {
      //     console.log(e);
      //   }
    
      //   return ctx.answerCbQuery(`Встановлений статус "НЕ ВИЗНАЧЕНИЙ" для користувача: ${id}`);
      // });
    
      // bot.action(/^paidCheck:(\d+)$/, (ctx) => {
      //   const id = Number.parseInt(ctx.match[1]);
      //   return ctx.answerCbQuery(`Користувач: ${id}, стан: ОПЛАЧЕНО`);
      // });
    
      // bot.action(/^nopaidCheck:(\d+)$/, (ctx) => {
      //   const id = Number.parseInt(ctx.match[1]);
      //   return ctx.answerCbQuery(`Користувач: ${id}, стан: НЕ ОПЛАЧЕНО`);
      // });
    
      // Club Once lesson payment action
      bot.action(/^acceptPayment:(\d+),(.+),(.+)$/, async (ctx) => {
        const idUser = Number.parseInt(ctx.match[1]),
          idClub = await dbProcess.ShowData(new ObjectId(ctx.match[2])),
          users = await dbProcess.ShowAllUsers();
    
        const currentAvailableCount = idClub!.count - 1
    
        await dbProcess.WriteNewClubToUser(idUser, idClub!._id)
        await dbProcess.ChangeKeyData(idClub!, 'count', currentAvailableCount, true);
        await dbProcess.SwitchToCompletTrialLesson(idUser, 'true');
    
        let recordedUsers = '';
    
        for (let i = 0; i < users.length; i++){
          if (await dbProcess.HasThisClubUser(users[i].id, idClub!._id)){
            recordedUsers += `- ${users[i].name} (@${users[i].username})\n📲${users[i].number}\n\n`;
          }
        }
    
        //Send Message To Teacher
        await ctx.telegram.sendMessage(idClub!.teacher_id, script.speakingClub.report.reportToTeacherNewOrder(idClub!.title, idClub!.teacher, 
          dbProcess.getDateClub(new Date(idClub!.date)), idClub!.time, currentAvailableCount, recordedUsers));
    
        await ctx.telegram.sendMessage(idUser, script.speakingClub.report.acceptedTrialLesson((await db.get(idUser)('name'))!.toString(), dbProcess.getDateClub(new Date(idClub!.date)), idClub!.time, idClub!.link));
    
        await ctx.telegram.sendDocument(idUser, idClub!.documentation, {
          caption: `ось файл із лексикою, яка допоможе вам на шпрах-клубі ;)`
        });
    
        await db.set(idUser)('SC_TrialLessonComplet_active')('true');
        ctx.answerCbQuery(`Запис даних в таблицю`);
        // await sheets.appendLessonToUser(idUser, currentUser!.name, currentUser!.number, 
        //   currentUser!.username, currentUser!.email, dateRecord, idClub!.title, idClub!.teacher);
    
        try {
          // set up payment status "paid"
          await db.set(idUser)('paymentStatusTrialLesson')('paid');
          const newInlineKeyboardButtons = inlineAcceptOncePayment(idUser, ctx.match[2], 'paid', 'date_in_db'),
            newInlineKeyboardMarkup = Markup.inlineKeyboard(newInlineKeyboardButtons).reply_markup;
          await ctx.editMessageReplyMarkup(newInlineKeyboardMarkup);
    
        } catch (e) {
          console.log(e);
        }
    
        ctx.answerCbQuery(`Користувач: ${idUser}, Клуб: ${idClub!.title}`);
      })
    
      bot.action(/^acceptPaymentWO:(\d+),(.+)$/, async (ctx) => {
        const idUser = Number.parseInt(ctx.match[1]),
          //dateRecord = ctx.match[2],
          currentUser = await dbProcess.ShowOneUser(idUser);
    
        await dbProcess.SwitchToCompletTrialLesson(idUser, 'true');
        await dbProcess.ChangeCountUser(currentUser!._id, currentUser!.count + 1);
        await ctx.telegram.sendMessage(idUser, script.speakingClub.thanksType.typeOnce(currentUser!.name));
    
        await db.set(idUser)('SC_TrialLessonComplet_active')('true');
        ctx.answerCbQuery(`Запис даних в таблицю`);
    
        try {
          // set up payment status "paid"
          await db.set(idUser)('paymentStatusTrialLesson')('paid');
          const newInlineKeyboardButtons = inlineAcceptOncePayment(idUser, ctx.match[2], 'paid', 'date_in_db'),
            newInlineKeyboardMarkup = Markup.inlineKeyboard(newInlineKeyboardButtons).reply_markup;
          await ctx.editMessageReplyMarkup(newInlineKeyboardMarkup);
    
        } catch (e) {
          console.log(e);
        }
    
        ctx.answerCbQuery(`Користувач: ${currentUser!.name}, ПІДТВЕРДЖЕНО`);
      })
    
      bot.action(/^declinePaymentWO:(\d+),(.+)$/, async (ctx) => {
        const idUser = Number.parseInt(ctx.match[1]);
    
        await ctx.telegram.sendMessage(idUser, `вибачте, ${await db.get(idUser)('name')}, але на жаль ваша оплата не успішна.\nповторіть будь ласка змовлення`);
    
        try {
          // set up payment status "nopaid"
          await db.set(idUser)('paymentStatusTrialLesson')('nopaid');
          const newInlineKeyboardButtons = inlineAcceptOncePayment(idUser, ctx.match[2], 'nopaid', 'date_in_db'),
            newInlineKeyboardMarkup = Markup.inlineKeyboard(newInlineKeyboardButtons).reply_markup;
          await ctx.editMessageReplyMarkup(newInlineKeyboardMarkup);
    
        } catch (e) {
          console.log(e);
        }
    
        return ctx.answerCbQuery(`Користувач: ${idUser}, ВІДМІНА`);
      })
    
      bot.action(/^declinePayment:(\d+),(.+),(.+)$/, async (ctx) => {
        const idUser = Number.parseInt(ctx.match[1]);
        const idClub = await dbProcess.ShowData(new ObjectId(ctx.match[2]));
    
        await ctx.telegram.sendMessage(idUser, `вибачте, ${await db.get(idUser)('name')}, але на жаль ваша оплата не успішна.\nповторіть будь ласка змовлення`);
    
        try {
          // set up payment status "nopaid"
          await db.set(idUser)('paymentStatusTrialLesson')('nopaid');
          const newInlineKeyboardButtons = inlineAcceptOncePayment(idUser, ctx.match[2], 'nopaid', 'date_in_db'),
            newInlineKeyboardMarkup = Markup.inlineKeyboard(newInlineKeyboardButtons).reply_markup;
          await ctx.editMessageReplyMarkup(newInlineKeyboardMarkup);
    
        } catch (e) {
          console.log(e);
        }
    
        return ctx.answerCbQuery(`Користувач: ${idUser}, Клуб: ${idClub!.title}`);
      })
    
      bot.action(/^paidCheckT:(\d+)$/, async (ctx) => {
        const idUser = Number.parseInt(ctx.match[1]);
        return ctx.answerCbQuery(`Користувач: ${await db.get(idUser)('name')}, стан: ОПЛАЧЕНО`);
      });
    
      bot.action(/^nopaidCheckT:(\d+)$/, async (ctx) => {
        const idUser = Number.parseInt(ctx.match[1]);
        return ctx.answerCbQuery(`Користувач: ${await db.get(idUser)('name')}, стан: НЕ ОПЛАЧЕНО`);
      });
    
      // Club Packet Payment
      bot.action(/^acceptPaymentP:(\d+),(.+)$/, async (ctx) => {
        const idUser = Number.parseInt(ctx.match[1]),
          packetName = ctx.match[2] === 's' ? 'Шпрах-Клуб' : 'Шпрах-Клуб+PLUS',
          currentUser = await dbProcess.ShowOneUser(idUser);
    
        await dbProcess.ChangeCountUser(currentUser!._id, currentUser!.count + 5);
        await ctx.telegram.sendMessage(idUser, script.speakingClub.report.acceptedPacketPayment((await db.get(idUser)('name'))!.toString(), packetName));
        await db.set(idUser)('SC_TrialLessonComplet_active')('true');
        ctx.answerCbQuery(`Запис даних в таблицю.`);
        // await sheets.changeAvaibleLessonStatus(idUser, true);
    
        try {
          // set up payment status "paid"
          await db.set(idUser)('paymentStatusTrialLesson')('paid');
          const newInlineKeyboardButtons = inlineAcceptOncePayment(idUser, ctx.match[2], 'paid', 'date_in_db'),
            newInlineKeyboardMarkup = Markup.inlineKeyboard(newInlineKeyboardButtons).reply_markup;
          await ctx.editMessageReplyMarkup(newInlineKeyboardMarkup);
    
        } catch (e) {
          console.log(e);
        }
    
        ctx.answerCbQuery(`Користувач: ${idUser}, Пакет: ${packetName}`);
      })
    
      bot.action(/^declinePaymentP:(\d+),(.+)$/, async (ctx) => {
        const idUser = Number.parseInt(ctx.match[1]);
        const packetName = ctx.match[2] === 's' ? 'Шпрах-Клуб' : 'Шпрах-Клуб+PLUS';
    
        await ctx.telegram.sendMessage(idUser, `вибачте, ${await db.get(idUser)('name')}, але на жаль ваша оплата не успішна.\nповторіть будь ласка змовлення`);
    
        try {
          // set up payment status "nopaid"
          await db.set(idUser)('paymentStatusTrialLesson')('nopaid');
          const newInlineKeyboardButtons = inlineAcceptOncePayment(idUser, ctx.match[2], 'nopaid', 'date_in_db'),
            newInlineKeyboardMarkup = Markup.inlineKeyboard(newInlineKeyboardButtons).reply_markup;
          await ctx.editMessageReplyMarkup(newInlineKeyboardMarkup);
    
        } catch (e) {
          console.log(e);
        }
    
        return ctx.answerCbQuery(`Користувач: ${idUser}, Пакет: ${packetName}`);
      })
    
      // Club PacketAndClub Payment
      bot.action(/^acceptPaymentCP:(\d+),(.+),(.+),(.+)$/, async (ctx) => {
        const idUser = Number.parseInt(ctx.match[1]),
          idClub = await dbProcess.ShowData(new ObjectId(ctx.match[2])),
          packetName = ctx.match[3] === 's' ? 'Шпрах-Клуб' : 'Шпрах-Клуб+PLUS',
          dateRecord = ctx.match[4],
          users = await dbProcess.ShowAllUsers(),
          currentUser = await dbProcess.ShowOneUser(idUser);
        let recordedUsers = '';
    
        await dbProcess.ChangeCountUser(currentUser!._id, currentUser!.count + 4);
        await dbProcess.WriteNewClubToUser(idUser, idClub!._id)
        await dbProcess.ChangeKeyData(idClub!, 'count', idClub!.count - 1, true);
        await dbProcess.SwitchToCompletTrialLesson(idUser, 'true');
    
        for (let i = 0; i < users.length; i++){
          if (await dbProcess.HasThisClubUser(users[i].id, new ObjectId(ctx.match[2]))){
            recordedUsers += `- ${users[i].name} (@${users[i].username})\n📲${users[i].number}\n\n`;
          }
        }
    
        //Send Message To Teacher
        await ctx.telegram.sendMessage(idClub!.teacher_id, script.speakingClub.report.reportToTeacherNewOrder(
          idClub!.title, idClub!.teacher, 
          dbProcess.getDateClub(new Date(idClub!.date)), 
          idClub!.time, 
          idClub!.count - 1, 
          recordedUsers
        ));
    
        await ctx.telegram.sendMessage(idUser, script.speakingClub.report.acceptedPacketAndClubPayment((await db.get(idUser)('name'))!.toString(), dbProcess.getDateClub(new Date(idClub!.date)), idClub!.time, idClub!.link, packetName));
    
        await ctx.telegram.sendDocument(idUser, idClub!.documentation, {
          caption: `ось файл із лексикою, яка допоможе вам на шпрах-клубі ;)`
        });
        await db.set(idUser)('SC_TrialLessonComplet_active')('true');
    
        ctx.answerCbQuery(`Запис даних в таблицю`);
        // await sheets.changeAvaibleLessonStatus(idUser, true);
        // await sheets.appendLessonToUser(idUser, currentUser!.name, currentUser!.number, currentUser!.username, currentUser!.email !== undefined ? currentUser!.email : 'пошта відсутня', dateRecord, idClub!.title, idClub!.teacher);
    
        try {
          // set up payment status "paid"
          await db.set(idUser)('paymentStatusTrialLesson')('paid');
          const newInlineKeyboardButtons = inlineAcceptOncePayment(idUser, ctx.match[2], 'paid', 'date_in_db'),
            newInlineKeyboardMarkup = Markup.inlineKeyboard(newInlineKeyboardButtons).reply_markup;
          await ctx.editMessageReplyMarkup(newInlineKeyboardMarkup);
    
        } catch (e) {
          console.log(e);
        }
    
        ctx.answerCbQuery(`Користувач: ${idUser}, Клуб: ${idClub!.title}, Пакет: ${packetName}`);
      })
    
      bot.action(/^declinePaymentCP:(\d+),(.+),(.+)$/, async (ctx) => {
        const idUser = Number.parseInt(ctx.match[1]);
        const idClub = await dbProcess.ShowData(new ObjectId(ctx.match[2]));
        const packetName = ctx.match[3] === 's' ? 'Шпрах-Клуб' : 'Шпрах-Клуб+PLUS';
    
        await ctx.telegram.sendMessage(idUser, `вибачте, ${await db.get(idUser)('name')}, але на жаль ваша оплата не успішна.\nповторіть будь ласка змовлення`);
    
        try {
          // set up payment status "nopaid"
          await db.set(idUser)('paymentStatusTrialLesson')('nopaid');
          const newInlineKeyboardButtons = inlineAcceptOncePayment(idUser, ctx.match[2], 'nopaid', 'date_in_db'),
            newInlineKeyboardMarkup = Markup.inlineKeyboard(newInlineKeyboardButtons).reply_markup;
          await ctx.editMessageReplyMarkup(newInlineKeyboardMarkup);
    
        } catch (e) {
          console.log(e);
        }
    
        return ctx.answerCbQuery(`Користувач: ${idUser}, Клуб: ${idClub!.title}, Пакет: ${packetName}`);
      })
    
      // I want to join the new club
      bot.action(/^acceptEventAnnouncementClub:(\d+),(.+)$/, async (ctx) => {
        const idUser = Number.parseInt(ctx.match[1]),
          idClub = await dbProcess.ShowData(new ObjectId(ctx.match[2])),
          currentUser = await dbProcess.ShowOneUser(idUser),
          users = await dbProcess.ShowAllUsers(),
          notEnoughLessons = {
            name : await db.get(idUser)('name') === undefined ? '' : await db.get(idUser)('name'),
            username : await db.get(idUser)('username') === undefined ? '' : await db.get(idUser)('username'),
            number : await db.get(idUser)('phone_number') === undefined ? '' : await db.get(idUser)('phone_number'),
            typeClub : await db.get(idUser)('club-typeclub') === undefined ? '' : await db.get(idUser)('club-typeclub')
          }
    
        let recordedUsers = '';
    
        if (currentUser!.count > 0){
          if (!await dbProcess.HasThisClubUser(ctx?.chat?.id ?? -1, idClub!._id)){
            await dbProcess.ChangeCountUser(currentUser!._id, currentUser!.count - 1);
            await dbProcess.ChangeKeyData(idClub!, 'count', idClub!.count - 1, true);
            await dbProcess.WriteNewClubToUser(ctx?.chat?.id ?? -1, idClub!._id);
    
            for(let i = 0; i < users.length; i++){
              if (await dbProcess.HasThisClubUser(users[i].id, idClub!._id)){
                recordedUsers += `- ${users[i].name} (@${users[i].username})\n📲${users[i].number}\n\n`;
              }
            }
        
            //Send Message To Teacher
            await ctx.telegram.sendMessage(idClub!.teacher_id, script.speakingClub.report.reportToTeacherNewOrder(idClub!.title, idClub!.teacher, 
              dbProcess.getDateClub(new Date(idClub!.date)), idClub!.time, idClub!.count - 1, recordedUsers));
            
            await ctx.reply('Обробка, зачекайте, будь ласка...');
    
            if (currentUser!.count === 1){
              // For Developer
              SendNotification(notifbot, script.speakingClub.report.notEnoughLessons(
                notEnoughLessons.name!, 
                notEnoughLessons.username!, 
                notEnoughLessons.number!, 
                currentUser!.email !== undefined ? currentUser!.email : "Пошта відсутня", 
                notEnoughLessons.typeClub!
              ))
                
              // await sheets.changeAvaibleLessonStatus(ctx?.chat?.id ?? -1, false);
            }
            
            await ctx.reply(script.speakingClub.registrationLesson.acceptedRegistration(notEnoughLessons.name!, dbProcess.getDateClub(new Date(idClub!.date)), 
            idClub!.time, idClub!.link), {
              reply_markup: {
                one_time_keyboard: true,
                keyboard: await keyboards.speakingClubMenu(currentUser!.role)
              }
            });
            
            await ctx.telegram.sendDocument(ctx?.chat?.id ?? -1, idClub!.documentation, {
              caption: `ось файл із лексикою, яка допоможе вам на шпрах-клубі ;)`}
            )
    
            // await sheets.appendLessonToUser(currentUser!.id, currentUser!.name, currentUser!.number, currentUser!.username, currentUser!.email !== undefined ? currentUser!.email : 'пошта відсутня',
            //   DateRecord(), idClub!.title, idClub!.teacher);
          }
          else ctx.reply('ви вже зареєстровані на цей шпрах!');
        }
        else{
          if (!await dbProcess.HasThisClubUser(ctx?.chat?.id ?? -1, idClub!._id)){
            await db.set(idUser)('sc_request_torecord_usertoclub')(idClub!._id.toString());
            ctx.reply(script.speakingClub.registrationLesson.paymentRequest(notEnoughLessons.name!), {
              reply_markup: {
                one_time_keyboard: true,
                keyboard: keyboards.yesNo()
              }
            })
    
            await db.set(idUser)('state')('RegistrationChooseHandlerPayment');
          }
          else ctx.reply('ви вже зареєстровані на цей шпрах!');
        }
    
        return ctx.answerCbQuery(`Слідуйте інструкціям далі`);
      })
    
      // I dont want to join the new club
      bot.action(/^declineEventAnnouncementClub:(\d+),(.+)$/, async (ctx) => {
        const idUser = Number.parseInt(ctx.match[1]),
          currentUser = await dbProcess.ShowOneUser(idUser);
    
          ctx.telegram.sendMessage(idUser, 'сумнівно, але окееей)\nгарного дня!🍓', {
            reply_markup: {
              one_time_keyboard: true,
              keyboard: keyboards.mainMenu(currentUser!.id, currentUser!.role)
            }
          })
    
        await db.set(idUser)('state')('EndRootManager');
    
        return ctx.answerCbQuery(`Прикро :(`);
      })
    
      bot.action(/^goToPay:(\d+)$/, async (ctx) => {
        const idUser = Number.parseInt(ctx.match[1]);
        ctx.reply(script.payInvidualLesson.chooseLevelCourse, {
          parse_mode: "Markdown",
          reply_markup: {
            one_time_keyboard: true,
            keyboard: keyboards.chooseLevelCourses()
          },
        });
        await db.set(idUser)('state')('RespondCourseAndGetPacket');
      })

      bot.action(/^checkPay:(.+)$/, async (ctx) => {
        const invoiceId = ctx.match[1],
          mono = new Monobank(),
          invoice = await mono.checkInvoiceStatus(invoiceId);

        if (invoice && invoice.status === "success") {
          const invoiceReference = invoice.reference.split("|"),
            invoiceReferenceType = invoiceReference[0].split(","),
            user = await dbProcess.ShowOneUser(Number.parseInt(invoiceReference[2]));

          switch (invoiceReferenceType[0]) {
            case "individual":
              const finalIndividualCount = (Number.parseInt(invoiceReference[1]) * 60) + (user!.individual_count ?? 0);

              await dbProcess.ChangeKeyData(user!._id, 'individual_count', finalIndividualCount);
              await ctx.reply(script.payInvidualLesson.endWorkIndividual(user!.name!, finalIndividualCount), {
                reply_markup: {
                  keyboard: keyboards.mainMenu(ctx?.chat?.id ?? -1, user!.role),
                }
              });
              await db.set(ctx?.chat?.id ?? -1)('state')('FunctionRoot');

              break;

            case "SpeakingClub":
              const idClub = invoiceReferenceType[2] ? await dbProcess.ShowData(new ObjectId(invoiceReferenceType[2])) : false,
                packetName = invoiceReferenceType[1],
                dateRecord = DateRecord(),
                users = await dbProcess.ShowAllUsers();
              let recordedUsers = '';
              
              if (idClub){
                await dbProcess.ChangeKeyData(idClub!, 'count', idClub!.count - 1, true);
                await dbProcess.SwitchToCompletTrialLesson(user!.id, 'true');
                await dbProcess.WriteNewClubToUser(user!.id, idClub!._id);

                if (packetName !== 'Разове заняття') await dbProcess.ChangeCountUser(user!._id, user!.count + 4);

                for (let i = 0; i < users.length; i++){
                  if (await dbProcess.HasThisClubUser(users[i].id, new ObjectId(ctx.match[2]))){
                    recordedUsers += `- ${users[i].name} (@${users[i].username})\n📲${users[i].number}\n\n`;
                  }
                }
            
                //Send Message To Teacher
                await ctx.telegram.sendMessage(idClub!.teacher_id, script.speakingClub.report.reportToTeacherNewOrder(
                  idClub!.title, idClub!.teacher, 
                  dbProcess.getDateClub(new Date(idClub!.date)),
                  idClub!.time, 
                  idClub!.count - 1, 
                  recordedUsers
                ));
            
                await ctx.telegram.sendMessage(user!.id, script.speakingClub.report.acceptedPacketAndClubPayment((await db.get(user!.id)('name'))!.toString(), dbProcess.getDateClub(new Date(idClub!.date)), idClub!.time, idClub!.link, packetName));
            
                await ctx.telegram.sendDocument(user!.id, idClub!.documentation, {
                  caption: `ось файл із лексикою, яка допоможе вам на шпрах-клубі ;)`
                });

              }
              else{
                packetName !== 'Разове заняття'
                ? 
                await dbProcess.ChangeCountUser(user!._id, user!.count + 4)
                :
                await dbProcess.ChangeCountUser(user!._id, user!.count + 1);

                await dbProcess.SwitchToCompletTrialLesson(user!.id, 'true');
              }

              if (packetName === 'Шпрах клуб плюс') {
                ctx.reply(script.speakingClub.thanksType.typePlus, {
                  reply_markup: {
                    one_time_keyboard: true,
                    keyboard: keyboards.coursesTeacherOnHour()
                  }
                });

                await db.set(ctx?.chat?.id ?? -1)('state')('RespondCourseAndGetMail');
              }
              else {
                await ctx.telegram.sendMessage(user!.id, script.speakingClub.report.acceptedPacketPayment((await db.get(user!.id)('name'))!.toString(), packetName));
                await db.set(user!.id)('state')('EndRootManager');
              }

              await db.set(user!.id)('SC_TrialLessonComplet_active')('true');
          
              // ctx.answerCbQuery(`Запис даних в таблицю`);
              // await sheets.changeAvaibleLessonStatus(user!.id, true);
              // await sheets.appendLessonToUser(user!.id, currentUser!.name, currentUser!.number, currentUser!.username, currentUser!.email !== undefined ? currentUser!.email : 'пошта відсутня', dateRecord, idClub!.title, idClub!.teacher);

              break;

            case "teacherOnHour":
              SendNotification(
                bot,
                script.teacherOnHour.report(user['name'], user['username'], user['phone_number'], user['course'], user['lecture'], user['question'], DateRecord())
              )
      
              await ctx.reply(script.teacherOnHour.payment.paymentSent(user['name'] ?? 'учень'), {
                reply_markup: {
                  one_time_keyboard: true,
                  keyboard: keyboards.toMenu()
                },
              });
          
              await db.set(user!.id)('state')('EndRootManager');

              break;
          
          }

          await ctx.editMessageReplyMarkup({
            inline_keyboard: inlinePay(invoice, true)
          });
        }

        return ctx.answerCbQuery(invoice ? (invoice.status === 'success' ? 'Все успішно оплачено, дякуємо!' : 'Ви ще не оплатили пакет!') : "Або транзакція більше не актуальна, або виникла помилка.");
      })

      bot.action(/^checkAlreadyPayed$/, (ctx) => {
        return ctx.answerCbQuery(`Ви вже оплатили цей пакет :)`);
      });
}