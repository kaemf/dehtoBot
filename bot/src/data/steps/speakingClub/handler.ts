import { ObjectId } from "mongodb";
import { CheckException } from "../../../base/handlers/check";
import { Message } from "../../../base/main/types";
import script from "../../general/script";
import keyboards from "../../keyboard/keyboards";

export default async function Handler(onTextMessage: Message, onPhotoMessage: Message, dbProcess: any) {
    onTextMessage('ActionClubRespondAndRootAction', async(ctx, user, set, data) => {
        const userA = await dbProcess.ShowOneUser(ctx?.chat?.id ?? -1);

        if (CheckException.BackRoot(data)){
            ctx.reply(script.entire.chooseFunction, {
                reply_markup: {
                    one_time_keyboard: true,
                    keyboard: keyboards.mainMenu(ctx?.chat?.id ?? -1, userA!.role),
                },
            });

            await set('state')('FunctionRoot');
        }
        else{
            switch(data.text){
                case "Реєстрація на клуб":
                    if (userA!.role !== 'teacher'){
                        const results = await dbProcess.ShowAll();

                        if (!results.length){
                            ctx.reply('наразі актуальних розмовних клубів немає(\nслідкуйте за оновленнями dehto😁', {
                                reply_markup: {
                                    one_time_keyboard: true,
                                    keyboard: await keyboards.speakingClubMenu(userA!.role)
                                },
                            })
                        }
                        else{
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
                        
                            await ctx.reply('виберіть номер клуба для запису:', {
                                reply_markup: {
                                    one_time_keyboard: true,
                                    keyboard: results.map((result: any) => result._id).map((value : ObjectId, index : number) => {
                                        return [{ text: `${index + 1}` }];
                                    })
                                }
                            })
                        
                            await set('state')('GetClubToRegistrationAndCheckPayment');
                        }
                    }
                    else ctx.reply('викладачі не можуть записатись.');
                    break;

                case "Баланс моїх занять":
                    if (userA!.count > 0){
                        ctx.reply(script.speakingClub.lessLessons(userA!.count), {
                            reply_markup: {
                                one_time_keyboard: true,
                                keyboard: await keyboards.speakingClubMenu(userA!.role)
                            },
                        });
                    }
                    else{
                        ctx.reply(script.speakingClub.lessLessons(userA!.count), {
                            reply_markup: {
                                one_time_keyboard: true,
                                keyboard: keyboards.yesNo()
                            }
                        });
                        await set('state')('RespondCheckLessonsAndGetLessons');
                    }
                    break;

                case "Мої реєстрації":
                    const userActiveClubs = await dbProcess.getUserActiveClubs(ctx?.chat?.id ?? -1);

                    if (userActiveClubs){
                        await ctx.reply(script.speakingClub.report.mySpeackingClub.ifTrue(user['name']));
                        for (let i = 0; i < userActiveClubs.length; i++){
                            const actualClubData = await dbProcess.ShowData(new ObjectId(userActiveClubs[i]))

                            await ctx.telegram.sendDocument(ctx?.chat?.id ?? -1,
                                actualClubData!.documentation, {
                                caption: script.speakingClub.report.showOwnClubToUser(
                                    i + 1,
                                    actualClubData!.title,
                                    actualClubData!.teacher,
                                    dbProcess.getDateClub(new Date(actualClubData!.date)),
                                    actualClubData!.time,
                                    actualClubData!.link
                                )
                                }
                            );
                        }

                        ctx.reply('це всі ваші клуби :)', {
                            reply_markup: {
                                one_time_keyboard: true,
                                keyboard: await keyboards.speakingClubMenu(userA!.role)
                            }
                        });
                    }
                    else{
                        await ctx.reply(script.speakingClub.report.mySpeackingClub.ifFalse(user['name']), {
                            reply_markup: {
                                one_time_keyboard: true,
                                keyboard: keyboards.yesNo()
                            }
                        })

                        await set('state')('MyClubEmptyHandler');
                    }
                    break;

                case "Про розмовні клуби":
                    ctx.reply(script.speakingClub.about, {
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
                            keyboard: await keyboards.speakingClubMenu(userA!.role)
                        },
                    });
                    break;
            }
        }
    })

    onTextMessage('MyClubEmptyHandler', async(ctx, user, set, data) => {
        const userObject = await dbProcess.ShowOneUser(ctx?.chat?.id ?? -1);
        if (CheckException.BackRoot(data)){
          ctx.reply("оберіть, що вас цікавить :)", {
            parse_mode: "Markdown",
            reply_markup: {
              one_time_keyboard: true,
              keyboard: await keyboards.speakingClubMenu(userObject!.role)
            },
          });
    
          await set('state')('ActionClubRespondAndRootAction');
        }
        else if (data.text === 'так'){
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
    
          if (results.length){
            await ctx.reply('виберіть номер клуба для запису:', {
              reply_markup: {
                one_time_keyboard: true,
                keyboard: results.map((result: any) => result._id).map((value : ObjectId, index : number) => {
                  return [{ text: `${index + 1}` }];
                })
              }
            })
      
            await set('state')('GetClubToRegistrationAndCheckPayment');
          }
          else{
            ctx.reply('вибачте, але наразі немає актуальних клубів', {
              reply_markup: {
                one_time_keyboard: true,
                keyboard: await keyboards.speakingClubMenu(userObject!.role)
              }
            })
    
            await set('state')('ActionClubRespondAndRootAction');
          }
    
        }
        else if (data.text === 'ні'){
          ctx.reply(script.speakingClub.defaultDecline, {
            reply_markup: {
              one_time_keyboard: true,
              keyboard: keyboards.toMenu()
            }
          })
    
          await set('state')('EndRootManager');
        }
        else{
          ctx.reply(script.errorException.chooseButtonError, {
            reply_markup: {
              one_time_keyboard: true,
              keyboard: keyboards.yesNo()
            }
          });
        }
    })
}