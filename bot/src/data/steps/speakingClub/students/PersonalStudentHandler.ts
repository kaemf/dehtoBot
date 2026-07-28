import { CheckException } from "../../../../base/handlers/check";
import { Message } from "../../../../base/main/types";
import script from "../../../general/script";
import keyboards from "../../../keyboard/keyboards";
import { ConvertToPrice } from "../../../process/convertPaymentPerLesson";
import ChangeCountClubLessons from "./changeCountLessons";

export default async function PersonalStudentHandler(onTextMessage: Message, dbProcess: any, db: any) {
    onTextMessage('PeronalStudentHandler', async(ctx, user, set, data) => {
        const userObject = await dbProcess.ShowOneUser(ctx?.chat?.id ?? -1);

        if (CheckException.BackRoot(data)){
            ctx.reply("що цікавить? :)", {
                reply_markup: {
                    one_time_keyboard: true,
                    keyboard: await keyboards.speakingClubMenu(userObject!.role)
                },
            })

            await set('state')('AdminRootHandler');
        }
        else if (data.text === 'Показати усіх користувачів'){
            const results = await dbProcess.ShowAllUsers();
            let userNumber = 1
            
            for (let i = 0; i < results.length; i++) {
                if (results[i].count > 0){
                    if (userNumber % 10 === 0 && i != 0){
                        const messageWaiting = ctx.reply("Почекайте маленько, підгружаю ще...");
                        await new Promise(resolve => setTimeout(resolve, 3000));
                        ctx.telegram.deleteMessage(ctx?.chat?.id ?? -1, (await messageWaiting).message_id);

                        await ctx.reply(script.speakingClub.report.showUserInClubsToAdmin(
                            userNumber,
                            results[i].name,
                            results[i].id,
                            results[i].username,
                            results[i].number,
                            results[i].count,
                            ConvertToPrice(await db.get(results[i].id)('club-typeclub') ?? '') ?? 0
                        ), {
                            reply_markup: {
                                one_time_keyboard: true,
                                keyboard: keyboards.personalStudentAdminPanel()
                            }
                        });

                        userNumber++;
                    }
                    else{
                        await ctx.reply(script.speakingClub.report.showUserInClubsToAdmin(
                            userNumber,
                            results[i].name,
                            results[i].id,
                            results[i].username,
                            results[i].number,
                            results[i].count,
                            ConvertToPrice(await db.get(results[i].id)('club-typeclub') ?? '') ?? 0
                        ), {
                        reply_markup: {
                            one_time_keyboard: true,
                            keyboard: keyboards.personalStudentAdminPanel()
                        }
                        });
                        
                        userNumber++;
                    }
                }
            }
        }
        else if (data.text === 'Знайти користувача за даними'){
            ctx.reply('введіть його ID / повне ім’я / номер телефону / нік в телеграмі');
            await set('state')('AdminSpeakingClubPersonalFindUser');
        }
        // else if (data.text === 'Змінити імʼя користувачу'){
        //   ctx.reply('Введіть id користувача, якому потрібно змінити імʼя');
        //   await set('state')('ChangeUserNameAndProcessChange');
        // }
        // else if (data.text === 'Змінити активний пакет'){
        //   ctx.reply('Введіть id студента, якому потрібно змінити активний пакет');
        //   await set('state')('ChangeActivePacket_GetID');
        // }
        // else if (data.text === 'Показати студентів'){
        //   const results = await dbProcess.ShowAllUsers();
        //   for (let i = 0; i < results.length; i++) {
        //     if (results[i].role === 'student'){
        //       if (i % 10 === 0 && i != 0){
        //         const messageWaiting = ctx.reply("Почекайте маленько, підгружаю ще...");
        //         await new Promise(resolve => setTimeout(resolve, 3000));
        //         ctx.telegram.deleteMessage(ctx?.chat?.id ?? -1, (await messageWaiting).message_id);
        //         await ctx.reply(script.speakingClub.report.showUserToAdmin(i + 1, results[i].name, results[i].id, results[i].username, 
        //           results[i].number, results[i].count, ConvertRole(results[i].role).toString(), ConvertToPacket((await db.get(results[i].id)('club-typeclub'))!), ConvertToPrice((await db.get(results[i].id)('club-typeclub'))!)!), {
        //           reply_markup: {
        //             one_time_keyboard: true,
        //             keyboard: keyboards.personalStudentAdminPanel()
        //           }
        //         });
        //       }
        //       else{
        //         await ctx.reply(script.speakingClub.report.showUserToAdmin(i + 1, results[i].name, results[i].id, results[i].username, 
        //           results[i].number, results[i].count, ConvertRole(results[i].role).toString(), ConvertToPacket((await db.get(results[i].id)('club-typeclub'))!), ConvertToPrice((await db.get(results[i].id)('club-typeclub'))!)!), {
        //           reply_markup: {
        //             one_time_keyboard: true,
        //             keyboard: keyboards.personalStudentAdminPanel()
        //           }
        //         });
        //       }
        //     }
        //   }
        // }
        // else if (data.text === 'Показати викладачів'){
        //   const results = await dbProcess.ShowAllUsers();
        
        //   for (let i = 0; i < results.length; i++) {
        //     if (results[i].role === 'teacher'){
        //       await ctx.reply(script.speakingClub.report.showUser(i + 1, results[i].name, results[i].id, results[i].username, results[i].number, results[i].count, ConvertRole(results[i].role).toString()), {
        //         reply_markup: {
        //           one_time_keyboard: true,
        //           keyboard: keyboards.personalStudentAdminPanel()
        //         }
        //       });
        //     }
        //   }
        // }
        // else if (data.text === 'Кількість занять студента'){
        //   ctx.reply('Введіть id студента, щоб побачити кількість доступних йому занять та активний пакет');
        //   await set('state')('RespondIDAndShowCount&Packet');
        // }
        // else if (data.text === 'Прибрати заняття студенту'){
        //   ctx.reply('Введіть id студента, щоб змінити кількість його занять');
        //   await set('state')('ResondIDAndForceChangeAvaibleLessons');
        // }
        // else if (data.text === 'Показати Адмінів та Розробника'){
        //   const results = await dbProcess.ShowAllUsers();
        
        //   for (let i = 0; i < results.length; i++) {
        //     if (results[i].role === 'admin' || results[i].role === 'developer'){
        //       await ctx.reply(script.speakingClub.report.showUser(i + 1, results[i].name, results[i].id, results[i].username, results[i].number, results[i].count, ConvertRole(results[i].role).toString()), {
        //         reply_markup: {
        //           one_time_keyboard: true,
        //           keyboard: keyboards.personalStudentAdminPanel()
        //         }
        //       });
        //     }
        //   }
        // }
        // else if (data.text === 'Додати заняття студенту'){
        //   const results = await dbProcess.ShowAllUsers();
        
        //   for (let i = 0; i < results.length; i++) {
        //     await ctx.reply(script.speakingClub.report.showUserToAdmin(i + 1, results[i].name, results[i].id, results[i].username, results[i].number, 
        //       results[i].count, ConvertRole(results[i].role).toString(), ConvertToPacket((await db.get(results[i].id)('club-typeclub'))!), ConvertToPrice((await db.get(results[i].id)('club-typeclub'))!)!));
        //   }

        //   await ctx.reply('Виберіть номер студента, якому потрібно додати заняття', {
        //     reply_markup: {
        //       one_time_keyboard: true,
        //       keyboard: results.map(result => result._id).map((value : ObjectId, index : number) => {
        //         return [{ text: `${index + 1}` }];
        //       })
        //     }
        //   })

        //   await set('state')('AddLessonForStudent');
        // }
        // else if (data.text === 'Видалити студента'){
        //   const results = await dbProcess.ShowAllUsers();
    
        //   for (let i = 0; i < results.length; i++) {
        //     await ctx.reply(script.speakingClub.report.showUserToAdmin(i + 1, results[i].name, results[i].id, results[i].username, 
        //       results[i].number, results[i].count, ConvertRole(results[i].role).toString(), ConvertToPacket((await db.get(results[i].id)('club-typeclub'))!), ConvertToPrice((await db.get(results[i].id)('club-typeclub'))!)!));
        //   }

        //   await ctx.reply('Виберіть номер студента, якого потрібно видалити', {
        //     reply_markup: {
        //       one_time_keyboard: true,
        //       keyboard: results.map(result => result._id).map((value : ObjectId, index : number) => {
        //         return [{ text: `${index + 1}` }];
        //       })
        //     }
        //   })

        //   await set('state')('DeleteStudentAndCheckAction');
        // }
        // else if (data.text === 'Змінити роль користувача'){
        //   const results = await dbProcess.ShowAllUsers();
    
        //   for (let i = 0; i < results.length; i++) {
        //     await ctx.reply(script.speakingClub.report.showUser(i + 1, results[i].name, results[i].id, results[i].username, results[i].number, results[i].count, ConvertRole(results[i].role).toString()));
        //   }

        //   await ctx.reply('Виберіть номер студента, якому потрібно змінити роль', {
        //     reply_markup: {
        //       one_time_keyboard: true,
        //       keyboard: results.map(result => result._id).map((value : ObjectId, index : number) => {
        //         return [{ text: `${index + 1}` }];
        //       })
        //     }
        //   })

        //   await set('state')('RespondUserToActionAndGetRole');
        // }
        else if (data.text === 'В МЕНЮ'){
            const userI = await dbProcess.ShowOneUser(ctx?.chat?.id ?? -1);

            ctx.reply(script.entire.chooseFunction, {
                reply_markup: {
                    one_time_keyboard: true,
                    keyboard: keyboards.mainMenu(ctx?.chat?.id ?? -1, userI!.role)
                }
            })

            await set('state')('FunctionRoot');
        }
        else ctx.reply(script.errorException.chooseButtonError, {
            reply_markup: {
                one_time_keyboard: true,
                keyboard: keyboards.personalStudentAdminPanel()
            }
        })
    });

    await ChangeCountClubLessons(onTextMessage, dbProcess, db);
}