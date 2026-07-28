import { CheckException } from "../../../base/handlers/check";
import DateRecord, { Time } from "../../../base/handlers/getTime";
import { Message } from "../../../base/main/types";
import script from "../../general/script";
import keyboards from "../../keyboard/keyboards";
import { inlineEventAnnouncementClub } from "../../keyboard/paymentButtons";
import { DateProcess, TimeProcess, isTimeNotInPast, DateProcessToPresentView, UniversalSingleDataProcess } from "../../process/dateAndTimeProcess";

export default async function CreateClub(onTextMessage: Message, onDocumentationMessage: Message, dbProcess: any) {
    onTextMessage('ADD_RespondTitleAndGetTeacher', async(ctx, user, set, data) => {
        if (CheckException.BackRoot(data)){
            ctx.reply("добренько, і що на цей раз?)", {
                reply_markup: {
                one_time_keyboard: true,
                keyboard: keyboards.spekingClubAdminPanel()
                },
            })

            await set('state')('RespondAdminActionAndRootChoose');
        }
        else if (CheckException.TextException(data)){
            await set('AP_title')(data.text);

            const users = await dbProcess.ShowAllUsers();
            const keyboard = [];

            for (let i = 0; i < users.length; i++){
                if (users[i].role === 'teacher'){
                    keyboard.push([{ text: users[i].name }]);
                }
            }

            ctx.reply('вчитель:', {
                reply_markup: {
                    one_time_keyboard: true,
                    keyboard: keyboard
                }
            });
            await set('state')('ADD_RespondTeacherAndGetDate');
        }
        else ctx.reply(script.errorException.textGettingError.defaultException);
    })

    onTextMessage('ADD_RespondTeacherAndGetDate', async(ctx, user, set, data) => {
        if (CheckException.BackRoot(data)){
            ctx.reply("тема:");
            await set('state')('ADD_RespondTitleAndGetTeacher');
        }
        else if (CheckException.TextException(data)){
            if (await dbProcess.GetTeacherBool(data.text)){
                const teacher = await dbProcess.GetTeacherNameAndID(data.text, true);
                await set("AP_teacher_name")(teacher[0]);
                await set("AP_teacher_id")(teacher[1]);
        
                ctx.reply(`вкажіть день, місяць та рік у форматі:\n${DateRecord()}`);
                await set('state')('ADD_RespondDateAndGetCheckThis');
            }
            else{
                const users = await dbProcess.ShowAllUsers();
                const keyboard = [];

                for (let i = 0; i < users.length; i++){
                    if (users[i].role === 'teacher'){
                        keyboard.push([{ text: users[i].name }]);
                    }
                }

                ctx.reply('виберіть, будь ласка вчителя', {
                    reply_markup: {
                        one_time_keyboard: true,
                        keyboard: keyboard
                    }
                })
            }
        }
        else ctx.reply(script.errorException.chooseButtonError);
    })

    onTextMessage('ADD_RespondDateAndGetCheckThis', async(ctx, user, set, data) => {
        if (CheckException.BackRoot(data)){
            const users = await dbProcess.ShowAllUsers();
            const keyboard = [];

            for (let i = 0; i < users.length; i++){
                if (users[i].role === 'teacher'){
                    keyboard.push([{ text: users[i].name }]);
                }
            }

            ctx.reply('вчитель:', {
                reply_markup: {
                    one_time_keyboard: true,
                    keyboard: keyboard
                }
            });

            await set('state')('ADD_RespondTeacherAndGetDate');
        }
        else if (CheckException.TextException(data)){
            const date = DateProcess(data.text);

            if (date[0] === 'date_uncorrect'){
                ctx.reply('вибачте, але ви не правильно ввели дату :( повторіть, будь ласка, ще раз');
            }
            else if (date[0] === 'format_of_date_uncorrect'){
                ctx.reply('перепрошую, але формат введеної вами дати не є корректним :(\n\nслідуйте, будь ласка, за данним прикладом ' + DateRecord());
            }
            else{
                await set('AP_date')(date[1]);
                ctx.reply(`вкажіть години та хвилини за Києвом 🇺🇦 у форматі: ${Time()}`);
                await set('state')('ADD_RespondTimeAndGetCount');
            }
        }
        else ctx.reply('це повинна бути двухзначна цифра');
    })

    onTextMessage('ADD_RespondTimeAndGetCount', async(ctx, user, set, data) => {
        if (CheckException.BackRoot(data)){
            ctx.reply(`вкажіть день, місяць та рік у форматі:\n${DateRecord()}`);
            await set('state')('ADD_RespondDateAndGetCheckThis');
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
                if (isTimeNotInPast(user['AP_date'], time)){
                await set('AP_time')(time);
                ctx.reply('кількість місць:');
                await set('state')('ADD_RespondCountAndGetLink');
                }
                else ctx.reply(`час не піддається магії наших можливостей, але ми можемо зробити ваш час разом з нами неймовірним. приєднуйтесь до нас і дивіться, куди нас заведе часова стрілка! а саме на дату з форматом ${Time()}`);
            }
        }
        else ctx.reply('це повинна бути чотрьохзначна цифра');
    })

    onTextMessage('ADD_RespondCountAndGetLink', async(ctx, user, set, data) => {
        if (CheckException.BackRoot(data)){
            const date = DateProcess((DateProcessToPresentView(user['AP_date']))[1]);

            if (date[0] === 'date_uncorrect'){
                ctx.reply('вибачте, але ви не правильно ввели дату :( повторіть, будь ласка, ще раз');
            }
            else if (date[0] === 'format_of_date_uncorrect'){
                ctx.reply('перепрошую, але формат введеної вами дати не є корректним :(\n\nслідуйте, будь ласка, за данним прикладом 19.03.2024');
            }
            else{
                ctx.reply(`вкажіть години та хвилини за Києвом 🇺🇦 у форматі: ${Time()}`);
                await set('state')('ADD_RespondTimeAndGetCount');
            }
        }
        else if (CheckException.TextException(data)){
            if (parseInt(data.text) <= 5 && parseInt(data.text) > 0){
                await set('AP_count')(data.text);
        
                ctx.reply('документація:');
                await set('state')('ADD_RespondDocumentationAndGetLink');
            }
            else{
                ctx.reply('кількість місць не може бути більше 5-ти');
            }
        }
        else ctx.reply(script.errorException.textGettingError.defaultException);
    })

    onDocumentationMessage('ADD_RespondDocumentationAndGetLink', async(ctx, user, set, data) => {
        if (CheckException.BackRoot(data)){
            ctx.reply('кількість місць:');
            await set('state')('ADD_RespondCountAndGetLink');
        }
        else if (CheckException.FileException(data)){
            await set('AP_documentation')(data.file[0]);

            ctx.reply('посилання:');
            await set('state')('ADD_RespondLinkAndCheckRight');
        }
        else ctx.reply('це не схоже на файл типу PDF');
    })

    onTextMessage('ADD_RespondLinkAndCheckRight', async(ctx, user, set, data) => {
        const datePart = new Date(user['AP_date']);

        if (CheckException.BackRoot(data)){
            ctx.reply('документація:');
            await set('state')('ADD_RespondDocumentationAndGetLink');
        }
        else if (CheckException.TextException(data)){
            await set('AP_link')(data.text);

            await ctx.reply(script.speakingClub.report.checkClub(
                user['AP_title'],
                user['AP_teacher_name'],
                `${UniversalSingleDataProcess(datePart, 'day_of_week')}, ${UniversalSingleDataProcess(datePart, 'day')} ${UniversalSingleDataProcess(datePart, 'month')}, ${UniversalSingleDataProcess(datePart, 'year')}`,
                user['AP_time'],
                data.text, 
                parseInt(user['AP_count']))
            )

            await ctx.reply("все вірно?", {
                parse_mode: "HTML",
                reply_markup: {
                one_time_keyboard: true,
                keyboard: keyboards.yesNo()
                },
            })

            await set('state')('ADD_CheckHandlerAndRoot');
        }
        else ctx.reply(script.errorException.textGettingError.defaultException);
    })

    onTextMessage('ADD_CheckHandlerAndRoot', async(ctx, user, set, data) => {
        const users = await dbProcess.ShowAllUsers();

        if (CheckException.BackRoot(data)){
            ctx.reply('посилання:');
            await set('state')('ADD_RespondLinkAndCheckRight');
        }
        else if (data.text === 'так'){
            const toWrite = {
                title: user['AP_title'],
                teacher: user['AP_teacher_name'],
                teacher_id: user['AP_teacher_id'],
                date: user['AP_date'],
                time: user['AP_time'],
                count: parseInt(user['AP_count']),
                link: user['AP_link'],
                documentation: user['AP_documentation']
            },
            currentData = await dbProcess.AddData(toWrite);

            for (let i = 0; i < users.length; i++){
                const inline = inlineEventAnnouncementClub(users[i].id, currentData.insertedId.toString());
                ctx.telegram.sendMessage(users[i].id, script.speakingClub.report.announcementClub(toWrite.title,
                    toWrite.teacher, dbProcess.getDateClub(new Date(toWrite.date)), toWrite.time), 
                    {reply_markup: {inline_keyboard: inline}}
                )
            }

            ctx.telegram.sendMessage(user['AP_teacher_id'], `Ви були додані на клуб ${toWrite.title}`);
            await ctx.reply('Успішно додано!', {
                reply_markup: {
                    one_time_keyboard: true,
                    keyboard: keyboards.spekingClubAdminPanel()
                }
            })
            
            await set('state')('RespondAdminActionAndRootChoose');
        }
        else if (data.text === 'ні'){
            ctx.reply('що саме не так?', {
                reply_markup: {
                    one_time_keyboard: true,
                    keyboard: keyboards.checkCorrectCollectedDataWhileAddingClub()
                }
            })

            await set('state')('CheckCorrectCollectedDataWhileAddingClub');
        }
        else{
            ctx.reply(script.errorException.chooseButtonError, {
                reply_markup: {
                    one_time_keyboard: true,
                    keyboard: keyboards.yesNo()
                }
            })
        }
    })

    onTextMessage('CheckCorrectCollectedDataWhileAddingClub', async(ctx, user, set, data) => {
        if (CheckException.BackRoot(data)){
            const datePart = new Date(user['AP_date']);

            await ctx.reply(script.speakingClub.report.checkClub(
                user['AP_title'],
                user['AP_teacher_name'],
                `${UniversalSingleDataProcess(datePart, 'day_of_week')}, ${UniversalSingleDataProcess(datePart, 'day')} ${UniversalSingleDataProcess(datePart, 'month')}, ${UniversalSingleDataProcess(datePart, 'year')}`,
                user['AP_time'],
                user['AP_link'], 
                parseInt(user['AP_count']))
            )

            await ctx.reply("все вірно?", {
                reply_markup: {
                    one_time_keyboard: true,
                    keyboard: keyboards.yesNo()
                },
            })

            await set('state')('ADD_CheckHandlerAndRoot');
        }
        else{
            switch(data.text){
                case "Тема":
                    ctx.reply("тема:");
                    await set('CheckCorrectCollectedDataWhileAddingClub_Choose')('Тема');
                    await set('state')('CheckCorrectCollectedDataWhileAddingClubHandler');
                    break;

                case "Викладач":
                    const users = await dbProcess.ShowAllUsers();
                    const keyboard = [];

                    for (let i = 0; i < users.length; i++){
                        if (users[i].role === 'teacher'){
                            keyboard.push([{ text: users[i].name }]);
                        }
                    }

                    ctx.reply('виберіть, будь ласка вчителя', {
                        reply_markup: {
                            one_time_keyboard: true,
                            keyboard: keyboard
                        }
                    })

                    await set('CheckCorrectCollectedDataWhileAddingClub_Choose')('Викладач');
                    await set('state')('CheckCorrectCollectedDataWhileAddingClubHandler');
                    break;

                case "Дата":
                    ctx.reply(`вкажіть день, місяць та рік у форматі:\n${DateRecord()}`);
                    await set('CheckCorrectCollectedDataWhileAddingClub_Choose')('Дата');
                    await set('state')('CheckCorrectCollectedDataWhileAddingClubHandler');
                    break;

                case "Час":
                    ctx.reply(`вкажіть години та хвилини за Києвом 🇺🇦 у форматі: ${Time()}`);
                    await set('CheckCorrectCollectedDataWhileAddingClub_Choose')('Час');
                    await set('state')('CheckCorrectCollectedDataWhileAddingClubHandler');
                    break;

                case "Місця":
                    ctx.reply('кількість місць:');
                    await set('CheckCorrectCollectedDataWhileAddingClub_Choose')('Місця');
                    await set('state')('CheckCorrectCollectedDataWhileAddingClubHandler');
                    break;

                case "Посилання":
                    ctx.reply('посилання:');
                    await set('CheckCorrectCollectedDataWhileAddingClub_Choose')('Посилання');
                    await set('state')('CheckCorrectCollectedDataWhileAddingClubHandler');
                    break;

                case "Документація":
                    ctx.reply('документація:');
                    await set('CheckCorrectCollectedDataWhileAddingClub_Choose')('Документація');
                    await set('state')('CheckCorrectCollectedDataWhileAddingClubHandlerDocumentaion');
                    break;

                case "Все спочатку":
                    ctx.reply("тема:");
                    await set('state')('ADD_RespondTitleAndGetTeacher');
                    break;
            }
        }
    })

    onTextMessage('CheckCorrectCollectedDataWhileAddingClubHandler', async(ctx, user, set, data) => {
        if (CheckException.BackRoot(data)){
            ctx.reply('що саме не так?', {
                reply_markup: {
                    one_time_keyboard: true,
                    keyboard: keyboards.checkCorrectCollectedDataWhileAddingClub()
                }
            })

            await set('state')('CheckCorrectCollectedDataWhileAddingClub');
        }
        else{
            const datePart = new Date(user['AP_date']);

            switch(user['CheckCorrectCollectedDataWhileAddingClub_Choose']){
                case "Тема":
                    await set('AP_title')(data.text);
                    await ctx.reply(script.speakingClub.report.checkClub(
                        user['AP_title'],
                        user['AP_teacher_name'],
                        `${UniversalSingleDataProcess(datePart, 'day_of_week')}, ${UniversalSingleDataProcess(datePart, 'day')} ${UniversalSingleDataProcess(datePart, 'month')}, ${UniversalSingleDataProcess(datePart, 'year')}`,
                        user['AP_time'],
                        user['AP_link'], 
                        parseInt(user['AP_count'])))
                    await ctx.reply("все вірно?", {
                        parse_mode: "HTML",
                        reply_markup: {
                        one_time_keyboard: true,
                        keyboard: keyboards.yesNo()
                        },
                    })
                
                    await set('state')('ADD_CheckHandlerAndRoot');
                    break;

                case "Викладач":
                    if (await dbProcess.GetTeacherBool(data.text)){
                        const teacher = await dbProcess.GetTeacherNameAndID(data.text, true);
                        await set("AP_teacher_name")(teacher[0]);
                        await set("AP_teacher_id")(teacher[1]);
                
                        await ctx.reply(script.speakingClub.report.checkClub(
                            user['AP_title'],
                            teacher[0],
                            `${UniversalSingleDataProcess(datePart, 'day_of_week')}, ${UniversalSingleDataProcess(datePart, 'day')} ${UniversalSingleDataProcess(datePart, 'month')}, ${UniversalSingleDataProcess(datePart, 'year')}`,
                            user['AP_time'],
                            user['AP_link'], 
                            parseInt(user['AP_count']))
                        )

                        await ctx.reply("все вірно?", {
                            reply_markup: {
                                one_time_keyboard: true,
                                keyboard: keyboards.yesNo()
                            },
                        })
                
                        await set('state')('ADD_CheckHandlerAndRoot');
                    }
                    else{
                        const users = await dbProcess.ShowAllUsers();
                        const keyboard = [];
                
                        for (let i = 0; i < users.length; i++){
                            if (users[i].role === 'teacher'){
                                keyboard.push([{ text: users[i].name }]);
                            }
                        }

                        ctx.reply('виберіть, будь ласка вчителя', {
                            reply_markup: {
                                one_time_keyboard: true,
                                keyboard: keyboard
                            }
                        })
                    }
                    await set('state')('CheckCorrectCollectedDataWhileAddingClubHandler');
                    break;

                case "Дата":
                    const date = DateProcess(data.text);

                    if (date[0] === 'date_uncorrect'){
                        ctx.reply('вибачте, але ви не правильно ввели дату :( повторіть, будь ласка, ще раз');
                    }
                    else if (date[0] === 'format_of_date_uncorrect'){
                        ctx.reply('перепрошую, але формат введеної вами дати не є корректним :(\n\nслідуйте, будь ласка, за данним прикладом 19.03.2024');
                    }
                    else await set('AP_date')(date[1]);

                    await ctx.reply(script.speakingClub.report.checkClub(
                        user['AP_title'],
                        user['AP_teacher_name'],
                        `${UniversalSingleDataProcess(new Date(date[1]), 'day_of_week')}, ${UniversalSingleDataProcess(new Date(date[1]), 'day')} ${UniversalSingleDataProcess(new Date(date[1]), 'month')}, ${UniversalSingleDataProcess(new Date(date[1]), 'year')}`,
                        user['AP_time'],
                        user['AP_link'], 
                        parseInt(user['AP_count']))
                    )

                    await ctx.reply("все вірно?", {
                        reply_markup: {
                            one_time_keyboard: true,
                            keyboard: keyboards.yesNo()
                        },
                    })
                
                    await set('state')('ADD_CheckHandlerAndRoot');
                    break;

                case "Час":
                    const time = TimeProcess(data.text);

                    if (time === 'time_uncorrect'){
                        ctx.reply('боженьки.. ви ввели не правильний час...\n\nповторіть, будь ласка, ще раз :)')
                    }
                    else if (time === 'format_of_time_uncorrect'){
                        ctx.reply(`от халепа.. ви ввели час в неправильному форматі, якщо то взагалі час\nслідуйте цьому формату ${Time()}\n\nповторіть, будь ласка, ще раз :)`)
                    }
                    else isTimeNotInPast(user['AP_date'], time) ? await set('AP_time')(time) : ctx.reply('ви ввели час, який вже минув, повторіть, будь ласка, ще раз :)');
                    
                    await ctx.reply(script.speakingClub.report.checkClub(
                        user['AP_title'],
                        user['AP_teacher_name'],
                        `${UniversalSingleDataProcess(datePart, 'day_of_week')}, ${UniversalSingleDataProcess(datePart, 'day')} ${UniversalSingleDataProcess(datePart, 'month')}, ${UniversalSingleDataProcess(datePart, 'year')}`,
                        time,
                        user['AP_link'], 
                        parseInt(user['AP_count']))
                    )

                    await ctx.reply("все вірно?", {
                        reply_markup: {
                            one_time_keyboard: true,
                            keyboard: keyboards.yesNo()
                        },
                    })
                
                    await set('state')('ADD_CheckHandlerAndRoot');
                    break;

                case "Місця":
                    if (parseInt(data.text) <= 5 && parseInt(data.text) > 0){
                        await set('AP_count')(data.text);
                        await ctx.reply(script.speakingClub.report.checkClub(
                            user['AP_title'],
                            user['AP_teacher_name'],
                            `${UniversalSingleDataProcess(datePart, 'day_of_week')}, ${UniversalSingleDataProcess(datePart, 'day')} ${UniversalSingleDataProcess(datePart, 'month')}, ${UniversalSingleDataProcess(datePart, 'year')}`,
                            user['AP_time'],
                            user['AP_link'], 
                            parseInt(data.text)
                        ))

                        await ctx.reply("все вірно?", {
                            reply_markup: {
                                one_time_keyboard: true,
                                keyboard: keyboards.yesNo()
                            }
                        })
                
                        await set('state')('ADD_CheckHandlerAndRoot');
                    }
                    else ctx.reply('кількість місць не може бути більше 5-ти');
                    break;

                case "Посилання":
                    await set('AP_link')(data.text);
                    await ctx.reply(script.speakingClub.report.checkClub(
                        user['AP_title'],
                        user['AP_teacher_name'],
                        `${UniversalSingleDataProcess(datePart, 'day_of_week')}, ${UniversalSingleDataProcess(datePart, 'day')} ${UniversalSingleDataProcess(datePart, 'month')}, ${UniversalSingleDataProcess(datePart, 'year')}`,
                        user['AP_time'],
                        data.text, 
                        parseInt(user['AP_count']))
                    )

                    await ctx.reply("все вірно?", {
                        reply_markup: {
                            one_time_keyboard: true,
                            keyboard: keyboards.yesNo()
                        }
                    })
                
                    await set('state')('ADD_CheckHandlerAndRoot');
                    break;
            }
        }
    })

    onDocumentationMessage('CheckCorrectCollectedDataWhileAddingClubHandlerDocumentaion', async(ctx, user, set, data) => {
        if (CheckException.BackRoot(data)){
            ctx.reply('що саме не так?', {
                reply_markup: {
                    one_time_keyboard: true,
                    keyboard: keyboards.checkCorrectCollectedDataWhileAddingClub()
                }
            })

            await set('state')('CheckCorrectCollectedDataWhileAddingClub');
        }
        else if (CheckException.FileException(data)){
            await set('AP_documentation')(data.file[0]);

            const datePart = new Date(user['AP_date']);

            await ctx.reply(script.speakingClub.report.checkClub(
                user['AP_title'],
                user['AP_teacher_name'],
                `${UniversalSingleDataProcess(datePart, 'day_of_week')}, ${UniversalSingleDataProcess(datePart, 'day')} ${UniversalSingleDataProcess(datePart, 'month')}, ${UniversalSingleDataProcess(datePart, 'year')}`,
                user['AP_time'],
                data.text, 
                parseInt(user['AP_count']))
            )

            await ctx.reply("все вірно?", {
                reply_markup: {
                    one_time_keyboard: true,
                    keyboard: keyboards.yesNo()
                },
            })

            await set('state')('ADD_CheckHandlerAndRoot');
        }
        else ctx.reply('це не схоже на файл типу PDF');
    })
}