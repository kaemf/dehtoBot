import { ObjectId } from "mongodb";
import { CheckException } from "../../../base/handlers/check";
import Key from "../../../base/values/changeKeyValue";
import { Message } from "../../../base/main/types";
import script from "../../general/script";
import keyboards from "../../keyboard/keyboards";
import { ConvertToPrice } from "../../process/convertPaymentPerLesson";

export default async function EditClub(onTextMessage: Message, onDocumentationMessage: Message, dbProcess: any, db: any) {
    onTextMessage('RespondKeyDataAndGetChanges', async(ctx, user, set, data) => {
        const results = await dbProcess.ShowAll();

        if (CheckException.BackRoot(data)){
            ctx.reply("Добренько, і що на цей раз?)", {
                reply_markup: {
                    one_time_keyboard: true,
                    keyboard: keyboards.spekingClubAdminPanel()
                }
            })

            await set('state')('RespondAdminActionAndRootChoose');
        }
        else if (CheckException.TextException(data) && !isNaN(parseInt(data.text)) && parseInt(data.text) >= 1 && parseInt(data.text) <= results.length){
            await set('AP_respondkeydata_clubid')((parseInt(data.text) - 1).toString());
            console.log(results[parseInt(data.text) - 1].title);

            ctx.reply("Який саме пункт тре змінити?", {
                reply_markup: {
                    one_time_keyboard: true,
                    keyboard: keyboards.adminPanelChangeClub()
                }
            });

            await set('state')('GetChangesAndChangeThis');
        }
        else ctx.reply(script.errorException.chooseButtonError);
    })

    // Change Process
    onTextMessage('GetChangesAndChangeThis', async(ctx, user, set, data) => {
        if (CheckException.BackRoot(data)){
            const results = await dbProcess.ShowAll(),
                users = await dbProcess.ShowAllUsers();
            
            for (let i = 0; i < results.length; i++) {
                let userHaved = '\n\n<b>👉Зареєстровані користувачі</b>\n';

                for (let j = 0; j < users.length; j++) {
                    if (await dbProcess.HasThisClubUser(users[j].id, results[i]._id)){
                        userHaved += `- ${users[j].name} (@${users[j].username}) - ${ConvertToPrice((await db.get(users[j].id)('club-typeclub'))!)} uah.\n📲${users[j].number}\n\n`;
                    }
                }

                if (userHaved === '\n\n<b>👉Зареєстровані користувачі</b>\n') userHaved = '';

                const addString = results[i].count > 0 ? `<b>кількість доступних місць</b>: ${results[i].count}` : `❌ немає вільних місць ❌`;

                await ctx.reply(script.speakingClub.report.showClubTypeAdmin(i + 1, results[i].title, results[i].teacher, dbProcess.getDateClub(new Date(results[i].date)), results[i].time, addString, userHaved, results[i].link));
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
        else if (Key(data.text) !== null){
            await set('AP_keyforchange')(Key(data.text)!);
            await set('AP_keyforchange_services')(data.text);

            switch (data.text) {
                case "Документація":
                    ctx.reply("Завантажте файл");
                    await set('state')('ChangeThisDocAndCheckThis');
                    break;

                case "Дата":
                    ctx.reply("Введіть день:");
                    await set('state')('ChangeDateDayAndGetChangeMonth');
                    break;

                case "Час":
                    ctx.reply('Введіть години');
                    await set('state')('ChangeTimeHourAndGetChangeMinute');
                    break;

                case "Викладач":
                    const users = await dbProcess.ShowAllUsers();
                    const teachers = [];

                    for(let i = 0; i < users.length; i++){
                        if (users[i].role === 'teacher'){
                            teachers.push([{text: users[i].name}])
                        }
                    }

                    ctx.reply('Виберіть викладача', {
                        reply_markup: {
                            one_time_keyboard: true,
                            keyboard: teachers
                        }
                    })

                    await set('state')('ChangeTeacherAndSubmit');
                    break;

                default:
                    ctx.reply("Введіть нові дані");
                    await set('state')('ChangeThisAndCheckThis');
                    break;
            }
        }
        else ctx.reply("Помилка", {
            reply_markup: {
                one_time_keyboard: true,
                keyboard: keyboards.adminPanelChangeClub()
            }
        });
    })

    onTextMessage('ChangeThisAndCheckThis', async(ctx, user, set, data) => {
        const results = await dbProcess.ShowAll();

        if (CheckException.BackRoot(data)){
            ctx.reply("Який саме пункт тре змінити?", {
                reply_markup: {
                    one_time_keyboard: true,
                    keyboard: keyboards.adminPanelChangeClub()
                }
            });

            await set('state')('GetChangesAndChangeThis');
        }
        else if (CheckException.TextException(data)){
            if (user['AP_keyforchange'] === 'count'){
                if (parseInt(data.text) > 5){
                    ctx.reply('Кількість можливих місць не може бути більше 5-ти');
                }
                else if (parseInt(data.text) < 0){
                    ctx.reply('Кількість можливих місць не може бути менше 0-я');
                }
                else{
                    await set('AP_keydatatochange')(data.text);
                
                    console.warn(results[parseInt(user['AP_respondkeydata_clubid'])].title);
                    await dbProcess.ChangeKeyData(results[parseInt(user['AP_respondkeydata_clubid'])], 'count', parseInt(data.text), true);

                    ctx.reply('Успішно виконана операція!', {
                        parse_mode: "Markdown",
                        reply_markup: {
                        one_time_keyboard: true,
                        keyboard: keyboards.spekingClubAdminPanel()
                        },
                    });

                    await set('state')('RespondAdminActionAndRootChoose');
                }
            }
            else{
                const keyForChange = user['AP_keyforchange'], 
                keyForChangeService = user['AP_keyforchange_services'];
        
                await set('AP_keydatatochange')(data.text);

                const object = results[parseInt(user['AP_respondkeydata_clubid'])],
                users = await dbProcess.ShowAllUsers();
                
                ctx.telegram.sendMessage(object!.teacher_id, `${object!.teacher}!\n\nХочемо вас повідомити, що на шпрах-клубі ${object!.title}, котрий на ${dbProcess.getDateClub(new Date(object!.date))} о ${object!.time} були змінені наступні дані:\n\n\n👉🏽Було змінено - ${keyForChangeService}\n✅Нові дані - ${data.text}`);
                for (let i = 0; i < users.length; i++){
                    if (await dbProcess.HasThisClubUser(users[i].id, object!._id)){
                        ctx.telegram.sendMessage(users[i].id, `${users[i].name}!\n\nХочемо вас повідомити, що на шпрах-клубі ${object!.title}, котрий на ${dbProcess.getDateClub(new Date(object!.date))} о ${object!.time} були змінені наступні дані:\n\n\n👉🏽Було змінено - ${keyForChangeService}\n✅Нові дані - ${data.text}`).then().catch((e) => {console.log(e)});
                    }
                }
                await dbProcess.ChangeKeyData(results[parseInt(user['AP_respondkeydata_clubid'])], keyForChange, data.text, true);

                ctx.reply('Успішно виконана операція!', {
                    reply_markup: {
                        one_time_keyboard: true,
                        keyboard: keyboards.spekingClubAdminPanel()
                    }
                });

                await set('state')('RespondAdminActionAndRootChoose');
            }
        }
        else ctx.reply('це не підтримується');
    })

    onDocumentationMessage('ChangeThisDocAndCheckThis', async(ctx, user, set, data) => {
        const results = await dbProcess.ShowAll();

        if (CheckException.BackRoot(data)){
            ctx.reply("Який саме пункт тре змінити?", {
                reply_markup: {
                one_time_keyboard: true,
                keyboard: keyboards.adminPanelChangeClub()
                }
            });

            await set('state')('GetChangesAndChangeThis');
        }
        else if (CheckException.FileException(data)){
            const keyForChange = user['AP_keyforchange'],
                object = results[parseInt(user['AP_respondkeydata_clubid']) - 1],
                users = await dbProcess.ShowAllUsers();

            console.log(object.title);

            await set('AP_keydatatochange')(data.text);
            await dbProcess.ChangeKeyData(object, keyForChange, data.file[0], true);
            ctx.telegram.sendDocument(object.teacher_id, data.file[0], {caption: `Хей!\n\n🤝🏽 Хочемо повідомити, що у клуба ${object.title}, котрий на ${dbProcess.getDateClub(new Date(object.date))} о ${object.time} було змінено документ із лексикою\n\nПросимо ознайомитись❤️`});

            for (let i = 0; i < users.length; i++){
                if (await dbProcess.HasThisClubUser(users[i].id, object!._id)){
                    await ctx.telegram.sendDocument(users[i].id, data.file[0], {caption: `Хей!\n\n🤝🏽 Хочемо повідомити, що у клуба ${object.title}, котрий на ${dbProcess.getDateClub(new Date(object.date))} о ${object.time} було змінено документ із лексикою\n\nПросимо ознайомитись❤️`});
                }
            }

            ctx.reply('Успішно виконана операція!', {
                reply_markup: {
                    one_time_keyboard: true,
                    keyboard: keyboards.spekingClubAdminPanel()
                },
            });

            await set('state')('RespondAdminActionAndRootChoose');
        }
        else ctx.reply('Формат файлу не є PDF');
    })

    onTextMessage('ChangeDateDayAndGetChangeMonth', async(ctx, user, set, data) => {
        if (CheckException.BackRoot(data)){
            ctx.reply("Який саме пункт тре змінити?", {
                reply_markup: {
                    one_time_keyboard: true,
                    keyboard: keyboards.adminPanelChangeClub()
                }
            });

            await set('state')('GetChangesAndChangeThis');
        }
        else if (CheckException.TextException(data) && dbProcess.isValidInput(data.text, false)){
            if (parseInt(data.text) <= 31 && parseInt(data.text) >= 1){
                await set('change_date_day')(data.text);

                ctx.reply("А тепер введіть місяць");
                await set('state')('ChangeDateMonthAndGetChangeYear');
            }
            else ctx.reply(`Перепрошую, це коли ${data.text} число?\n\nПовторіть, будь ласка, ще раз.`);
        }
        else ctx.reply('Це не схоже на день');
    })

    onTextMessage('ChangeDateMonthAndGetChangeYear', async(ctx, user, set, data) => {
        if (CheckException.BackRoot(data)){
            ctx.reply("Введіть день:");
            await set('state')('ChangeDateDayAndGetChangeMonth');
        }
        else if (CheckException.TextException(data) && dbProcess.isValidInput(data.text, false)){
            if (parseInt(data.text) <= 12 && parseInt(data.text) >=1){
                await set('change_date_month')(data.text);

                ctx.reply('І звісно рік:');
                await set('state')('ChangeDateYearAndSubmit');
            }
            else ctx.reply(`Впевнені, що є такий місяць, як ${data.text}?\n\nПовторіть, будь ласка, ще раз.`);
        }
        else ctx.reply('Це не схоже на місяць');
    })

    onTextMessage('ChangeDateYearAndSubmit', async(ctx, user, set, data) => {
        if (CheckException.BackRoot(data)){
            ctx.reply("А тепер введіть місяць");
            await set('state')('ChangeDateMonthAndGetChangeYear');
        }
        else if (CheckException.TextException(data) && dbProcess.isValidInput(data.text, true)){
            const year = new Date();

            if (new Date(`${parseInt(data.text)}-${user['change_date_month']}-${user['change_date_day']}`) >= new Date()){
                if (year.getFullYear() + 1 >= parseInt(data.text)){
                    await set('change_date_year')(data.text);
                    const currentItem = (await dbProcess.ShowAll()).map((result: any) => result._id),
                        object = await dbProcess.ShowData(currentItem[parseInt(user['AP_respondkeydata_clubid']) - 1]),
                        users = await dbProcess.ShowAllUsers();

                    await dbProcess.ChangeKeyData(object!, 'date', `${data.text}-${user['change_date_month']}-${user['change_date_day']}`, true)
                    await ctx.telegram.sendMessage(object!.teacher_id, `${object!.teacher}!\n\n➡️ Хочемо вас попередити, що клуб ${object!.title}, котрий ${dbProcess.getDateClub(new Date(object!.date))} о ${object!.time}, відтепер відбудеться ${dbProcess.getDateClub(new Date(`${data.text}-${user['change_date_month']}-${user['change_date_day']}`))} ${object!.time}\n\nДякуємо за розуміння❤️`)

                    for (let i = 0; i < users.length; i++){
                        if (await dbProcess.HasThisClubUser(users[i].id, object!._id)){
                            await ctx.telegram.sendMessage(users[i].id, `${users[i].name}!\n\n➡️ Хочемо попередити, що клубі ${object!.title}, котрий ${dbProcess.getDateClub(new Date(object!.date))} о ${object!.time}, відтепер відбудеться ${dbProcess.getDateClub(new Date(`${data.text}-${user['change_date_month']}-${user['change_date_day']}`))} ${object!.time}\n\nДякуємо за розуміння❤️`)
                        }
                    }

                    ctx.reply('Операція успішна!', {
                        reply_markup: {
                            one_time_keyboard: true,
                            keyboard: keyboards.spekingClubAdminPanel()
                        }
                    });

                    await set('state')('RespondAdminActionAndRootChoose');
                }
                else ctx.reply(`Ого, то це аж на такий рік переноситься клаб? В ${data.text}! Дуже цікаво!)\n\nПовторіть, будь ласка, ще раз`);
            }
            else ctx.reply('Мені здається вже ліпше видалити його, а не викидувати в спогади\n\nПовторіть, будь ласка, ще раз');
        }
        else ctx.reply('Це не схоже на рік');
    })

    onTextMessage('ChangeTimeHourAndGetChangeMinute', async(ctx, user, set, data) => {
        if (CheckException.BackRoot(data)){
            ctx.reply("Який саме пункт тре змінити?", {
                reply_markup: {
                    one_time_keyboard: true,
                    keyboard: keyboards.adminPanelChangeClub()
                }
            });

            await set('state')('GetChangesAndChangeThis');
        }
        else if (CheckException.TextException(data) && dbProcess.isValidInput(data.text, false)){
            if (parseInt(data.text) < 24 && parseInt(data.text) > 0){
                await set('change_time_hour')(data.text);
        
                ctx.reply('А тепер, будь ласка, хвилини');
                await set('state')('ChangeTimeMinuteAndSubmit');
            }
            else ctx.reply(`Скіки скіки? Ой... бабця не чує...\n\nПовторіть, будь ласка, ще раз`);
        }
        else ctx.reply('Це не схоже на час');
    })

    onTextMessage('ChangeTimeMinuteAndSubmit', async(ctx, user, set, data) => {
        if (CheckException.BackRoot(data)){
            ctx.reply('Введіть години');
            await set('state')('ChangeTimeHourAndGetChangeMinute');
        }
        else if (CheckException.TextException(data) && dbProcess.isValidInput(data.text, false)){
            if (parseInt(data.text) < 60 && parseInt(data.text) >= 0){
                await set('change_time_minute')(data.text);

                const currentItem = (await dbProcess.ShowAll()).map((result: any) => result._id),
                    object = await dbProcess.ShowData(currentItem[parseInt(user['AP_respondkeydata_clubid']) - 1]),
                    users = await dbProcess.ShowAllUsers();
        
                await dbProcess.ChangeKeyData(object!, 'time', `${user['change_time_hour']}:${data.text}`, true);
                await ctx.telegram.sendMessage(object!.teacher_id, `${object!.teacher}!\n\nХочемо попередити, що клуб ${object!.title}, котрий на ${dbProcess.getDateClub(new Date(object!.date))} о ${object!.time}, тепер буде проходити о ${user['change_time_hour']}:${data.text}\n\nУдачі❤️`)

                for (let i = 0; i < users.length; i++){
                    if (await dbProcess.HasThisClubUser(users[i].id, object!._id)){
                        await ctx.telegram.sendMessage(users[i].id, `${users[i].name}!\n\n➡️ Хочемо попередити, що клуб ${object!.title}, котрий на ${dbProcess.getDateClub(new Date(object!.date))} о ${object!.time}, тепер буде проходити о ${user['change_time_hour']}:${data.text}\n\nДякуємо за розуміння❤️`)
                    }
                }

                ctx.reply('Операція успішна!', {
                    reply_markup: {
                        one_time_keyboard: true,
                        keyboard: keyboards.spekingClubAdminPanel()
                    }
                });

                await set('state')('RespondAdminActionAndRootChoose');
            }
            else ctx.reply(`Та хай йому грець! Де це ви бачили ${data.text} хвилин?\n\nПовторіть, будь ласка, ще раз`);
        }
        else ctx.reply('не схоже на хвилини');
    })

    onTextMessage('ChangeTeacherAndSubmit', async(ctx, user, set, data) => {
        if (CheckException.BackRoot(data)){
            ctx.reply("Який саме пункт тре змінити?", {
                reply_markup: {
                one_time_keyboard: true,
                keyboard: keyboards.adminPanelChangeClub()
                }
            });

            await set('state')('GetChangesAndChangeThis');
        }
        else if (CheckException.TextException(data)){
            const users = await dbProcess.ShowAllUsers();
            const allTeachers = [];

            for(let i = 0; i < users.length; i++){
                if (users[i].role === 'teacher'){
                    allTeachers.push(users[i].name);
                }
            }

            if (allTeachers.includes(data.text)){
                const currentItem = (await dbProcess.ShowAll()).map((result: any) => result._id),
                    object = await dbProcess.ShowData(currentItem[parseInt(user['AP_respondkeydata_clubid']) - 1]),
                    teacher = await dbProcess.GetTeacherNameAndID(data.text, true);

                if (object!.teacher_id !== '' && object!.teacher_id !== undefined){
                    ctx.telegram.sendMessage(object!.teacher_id, `А хай йому грець!\n\nЯк викладач, Ви були видалені з клуба ${object!.title}\n\nПобачимося на наступних❤️`);
                }

                ctx.telegram.sendMessage(teacher[1], `Йоу!\n\nВи були встановлені викладачем на клубі ${object!.title}\n\nВдалого заняття🍓`);

                await dbProcess.ChangeKeyData(object!, 'teacher', teacher[0], true);
                await dbProcess.ChangeKeyData(object!, 'teacher_id', teacher[1], true);

                ctx.reply('Успішно виконана операція!', {
                    reply_markup: {
                        one_time_keyboard: true,
                        keyboard: keyboards.spekingClubAdminPanel()
                    }
                })

                await set('state')('ActionClubRespondAndRootAction');
            }
            else{
                const users = await dbProcess.ShowAllUsers();
                const teachers = [];

                for(let i = 0; i < users.length; i++){
                    if (users[i].role === 'teacher'){
                        teachers.push([{text: users[i].name}])
                    }
                }

                ctx.reply('Такого викладача не існує', {
                    reply_markup: {
                        one_time_keyboard: true,
                        keyboard: teachers
                    }
                })
            }
        }
        else{
            const users = await dbProcess.ShowAllUsers();
                const teachers = [];

                for(let i = 0; i < users.length; i++){
                    if (users[i].role === 'teacher'){
                        teachers.push([{text: users[i].name}])
                    }
                }

                ctx.reply('Такого викладача не існує', {
                    reply_markup: {
                        one_time_keyboard: true,
                        keyboard: teachers
                    }
                })
            }
    })
}