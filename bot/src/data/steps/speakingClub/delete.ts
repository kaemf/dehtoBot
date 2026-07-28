import { ObjectId } from "mongodb";
import { CheckException } from "../../../base/handlers/check";
import { Message } from "../../../base/main/types";
import script from "../../general/script";
import keyboards from "../../keyboard/keyboards";
import { ConvertToPrice } from "../../process/convertPaymentPerLesson";

export default async function DeleteClub(onTextMessage: Message, dbProcess: any, db: any) {
    onTextMessage('DeleteClubAndCheckAction', async(ctx, user, set, data) => {
        const results = await dbProcess.ShowAll();

        if (CheckException.BackRoot(data)){
            ctx.reply("Добренько, і що на цей раз?)", {
                parse_mode: "Markdown",
                reply_markup: {
                one_time_keyboard: true,
                keyboard: keyboards.spekingClubAdminPanel()
                },
            })

            await set('state')('RespondAdminActionAndRootChoose');
        }
        else if (CheckException.TextException(data) && !isNaN(parseInt(data.text)) && parseInt(data.text) >= 1 && parseInt(data.text) <= results.length) {
            await set('AP_DeleteHandler_indextodelete')(data.text);

            await ctx.reply(`Ви впевнені, що хочете видалити клаб №${data.text}?`, {
                parse_mode: "Markdown",
                reply_markup: {
                one_time_keyboard: true,
                keyboard: keyboards.yesNo()
                },
            });

            await set('state')('CheckingActionDeleteAndReturn');
        } 
        else await ctx.reply('Помилка, видалення неможливе, так як цього елементу не існує.', {
            reply_markup: {
                one_time_keyboard: true,
                keyboard: (await dbProcess.ShowAll()).map((result: any) => result._id).map((value : ObjectId, index : number) => {
                    return [{ text: `${index + 1}` }]
                })
            }
        });
    })

    onTextMessage('CheckingActionDeleteAndReturn', async(ctx, user, set, data) => {
        const results = await dbProcess.ShowAll(),
            users = await dbProcess.ShowAllUsers(),
            indexToDelete = user['AP_DeleteHandler_indextodelete'],
            deleteItem = results.map((result: any) => result._id)[parseInt(indexToDelete) - 1],
            dataItem = await dbProcess.ShowData(deleteItem);

        if (CheckException.BackRoot(data)){
            const results = await dbProcess.ShowAll(),
                users = await dbProcess.ShowAllUsers();
            
            for (let i = 0; i < results.length; i++) {
                let userHaved : string = '\n\n<b>👉Зареєстровані користувачі</b>\n';

                for (let j = 0; j < users.length; j++) {
                    if (await dbProcess.HasThisClubUser(users[j].id, results[i]._id)){
                        userHaved += `- ${users[j].name} (@${users[j].username}) - ${ConvertToPrice((await db.get(users[j].id)('club-typeclub'))!)} uah.\n📲${users[j].number}\n\n`;
                    }
                }

                if (userHaved === '\n\n<b>👉Зареєстровані користувачі</b>\n'){
                    userHaved = '';
                }

                let addString = results[i].count > 0 ? `<b>кількість доступних місць</b>: ${results[i].count}` : `❌ немає вільних місць ❌`;

                await ctx.reply(script.speakingClub.report.showClubTypeAdmin(i + 1, results[i].title, results[i].teacher, dbProcess.getDateClub(new Date(results[i].date)), results[i].time, addString, userHaved, results[i].link));
            }

            await ctx.reply('Виберіть номер шпраха для видалення:', {
                reply_markup: {
                    one_time_keyboard: true,
                    keyboard: results.map((result: any) => result._id).map((value : ObjectId, index : number) => {
                        return [{ text: `${index + 1}` }];
                    })
                }
            })

            await set('state')('DeleteClubAndCheckAction');
        }
        else if (data.text === 'так'){
            dbProcess.DeleteData(deleteItem);

            await ctx.telegram.sendMessage(dataItem!.teacher_id, `❌ ${dataItem!.teacher}, клуб ${dataItem!.title} (${dbProcess.getDateClub(new Date(dataItem!.date))} о ${dataItem!.time} 🇺🇦) був видалений адміністратором і його більше не існує.`);
            for (let i = 0; i < users.length; i++){
                if (await dbProcess.HasThisClubUser(users[i].id, dataItem!._id)){
                    await ctx.telegram.sendMessage(users[i].id, `❌ ${users[i].name}, Ви були видалені з клубу ${dataItem!.title} (${dbProcess.getDateClub(new Date(dataItem!.date))} о ${dataItem!.time} 🇺🇦), оскільки клуб був видалений.`);
                    await dbProcess.DeleteClubFromUser(users[i].id, deleteItem);
                }
            }

            await ctx.reply(`Шпрах клаб №${indexToDelete} успішно видалений.`, {
                reply_markup: {
                    one_time_keyboard: true,
                    keyboard: keyboards.spekingClubAdminPanel()
                },
            });

            await set('state')('RespondAdminActionAndRootChoose');
        }
        else if (data.text === 'ні'){
            await ctx.reply(`Поточна операція відмінена.`, {
                reply_markup: {
                    one_time_keyboard: true,
                    keyboard: keyboards.spekingClubAdminPanel()
                },
            });

            await set('state')('RespondAdminActionAndRootChoose');
        }
        else ctx.reply(script.errorException.chooseButtonError);
    })
}