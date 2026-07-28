import { ObjectId } from "mongodb";
import { CheckException } from "../../base/handlers/check";
import { Message } from "../../base/main/types";
import script from "../general/script";
import keyboards from "../keyboard/keyboards";
import { ConvertToPrice } from "../process/convertPaymentPerLesson";

export default async function AdminMenu(onTextMessage: Message, dbProcess: any, db: any) {
    // Admin Root Handler
    onTextMessage('AdminRootHandler', async(ctx, user, set, data) => {
        const userObject = await dbProcess.ShowOneUser(ctx?.chat?.id ?? -1);

        if (CheckException.BackRoot(data)){
            ctx.reply(script.entire.chooseFunction, {
                reply_markup: {
                one_time_keyboard: true,
                keyboard: keyboards.mainMenu(ctx?.chat?.id ?? -1, userObject!.role)
                }
            })

            await set('state')('FunctionRoot');
        }
        else{
            switch (data.text){
                case "Клуби":
                    ctx.reply("добренько, і що на цей раз?)", {
                        reply_markup: {
                            one_time_keyboard: true,
                            keyboard: keyboards.spekingClubAdminPanel()
                        },
                    })

                    await set('state')('RespondAdminActionAndRootChoose');
                    break;

                case "Особові справи":
                    ctx.reply('прекрасно, над ким сьогодні будемо знущатись?)', {
                        reply_markup: {
                            one_time_keyboard: true,
                            keyboard: keyboards.personalStudentAdminPanel()
                        }
                    })

                    await set('state')('PeronalStudentHandler');
                    break;

                case "В МЕНЮ":
                    ctx.reply(script.entire.chooseFunction, {
                        reply_markup: {
                            one_time_keyboard: true,
                            keyboard: keyboards.mainMenu(ctx?.chat?.id ?? -1, userObject!.role)
                        }
                    })

                    await set('state')('FunctionRoot');
                    break;

                default:
                    ctx.reply(script.errorException.chooseButtonError, {
                        reply_markup: {
                            one_time_keyboard: true,
                            keyboard: keyboards.speakingClubStartAdminMenu()
                        }}
                    );
                    break;
            }
        }
    })

    // Admin Panel (start)
    onTextMessage('RespondAdminActionAndRootChoose', async(ctx, user, set, data) => {
        const userObject = await dbProcess.ShowOneUser(ctx?.chat?.id ?? -1);
        if (CheckException.BackRoot(data)){
            ctx.reply("що цікавить? :)", {
                parse_mode: "Markdown",
                reply_markup: {
                one_time_keyboard: true,
                keyboard: await keyboards.speakingClubMenu(userObject!.role)
                },
            })

            await set('state')('AdminRootHandler');
        }
        else{
            switch (data.text){
                case "Додати":
                    ctx.reply("тема:");
                    
                    await set('state')('ADD_RespondTitleAndGetTeacher');

                    break;

                case "Видалити":
                    const results = await dbProcess.ShowAll(),
                        users = await dbProcess.ShowAllUsers();
                    
                    if (results.length){
                        for (let i = 0; i < results.length; i++) {
                            let userHaved : string = '\n\n<b>👉Зареєстровані користувачі</b>\n';

                            for (let j = 0; j < users.length; j++) {
                                if (await dbProcess.HasThisClubUser(users[j].id, results[i]._id)){
                                    userHaved += `- ${users[j].name} (@${users[j].username}) - ${ConvertToPrice((await db.get(users[j].id)('club-typeclub'))!)} uah.\n📲${users[j].number}\n\n`;
                                }
                            }
                    
                            await ctx.reply(script.speakingClub.report.showClubTypeAdmin(
                                i + 1,
                                results[i].title,
                                results[i].teacher,
                                dbProcess.getDateClub(new Date(results[i].date)),
                                results[i].time,
                                results[i].count > 0 ? `<b>кількість доступних місць</b>: ${results[i].count}` : `❌ немає вільних місць ❌`,
                                userHaved === '\n\n<b>👉Зареєстровані користувачі</b>\n' ? '' : userHaved,
                                results[i].link
                            ));
                        }
                
                        await ctx.reply('виберіть номер шпраха для видалення:', {
                            reply_markup: {
                                one_time_keyboard: true,
                                keyboard: results.map((result: any) => result._id).map((value : ObjectId, index : number) => {
                                    return [{ text: `${index + 1}` }];
                                })
                            }
                        })
                
                        await set('state')('DeleteClubAndCheckAction');
                    }
                    else ctx.reply('наразі немає актуальних розмовних клубів(', {
                        reply_markup: {
                            one_time_keyboard: true,
                            keyboard: keyboards.spekingClubAdminPanel()
                        }
                    })

                    break;

                case "Редагувати":
                    const _results = await dbProcess.ShowAll(),
                        _users = await dbProcess.ShowAllUsers();
                    
                    if (_results.length){
                        for (let i = 0; i < _results.length; i++) {
                            let userHaved : string = '\n\n<b>👉Зареєстровані користувачі</b>\n';

                            for (let j = 0; j < _users.length; j++) {
                                if (await dbProcess.HasThisClubUser(_users[j].id, _results[i]._id)){
                                    userHaved += `- ${_users[j].name} (@${_users[j].username}) - ${ConvertToPrice((await db.get(_users[j].id)('club-typeclub'))!)} uah.\n📲${_users[j].number}\n\n`;
                                }
                            }
                    
                            await ctx.reply(script.speakingClub.report.showClubTypeAdmin(
                                i + 1,
                                _results[i].title,
                                _results[i].teacher,
                                dbProcess.getDateClub(new Date(_results[i].date)),
                                _results[i].time,
                                _results[i].count > 0 ? `<b>кількість доступних місць</b>: ${_results[i].count}` : `❌ немає вільних місць ❌`,
                                userHaved === '\n\n<b>👉Зареєстровані користувачі</b>\n' ? '' : userHaved,
                                _results[i].link
                            ));
                        }
                
                        await ctx.reply('Виберіть номер шпраха для редагування:', {
                            reply_markup: {
                                one_time_keyboard: true,
                                keyboard: results.map((result: any) => result._id).map((value : ObjectId, index : number) => {
                                    return [{ text: `${index + 1}` }];
                                })
                            }
                        })
                
                        await set('state')('RespondKeyDataAndGetChanges');
                    }
                    else ctx.reply('наразі немає актуальних розмовних клубів(', {
                        reply_markup: {
                            one_time_keyboard: true,
                            keyboard: keyboards.spekingClubAdminPanel()
                        }
                    })

                    break;

                case "Показати всі":
                    const __results = await dbProcess.ShowAll(),
                        __users = await dbProcess.ShowAllUsers();
                    
                    if (__results.length){
                        for (let i = 0; i < __results.length; i++) {
                            let userHaved : string = '\n\n<b>👉Зареєстровані користувачі</b>\n';
                            for (let j = 0; j < __users.length; j++) {
                                if (await dbProcess.HasThisClubUser(__users[j].id, __results[i]._id)){
                                    userHaved += `- ${__users[j].name} (@${__users[j].username}) - ${ConvertToPrice((await db.get(__users[j].id)('club-typeclub'))!)} uah.\n📲${__users[j].number}\n\n`;
                                }
                            }
                    
                            await ctx.telegram.sendDocument(ctx?.chat?.id ?? -1, __results[i].documentation, {
                                caption: script.speakingClub.report.showClubTypeAdmin(
                                    i + 1,
                                    __results[i].title,
                                    __results[i].teacher,
                                    dbProcess.getDateClub(new Date(__results[i].date)),
                                    __results[i].time,
                                    __results[i].count > 0 ? `<b>кількість доступних місць</b>: ${__results[i].count}` : `❌ немає вільних місць ❌`,
                                    userHaved === '\n\n<b>👉Зареєстровані користувачі</b>\n' ? '' : userHaved,
                                    results[i].link
                                ), reply_markup: {
                                    one_time_keyboard: true,
                                    keyboard: keyboards.spekingClubAdminPanel()
                                }
                            });
                        }
                    }
                    else ctx.reply('наразі немає актуальних розмовних клубів(', {
                        reply_markup: {
                            one_time_keyboard: true,
                            keyboard: keyboards.spekingClubAdminPanel()
                        }
                    })

                    break;

                case "В МЕНЮ":
                    const userI = await dbProcess.ShowOneUser(ctx?.chat?.id ?? -1);

                    ctx.reply(script.entire.chooseFunction, {
                        reply_markup: {
                            one_time_keyboard: true,
                            keyboard: keyboards.mainMenu(ctx?.chat?.id ?? -1, userI!.role)
                        }
                    })

                    await set('state')('FunctionRoot');

                    break;
                
                default:
                    ctx.reply(script.errorException.chooseButtonError, {
                        reply_markup: {
                            one_time_keyboard: true,
                            keyboard: keyboards.spekingClubAdminPanel()
                        }
                    })

                    break;
            }
        }
    });
}