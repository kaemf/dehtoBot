import { ObjectId } from "mongodb";
import { CheckException } from "../../../base/handlers/check";
import { Message } from "../../../base/main/types";
import script from "../../general/script";
import keyboards from "../../keyboard/keyboards";
import { SendNotification } from "../../notifications/notificationProcess";
import { Context, Telegraf } from "telegraf";
import { Update } from "telegraf/typings/core/types/typegram";

export default async function Registration(onTextMessage: Message, dbProcess: any, notifbot: Telegraf<Context<Update>>) {
    //Club Registration (start)
    onTextMessage('GetClubToRegistrationAndCheckPayment', async(ctx, user, set, data) => {
        const results = await dbProcess.ShowAll(),
        currentUser = await dbProcess.ShowOneUser(ctx?.chat?.id ?? -1);

        if (CheckException.BackRoot(data)){
            ctx.reply("Виберіть одну із запропонованих кнопок", {
                parse_mode: "Markdown",
                reply_markup: {
                one_time_keyboard: true,
                keyboard: await keyboards.speakingClubMenu(currentUser!.role)
                },
            });

            await set('state')('ActionClubRespondAndRootAction');
        }
        else if (currentUser!.count > 0){
            if (CheckException.TextException(data) && !isNaN(parseInt(data.text)) && parseInt(data.text) >= 1 && parseInt(data.text) <= results.length + 1){
                const currentItemIndex = results.map((item: any) => item._id)[parseInt(data.text) - 1],
                currentClub = await dbProcess.ShowData(currentItemIndex),
                currentUser = await dbProcess.ShowOneUser(ctx?.chat?.id ?? -1),
                users = await dbProcess.ShowAllUsers();

                let recordedUsers = '';
        
                if (currentClub!.count > 0){
                    if (!await dbProcess.HasThisClubUser(ctx?.chat?.id ?? -1, currentItemIndex)){
                        await dbProcess.ChangeCountUser(currentUser!._id, currentUser!.count - 1);
                        await dbProcess.ChangeKeyData(currentClub!, 'count', currentClub!.count - 1, true);
                        await dbProcess.WriteNewClubToUser(ctx?.chat?.id ?? -1, currentClub!._id);

                        for(let i = 0; i < users.length; i++){
                        if (await dbProcess.HasThisClubUser(users[i].id, currentClub!._id)){
                            recordedUsers += `- ${users[i].name} (@${users[i].username})\n📲${users[i].number}\n\n`;
                        }
                        }
                    
                        //Send Message To Teacher
                        await ctx.telegram.sendMessage(
                            currentClub!.teacher_id,
                            script.speakingClub.report.reportToTeacherNewOrder(
                                currentClub!.title,
                                currentClub!.teacher, 
                                dbProcess.getDateClub(new Date(currentClub!.date)),
                                currentClub!.time,
                                currentClub!.count - 1,
                                recordedUsers
                            )
                        );
                        
                        await ctx.reply('Обробка, зачекайте, будь ласка...');

                        if (currentUser!.count === 1){
                            // For Developer
                            SendNotification(notifbot, script.speakingClub.report.notEnoughLessons(
                                user['name'],
                                user['username'],
                                user['phone_number'],
                                currentUser!.email !== undefined ? currentUser!.email : "Пошта відсутня", user['club-typeclub']
                            ));
                                
                            // await sheets.changeAvaibleLessonStatus(ctx?.chat?.id ?? -1, false);
                        }
                        
                        await ctx.reply(script.speakingClub.registrationLesson.acceptedRegistration(
                            user['name'],
                            dbProcess.getDateClub(new Date(currentClub!.date)), 
                            currentClub!.time,
                            currentClub!.link
                        ), {
                            reply_markup: {
                                one_time_keyboard: true,
                                keyboard: await keyboards.speakingClubMenu(currentUser!.role)
                            }
                        });
                        
                        await ctx.telegram.sendDocument(ctx?.chat?.id ?? -1, currentClub!.documentation, {
                        caption: `ось файл із лексикою, яка допоможе вам на розмовному клубі ;)`}
                        )

                        // await sheets.appendLessonToUser(currentUser!.id, currentUser!.name, currentUser!.number, currentUser!.username, currentUser!.email !== undefined ? currentUser!.email : 'пошта відсутня',
                        //   DateRecord(), currentClub!.title, currentClub!.teacher);

                        await set('state')('ActionClubRespondAndRootAction');
                    }
                    else{
                        ctx.reply('ви вже зареєстровані на цей розмовний клуб! виберіть інший', {
                            reply_markup: {
                                one_time_keyboard: true,
                                keyboard: results.map((result: any) => result._id).map((value : ObjectId, index : number) => {
                                    return [{ text: `${index + 1}` }];
                                })
                            }
                        });
                    }
                }
                else ctx.reply('у цього клуба відсутні місця! оберіть, будь ласка, інший', {
                    reply_markup: {
                        one_time_keyboard: true,
                        keyboard: results.map((result: any) => result._id).map((value : ObjectId, index : number) => {
                            return [{ text: `${index + 1}` }];
                        })
                    }
                })
            }
            else{
                ctx.reply(script.errorException.chooseButtonError, {
                    reply_markup: {
                        one_time_keyboard: true,
                        keyboard: results.map((result: any) => result._id).map((value : ObjectId, index : number) => {
                            return [{ text: `${index + 1}` }];
                        })
                    }
                })
            }
        }
        else{
            if (CheckException.TextException(data) && !isNaN(parseInt(data.text)) && parseInt(data.text) >= 1 && parseInt(data.text) <= results.length + 1){
                const currentItemIndex = results.map((item: any) => item._id)[parseInt(data.text) - 1],
                currentClub = await dbProcess.ShowData(currentItemIndex);
        
                if (currentClub!.count > 0){
                    if (!await dbProcess.HasThisClubUser(ctx?.chat?.id ?? -1, currentItemIndex)){
                        await set('sc_request_torecord_usertoclub')(currentItemIndex!.toString());
                        ctx.reply(script.speakingClub.registrationLesson.paymentRequest(user['name']), {
                            reply_markup: {
                                one_time_keyboard: true,
                                keyboard: keyboards.yesNo()
                            }
                        })

                        await set('state')('RegistrationChooseHandlerPayment');
                    }
                    else ctx.reply('ви вже зареєстровані на цей розмовний клуб! виберіть інший', {
                        reply_markup: {
                            one_time_keyboard: true,
                            keyboard: results.map((result: any) => result._id).map((value : ObjectId, index : number) => {
                                return [{ text: `${index + 1}` }];
                            })
                        }
                    });
                }
                else ctx.reply('у цього клуба відсутні місця! оберіть, будь ласка, інший', {
                    reply_markup: {
                        one_time_keyboard: true,
                        keyboard: results.map((result: any) => result._id).map((value : ObjectId, index : number) => {
                            return [{ text: `${index + 1}` }];
                        })
                    }
                })
            }
            else{
                ctx.reply(script.errorException.chooseButtonError, {
                    reply_markup: {
                        one_time_keyboard: true,
                        keyboard: results.map((result: any) => result._id).map((value : ObjectId, index : number) => {
                            return [{ text: `${index + 1}` }];
                        })
                    }
                })
            }
        }
    })

    onTextMessage('RegistrationChooseHandlerPayment', async(ctx, user, set, data) => {
        if (CheckException.BackRoot(data)){
          const results = await dbProcess.ShowAll();
        
          for (let i = 0; i < results.length; i++) {
            await ctx.reply(script.speakingClub.report.showClub(
              i + 1,
              results[i].title,
              results[i].teacher,
              dbProcess.getDateClub(new Date(results[i].date)),
              results[i].time,
              results[i].count > 0 ? `<b>кількість доступних місць</b>: ${results[i].count}` : `❌ немає вільних місць ❌`
            ));
          }
    
          await ctx.reply('виберіть номер шпраха для запису:', {
            reply_markup: {
              one_time_keyboard: true,
              keyboard: results.map((result: any) => result._id).map((value : ObjectId, index : number) => {
                return [{ text: `${index + 1}` }];
              })
            }
          })
    
          await set('state')('GetClubToRegistrationAndCheckPayment');
        }
        else if (data.text === 'так'){
          ctx.reply(script.speakingClub.payPacketLesson, {
            parse_mode: "HTML",
            reply_markup: {
              one_time_keyboard: true,
              keyboard: keyboards.payPacketLessons()
            },
          });
          await set('temp-prev-state')('clubList-state');
          await set('state')('RespondTypePacketAndGetPayment');
        }
        else if (data.text === 'ні'){
          ctx.reply(script.speakingClub.defaultDecline, {
            reply_markup: {
              one_time_keyboard: true,
              keyboard: keyboards.toMenu()
            }
          });
    
          await set('state')('EndRootManager');
        }
        else ctx.reply(script.errorException.chooseButtonError);
    })
}