import { CheckException } from "../../../base/handlers/check";
import { Message } from "../../../base/main/types";
import { devChat } from "../../general/chats";
import script from "../../general/script";
import keyboards from "../../keyboard/keyboards";
import { inlineGoToDetaskSolution } from "../../keyboard/paymentButtons";

export default async function Teacher(onTextMessage: Message, dbProcess: any) {
        onTextMessage('TeachersSetTasksHandler', async(ctx, user, set, data) => {
        if (CheckException.BackRoot(data)){
            const userObject = await dbProcess.ShowOneUser(ctx?.chat?.id ?? -1);

            ctx.reply(script.entire.chooseFunction, {
                reply_markup: {
                    one_time_keyboard: true,
                    keyboard: keyboards.mainMenu(ctx?.chat?.id ?? -1, userObject && userObject!.role !== undefined && userObject!.role !== null ? userObject!.role : 'guest')
                }
            })

            await set('state')('FunctionRoot');
        }
        else if (data.text === 'Обрати студента'){
            const teacher = await dbProcess.ShowOneUser(ctx?.chat?.id ?? -1),
                teacherStudents = teacher!.registered_students;

            if (teacherStudents){
                const students = [];

                for(let i = 0; i < teacherStudents.length; i++){
                    students.push([{ text: (await dbProcess.ShowOneUser(teacherStudents[i]))!.name }]);
                }

                ctx.reply('оберіть студента, якому ви хочете надіслати завдання', {
                    reply_markup: {
                        one_time_keyboard: true,
                        keyboard: students
                    }
                })

                await set('state')('TeachersChooseStudentHandler');
            }
            else ctx.reply('на жаль... у вас немає активних студентів :(');
        }
        else if (CheckException.TextException(data)){
            await set('teacher_content_detask')(`${user['teacher_content_detask'] ? `${user['teacher_content_detask']}§` : ''}${data.text}`);
            if (user['detask_teacher_temp_message_continue']) await ctx.deleteMessage(parseInt(user['detask_teacher_temp_message_continue'])).then().catch((err) => console.log(err));

            const temp_message_continue = await ctx.reply(script.deTask.finalOrMore, {
                reply_markup: {
                    one_time_keyboard: true,
                    keyboard: keyboards.deTaskTeacherFirstAttempt()
                }
            });

            await set('detask_teacher_temp_message_continue')(`${temp_message_continue.message_id}`);
        }
        else if (CheckException.FileException(data)){
            await set('teacher_filecontent_detask')(`${user['teacher_filecontent_detask'] ? `${user['teacher_filecontent_detask']}§` : ''}${data.file[0]};${data.file[1]}`);
            await set('teacher_typeofcontent_detask')(`${user['teacher_typeofcontent_detask'] ? `${user['teacher_typeofcontent_detask']},` : ''}file`);

            if (user['detask_teacher_temp_message_continue']) await ctx.deleteMessage(parseInt(user['detask_teacher_temp_message_continue'])).then().catch((err) => console.log(err));

            const temp_message_continue = await ctx.reply(script.deTask.finalOrMore, {
                reply_markup: {
                    one_time_keyboard: true,
                    keyboard: keyboards.deTaskTeacherFirstAttempt()
                }
            });

            await set('detask_teacher_temp_message_continue')(`${temp_message_continue.message_id}`);
        }
        else if (CheckException.LocationException(data)){
            await set('teacher_filecontent_detask')(`${user['teacher_filecontent_detask'] ? `${user['teacher_filecontent_detask']}§` : ''}${data.location[0]};${data.location[1]}`);
            await set('teacher_typeofcontent_detask')(`${user['teacher_typeofcontent_detask'] ? `${user['teacher_typeofcontent_detask']},` : ''}location`);

            if (user['detask_teacher_temp_message_continue']) await ctx.deleteMessage(parseInt(user['detask_teacher_temp_message_continue'])).then().catch((err) => console.log(err));

            const temp_message_continue = await ctx.reply(script.deTask.finalOrMore, {
                reply_markup: {
                    one_time_keyboard: true,
                    keyboard: keyboards.deTaskTeacherFirstAttempt()
                }
            });

            await set('detask_teacher_temp_message_continue')(`${temp_message_continue.message_id}`);
        }
        else if (CheckException.PhoneException(data)){
            await set('teacher_content_detask')(`${user['teacher_content_detask'] ? `${user['teacher_content_detask']}§` : ''}${data.phone_number[0]};${data.phone_number[1]}`);

            if (user['detask_teacher_temp_message_continue']) await ctx.deleteMessage(parseInt(user['detask_teacher_temp_message_continue'])).then().catch((err) => console.log(err));

            const temp_message_continue = await ctx.reply(script.deTask.finalOrMore, {
                reply_markup: {
                    one_time_keyboard: true,
                    keyboard: keyboards.deTaskTeacherFirstAttempt()
                }
            });

            await set('detask_teacher_temp_message_continue')(`${temp_message_continue.message_id}`);
        }
        else if (CheckException.PhotoException(data)){
            await set('teacher_filecontent_detask')(`${user['teacher_filecontent_detask'] ? `${user['teacher_filecontent_detask']}§` : ''}${data.photo[0]};${data.photo[1]}`);
            await set('teacher_typeofcontent_detask')(`${user['teacher_typeofcontent_detask'] ? `${user['teacher_typeofcontent_detask']},` : ''}photo`);

            if (user['detask_teacher_temp_message_continue']) await ctx.deleteMessage(parseInt(user['detask_teacher_temp_message_continue'])).then().catch((err) => console.log(err));

            const temp_message_continue = await ctx.reply(script.deTask.finalOrMore, {
                reply_markup: {
                    one_time_keyboard: true,
                    keyboard: keyboards.deTaskTeacherFirstAttempt()
                }
            });

            await set('detask_teacher_temp_message_continue')(`${temp_message_continue.message_id}`);
        }
        else if (CheckException.StickerException(data)){
            await set('teacher_filecontent_detask')(`${user['teacher_filecontent_detask'] ? `${user['teacher_filecontent_detask']}§` : ''}${data.stickers}`);
            await set('teacher_typeofcontent_detask')(`${user['teacher_typeofcontent_detask'] ? `${user['teacher_typeofcontent_detask']},` : ''}sticker`);

            if (user['detask_teacher_temp_message_continue']) await ctx.deleteMessage(parseInt(user['detask_teacher_temp_message_continue'])).then().catch((err) => console.log(err));

            const temp_message_continue = await ctx.reply(script.deTask.finalOrMore, {
                reply_markup: {
                    one_time_keyboard: true,
                    keyboard: keyboards.deTaskTeacherFirstAttempt()
                }
            });

            await set('detask_teacher_temp_message_continue')(`${temp_message_continue.message_id}`);
        }
        else if (CheckException.VideoException(data)){
            await set('teacher_filecontent_detask')(`${user['teacher_filecontent_detask'] ? `${user['teacher_filecontent_detask']}§` : ''}${data.video[0]};${data.video[1]}`);
            await set('teacher_typeofcontent_detask')(`${user['teacher_typeofcontent_detask'] ? `${user['teacher_typeofcontent_detask']}` : ''}video`);

            if (user['detask_teacher_temp_message_continue']) await ctx.deleteMessage(parseInt(user['detask_teacher_temp_message_continue'])).then().catch((err) => console.log(err));

            const temp_message_continue = await ctx.reply(script.deTask.finalOrMore, {
                reply_markup: {
                    one_time_keyboard: true,
                    keyboard: keyboards.deTaskTeacherFirstAttempt()
                }
            });

            await set('detask_teacher_temp_message_continue')(`${temp_message_continue.message_id}`);
        }
        else if (CheckException.AudioException(data)){
            await set('teacher_filecontent_detask')(`${user['teacher_filecontent_detask'] ? `${user['teacher_filecontent_detask']}§` : ''}${data.audio}`);
            await set('teacher_typeofcontent_detask')(`${user['teacher_typeofcontent_detask'] ? `${user['teacher_typeofcontent_detask']},` : ''}audio`);

            if (user['detask_teacher_temp_message_continue']) await ctx.deleteMessage(parseInt(user['detask_teacher_temp_message_continue'])).then().catch((err) => console.log(err));

            const temp_message_continue = await ctx.reply(script.deTask.finalOrMore, {
                reply_markup: {
                    one_time_keyboard: true,
                    keyboard: keyboards.deTaskTeacherFirstAttempt()
                }
            });

            await set('detask_teacher_temp_message_continue')(`${temp_message_continue.message_id}`);
        }
        else if (CheckException.VoiceException(data)){
            await set('teacher_filecontent_detask')(`${user['teacher_filecontent_detask'] ? `${user['teacher_filecontent_detask']}§` : ''}${data.voice}`);
            await set('teacher_typeofcontent_detask')(`${user['teacher_typeofcontent_detask'] ? `${user['teacher_typeofcontent_detask']},` : ''}voice`);

            if (user['detask_teacher_temp_message_continue']) await ctx.deleteMessage(parseInt(user['detask_teacher_temp_message_continue'])).then().catch((err) => console.log(err));

            const temp_message_continue = await ctx.reply(script.deTask.finalOrMore, {
                reply_markup: {
                    one_time_keyboard: true,
                    keyboard: keyboards.deTaskTeacherFirstAttempt()
                }
            });

            await set('detask_teacher_temp_message_continue')(`${temp_message_continue.message_id}`);
        }
        else if (CheckException.VideoNoteException(data)){
            await set('teacher_filecontent_detask')(`${user['teacher_filecontent_detask'] ? `${user['teacher_filecontent_detask']}§` : ''}${data.video_circle}`);
            await set('teacher_typeofcontent_detask')(`${user['teacher_typeofcontent_detask'] ? `${user['teacher_typeofcontent_detask']},` : ''}video_circle`);

            if (user['detask_teacher_temp_message_continue']) await ctx.deleteMessage(parseInt(user['detask_teacher_temp_message_continue'])).then().catch((err) => console.log(err));

            const temp_message_continue = await ctx.reply(script.deTask.finalOrMore, {
                reply_markup: {
                    one_time_keyboard: true,
                    keyboard: keyboards.deTaskTeacherFirstAttempt()
                }
            });

            await set('detask_teacher_temp_message_continue')(`${temp_message_continue.message_id}`);
        }
        else ctx.reply('помилка(\n\nсхоже ви надіслали не підтримуваний тип повідомлення або ж тицьнули не туди')
    })

    onTextMessage('TeachersChooseStudentHandler', async(ctx, user, set, data) => {
        const teacher = await dbProcess.ShowOneUser(ctx?.chat?.id ?? -1),
            teacherStudents = teacher!.registered_students;
        const students = [],
            studentsKeyboard = [];

        for(let i = 0; i < teacherStudents.length; i++){
            students.push((await dbProcess.ShowOneUser(teacherStudents[i]))!.name);
            studentsKeyboard.push([{ text: (await dbProcess.ShowOneUser(teacherStudents[i]))!.name }])
        }

        if (students.includes(data.text)){
            const userID = await dbProcess.GetUserIDByName(data.text);

            if (userID){
                const userObject = await dbProcess.ShowOneUser(userID),
                    previousTask = userObject!.detask ? userObject!.detask : false,
                    inline = inlineGoToDetaskSolution(userID);
                
                await dbProcess.WriteNewDeTask(
                    ctx?.chat?.id ?? -1, 
                    userID,
                    user['teacher_content_detask'] ? user['teacher_content_detask'].split('§') : false,
                    user['teacher_filecontent_detask'] ? user['teacher_filecontent_detask'].split('§') : false,
                    user['teacher_typeofcontent_detask'] ? user['teacher_typeofcontent_detask'].split(',') : false
                )

                ctx.reply(`✅ завдання успішно надіслано ${(await dbProcess.ShowOneUser(userID))!.name}`, {
                    reply_markup: {
                        one_time_keyboard: true,
                        keyboard: keyboards.toMenu()
                    }
                });

                ctx.telegram.sendMessage(userID, "егей! у вас нове деЗавдання!", {reply_markup: {inline_keyboard: inline}});

                await set('teacher_content_detask')('');
                await set('teacher_filecontent_detask')('');
                await set('teacher_typeofcontent_detask')('');

                if (previousTask) await dbProcess.DeleteDeTask(userObject!.detask);

                await set('state')('EndRootManager');
            }
            else{
                ctx.reply('на жаль, цього студента не знайдено в базі данних, тому операція неможлива. спробуйте обрати іншого', {
                    reply_markup: {
                        one_time_keyboard: true,
                        keyboard: studentsKeyboard
                    }
                });
            }
        }
        else ctx.reply(script.errorException.chooseButtonError, {
            reply_markup: {
                one_time_keyboard: true,
                keyboard: studentsKeyboard
            }
        })
    })


    onTextMessage('TeacherDeTaskHandler', async(ctx, user, set, data) => {
        if (CheckException.BackRoot(data)){
            const userObject = await dbProcess.ShowOneUser(ctx?.chat?.id ?? -1);

            ctx.reply(script.entire.chooseFunction, {
                reply_markup: {
                    one_time_keyboard: true,
                    keyboard: keyboards.mainMenu(ctx?.chat?.id ?? -1, userObject && userObject!.role !== undefined && userObject!.role !== null ? userObject!.role : 'guest')
                }
            })

            await set('state')('FunctionRoot');
        }
        else{
            const teacher = await dbProcess.ShowOneUser(ctx?.chat?.id ?? -1),
                teachersStudents = teacher!.registered_students,
                teacherTasks = teacher!.set_detasks;
            const keyboard = [];

            if (teachersStudents.length){
                switch(data.text){
                    case "Дати деЗавдання":
                        ctx.reply('надішліть сюди усі матеріали, якщо їх декілька, надішліть по одному повідомленню');

                        await set('detask_teacher_temp_message_continue')('');
                        await set('state')('TeachersSetTasksHandler');

                        break;
            
                    case "Перевірити деЗавдання":
                        for (let i = 0; i < teachersStudents.length; i++){
                            const userObject = await dbProcess.ShowOneUser(teachersStudents[i]),
                                task = await dbProcess.GetStudentAnswerForDeTask(teachersStudents[i]);
                
                            if (task[0] !== 'no_answer_available' && task[0] !== 'no_task_available' && userObject?.detask){
                                for (let j = 0; j < teacherTasks.length; j++){
                                    if (teacherTasks[j].toString() === userObject!.detask.toString()){
                                        keyboard.push([{ text: (await dbProcess.ShowOneUser(teachersStudents[i]))!.name }])
                                    }
                                }
                            }
                        }
            
                        if (!keyboard.length){
                            ctx.reply('на жаль... ви не маєте студентів, яким давали завдання або вони не надіслали відповідь', {
                                reply_markup: {
                                    one_time_keyboard: true,
                                    keyboard: keyboards.deTaskMenu()
                                }
                            });
                        }
                        else{
                            ctx.reply('добренько, тепер виберіть студента, котрий вам потрібен', {
                                reply_markup: {
                                    one_time_keyboard: true,
                                    keyboard: keyboard
                                }
                            })

                            await set('state')('GetStudentForTeacherDeTaskHandler');
                        }
                        break;
            
                    default:
                        ctx.reply(script.errorException.chooseButtonError, {
                            reply_markup: {
                                one_time_keyboard: true,
                                keyboard: keyboards.deTaskMenu()
                            }
                        });

                        break;
                }
            }
            else{
                ctx.reply('на жаль... ви не маєте студентів :(', {
                    reply_markup: {
                        one_time_keyboard: true,
                        keyboard: keyboards.toMenu()
                    }
                })

                await set('state')('EndRootManager');
            }
        }
    })


    onTextMessage('GetStudentForTeacherDeTaskHandler', async(ctx, user, set, data) => {
        if (CheckException.BackRoot(data)){
            const userI = await dbProcess.ShowOneUser(ctx?.chat?.id ?? -1);

            if (userI!.set_detasks){
                ctx.reply('оберіть одну із кнопок нижче:', {
                    reply_markup: {
                        one_time_keyboard: true,
                        keyboard: keyboards.deTaskMenu()
                    }
                })

                await set('state')('TeacherDeTaskHandler');
            }
            else{
                ctx.reply('надішліть сюди усі матеріали, якщо їх декілька, надішліть по одному повідомленню');

                await set('detask_teacher_temp_message_continue')('');
                await set('state')('TeachersSetTasksHandler');
            }
        }
        else if (CheckException.TextException(data)){
            const studentID = await dbProcess.GetUserIDByName(data.text),
                student = await dbProcess.ShowOneUser(studentID),
                teacher = await dbProcess.ShowOneUser(ctx?.chat?.id ?? -1),
                teacherTasks = teacher ? teacher.set_detasks : false,
                teacherRegisterStudents = teacher ? teacher.registered_students : false;
            let teacherHaveThisTask = false,
                errorKeyboard = [], regularCheck = [];

            for (let i = 0; i < teacherRegisterStudents.length; i++){
                errorKeyboard.push([{ text: (await dbProcess.ShowOneUser(teacherRegisterStudents[i]))!.name }]);
                regularCheck.push((await dbProcess.ShowOneUser(teacherRegisterStudents[i]))!.name);
            }

            if (teacherTasks?.length){
                for (let i = 0; i < teacherTasks.length; i++){
                    if (teacherTasks[i].toString() === student?.detask?.toString()){
                        teacherHaveThisTask = true;
                        break;
                    }
                }
            }

            if (student && teacherTasks && regularCheck.includes(data.text)){
                const task = await dbProcess.GetDeTaskForStudent(student.detask),
                    answer = await dbProcess.GetStudentAnswerForDeTask(studentID);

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
                                    break;

                            }
                        }
                    }
                }

                await set('tmp_userid_detask')(studentID);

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

                                await set('state')('EndTeacherDeTaskHandler');
                            }
                        }
                        else{
                            await set('detask_tmp_endkeyboard')('have_task');

                            ctx.reply('на жаль, студент ще не дав відповіді на ваше завдання :(', {
                                reply_markup: {
                                    one_time_keyboard: true,
                                    keyboard: keyboards.deTaskMenu('have_task')
                                }
                            });

                            await set('state')('EndTeacherDeTaskHandler');
                        }
                    }
                    else{
                        ctx.reply('вибачте, але ви не давали цьому студенту деЗавдання...', {
                            reply_markup: {
                                one_time_keyboard: true,
                                keyboard: errorKeyboard
                            }
                        });

                        ctx.telegram.sendMessage(devChat, `ERROR:\n\nTeacher ${user['name']} (id: ${ctx?.chat?.id ?? -1}, tg: @${user['username']}) has a student who did not give the assignment\n\nвибачте, але ви не давали цьому студенту деЗавдання...`)
                    }
                }
                else{
                    await set('detask_tmp_endkeyboard')('not_have_task');

                    ctx.reply('студент не має деЗавдання, ви можете виправити це ;)', {
                        reply_markup: {
                            one_time_keyboard: true,
                            keyboard: keyboards.deTaskMenu('not_have_task')
                        }
                    })

                    await set('state')('EndTeacherDeTaskHandler');
                }
            }
            else ctx.reply(script.errorException.chooseButtonError, {
                reply_markup: {
                    one_time_keyboard: true,
                    keyboard: errorKeyboard
                }
            });
        }
    })


    onTextMessage('EndTeacherDeTaskHandler', async(ctx, user, set, data) => {
        if (CheckException.BackRoot(data)){
            ctx.reply('оберіть одну із кнопок нижче:', {
                reply_markup: {
                    one_time_keyboard: true,
                    keyboard: keyboards.deTaskMenu()
                }
            })

            await set('state')('TeacherDeTaskHandler');
        }
        else{
            switch(data.text){
                case "Дати інше деЗавдання":
                    ctx.reply('надішліть сюди усі матеріали, якщо їх декілька, надішліть по одному повідомленню');

                    await set('detask_tmp_endkeyboard')('');
                    await set('detask_teacher_temp_message_continue')('');
                    await set('state')('AnotherTeachersSetTasksHandler');

                    break;

                case "Дати деЗавдання":
                    ctx.reply('надішліть сюди усі матеріали, якщо їх декілька, надішліть по одному повідомленню');

                    await set('detask_tmp_endkeyboard')('');
                    await set('detask_teacher_temp_message_continue')('');
                    await set('state')('AnotherTeachersSetTasksHandler');

                    break;

                case "В МЕНЮ":
                    console.log('FunctionRoot');

                    const userI = await dbProcess.ShowOneUser(ctx?.chat?.id ?? -1);

                    ctx.reply(script.entire.chooseFunction, {
                        reply_markup: {
                            one_time_keyboard: true,
                            keyboard: keyboards.mainMenu(ctx?.chat?.id ?? -1, userI!.role)
                        }
                    })

                    await set('detask_tmp_endkeyboard')('');
                    await set('state')('FunctionRoot');

                    break;

                default:
                    ctx.reply(script.errorException.chooseButtonError, {
                        reply_markup: {
                            one_time_keyboard: true,
                            keyboard: keyboards.deTaskMenu(user['detask_tmp_endkeyboard'])
                        }
                    })

                    await set('detask_tmp_endkeyboard')('');

                    break;
            }
        }
    })

    onTextMessage('AnotherTeachersSetTasksHandler', async(ctx, user, set, data) => {
        if (CheckException.BackRoot(data)){
            await set('teacher_content_detask')('');
            await set('teacher_filecontent_detask')('');
            await set('teacher_typeofcontent_detask')('');
            await set('tmp_userid_detask')('');
            await set('detask_teacher_temp_message_continue')('');

            ctx.reply('оберіть одну із кнопок нижче:', {
                reply_markup: {
                    one_time_keyboard: true,
                    keyboard: keyboards.deTaskMenu()
                }
            })

            await set('state')('TeacherDeTaskHandler');
        }
        else if (data.text === 'Відправити'){
            const userID = parseInt(user['tmp_userid_detask']),
                userObject = await dbProcess.ShowOneUser(userID);

            if (userObject){
                const previousTask = userObject!.detask ? userObject!.detask : false,
                    inline = inlineGoToDetaskSolution(userID);

                await dbProcess.WriteNewDeTask(
                    ctx?.chat?.id ?? -1, 
                    userID, 
                    user['teacher_content_detask'] ? user['teacher_content_detask'].split('§') : false, 
                    user['teacher_filecontent_detask'] ? user['teacher_filecontent_detask'].split('§') : false,
                    user['teacher_typeofcontent_detask'] ? user['teacher_typeofcontent_detask'].split(',') : false
                )

                ctx.reply(`✅ завдання успішно надіслано ${userObject.name}`, {
                    reply_markup: {
                        one_time_keyboard: true,
                        keyboard: keyboards.toMenu()
                    }
                });

                ctx.telegram.sendMessage(userID, "егей! у вас нове деЗавдання!", { reply_markup: { inline_keyboard: inline } });
                
                if (previousTask) await dbProcess.DeleteDeTask(userObject!.detask);
            }
            else ctx.reply('на жаль... виникла помилка, студент якого ви обрали на початку не знайдено в базі даних :(\n\nповторіть, будь ласка, знову', {
                reply_markup: {
                    one_time_keyboard: true,
                    keyboard: keyboards.toMenu()
                }
            })

            await set('teacher_content_detask')('');
            await set('teacher_filecontent_detask')('');
            await set('teacher_typeofcontent_detask')('');
            await set('tmp_userid_detask')('');
            await set('detask_teacher_temp_message_continue')('');
            await set('state')('EndRootManager');
        }
        else if (CheckException.TextException(data)){
            await set('teacher_content_detask')(`${user['teacher_content_detask'] ? `${user['teacher_content_detask']}§` : ''}${data.text}`);

            if (user['detask_teacher_temp_message_continue']) await ctx.deleteMessage(parseInt(user['detask_teacher_temp_message_continue'])).then().catch((err) => console.log(err));

            const temp_message_continue = await ctx.reply(script.deTask.finalOrMore, {
                reply_markup: {
                    one_time_keyboard: true,
                    keyboard: keyboards.deTaskStudentFinishAttempt()
                }
            })

            await set('detask_teacher_temp_message_continue')(`${temp_message_continue.message_id}`);
        }
        else if (CheckException.FileException(data)){
            await set('teacher_filecontent_detask')(`${user['teacher_filecontent_detask'] ? `${user['teacher_filecontent_detask']}§` : ''}${data.file[0]};${data.file[1]}`);
            await set('teacher_typeofcontent_detask')(`${user['teacher_typeofcontent_detask'] ? `${user['teacher_typeofcontent_detask']},` : ''}file`);

            if (user['detask_teacher_temp_message_continue']) await ctx.deleteMessage(parseInt(user['detask_teacher_temp_message_continue'])).then().catch((err) => console.log(err));
            
            const temp_message_continue = await ctx.reply(script.deTask.finalOrMore, {
                reply_markup: {
                    one_time_keyboard: true,
                    keyboard: keyboards.deTaskStudentFinishAttempt()
                }
            });

            await set('detask_teacher_temp_message_continue')(`${temp_message_continue.message_id}`);
        }
        else if (CheckException.LocationException(data)){
            await set('teacher_filecontent_detask')(`${user['teacher_filecontent_detask'] ? `${user['teacher_filecontent_detask']}§` : ''}${data.location[0]};${data.location[1]}`);
            await set('teacher_typeofcontent_detask')(`${user['teacher_typeofcontent_detask'] ? `${user['teacher_typeofcontent_detask']},` : ''}location`);

            if (user['detask_teacher_temp_message_continue']) await ctx.deleteMessage(parseInt(user['detask_teacher_temp_message_continue'])).then().catch((err) => console.log(err));

            const temp_message_continue = await ctx.reply(script.deTask.finalOrMore, {
                reply_markup: {
                    one_time_keyboard: true,
                    keyboard: keyboards.deTaskStudentFinishAttempt()
                }
            })

            await set('detask_teacher_temp_message_continue')(`${temp_message_continue.message_id}`);
        }
        else if (CheckException.PhoneException(data)){
            await set('teacher_content_detask')(`${user['teacher_content_detask'] ? `${user['teacher_content_detask']}§` : ''}${data.phone_number[0]};${data.phone_number[1]}`);

            if (user['detask_teacher_temp_message_continue']) await ctx.deleteMessage(parseInt(user['detask_teacher_temp_message_continue'])).then().catch((err) => console.log(err));

            const temp_message_continue = await ctx.reply(script.deTask.finalOrMore, {
                reply_markup: {
                    one_time_keyboard: true,
                    keyboard: keyboards.deTaskStudentFinishAttempt()
                }
            })

            await set('detask_teacher_temp_message_continue')(`${temp_message_continue.message_id}`);
        }
        else if (CheckException.PhotoException(data)){
            await set('teacher_filecontent_detask')(`${user['teacher_filecontent_detask'] ? `${user['teacher_filecontent_detask']}§` : ''}${data.photo[0]};${data.photo[1]}`);
            await set('teacher_typeofcontent_detask')(`${user['teacher_typeofcontent_detask'] ? `${user['teacher_typeofcontent_detask']},` : ''}photo`);

            if (user['detask_teacher_temp_message_continue']) await ctx.deleteMessage(parseInt(user['detask_teacher_temp_message_continue'])).then().catch((err) => console.log(err));

            const temp_message_continue = await ctx.reply(script.deTask.finalOrMore, {
                reply_markup: {
                    one_time_keyboard: true,
                    keyboard: keyboards.deTaskStudentFinishAttempt()
                }
            })

            await set('detask_teacher_temp_message_continue')(`${temp_message_continue.message_id}`);
        }
        else if (CheckException.StickerException(data)){
            await set('teacher_filecontent_detask')(`${user['teacher_filecontent_detask'] ? `${user['teacher_filecontent_detask']}§` : ''}${data.stickers}`);
            await set('teacher_typeofcontent_detask')(`${user['teacher_typeofcontent_detask'] ? `${user['teacher_typeofcontent_detask']},` : ''}sticker`);

            if (user['detask_teacher_temp_message_continue']) await ctx.deleteMessage(parseInt(user['detask_teacher_temp_message_continue'])).then().catch((err) => console.log(err));

            const temp_message_continue = await ctx.reply(script.deTask.finalOrMore, {
                reply_markup: {
                    one_time_keyboard: true,
                    keyboard: keyboards.deTaskStudentFinishAttempt()
                }
            })

            await set('detask_teacher_temp_message_continue')(`${temp_message_continue.message_id}`);
        }
        else if (CheckException.VideoException(data)){
            await set('teacher_filecontent_detask')(`${user['teacher_filecontent_detask'] ? `${user['teacher_filecontent_detask']}§` : ''}${data.video[0]};${data.video[1]}`);
            await set('teacher_typeofcontent_detask')(`${user['teacher_typeofcontent_detask'] ? `${user['teacher_typeofcontent_detask']},` : ''}video`);

            if (user['detask_teacher_temp_message_continue']) await ctx.deleteMessage(parseInt(user['detask_teacher_temp_message_continue'])).then().catch((err) => console.log(err));

            const temp_message_continue = await ctx.reply(script.deTask.finalOrMore, {
                reply_markup: {
                    one_time_keyboard: true,
                    keyboard: keyboards.deTaskStudentFinishAttempt()
                }
            })

            await set('detask_teacher_temp_message_continue')(`${temp_message_continue.message_id}`);
        }
        else if (CheckException.AudioException(data)){
            await set('teacher_filecontent_detask')(`${user['teacher_filecontent_detask'] ? `${user['teacher_filecontent_detask']}§` : ''}${data.audio}`);
            await set('teacher_typeofcontent_detask')(`${user['teacher_typeofcontent_detask'] ? `${user['teacher_typeofcontent_detask']},` : ''}audio`);

            if (user['detask_teacher_temp_message_continue']) await ctx.deleteMessage(parseInt(user['detask_teacher_temp_message_continue'])).then().catch((err) => console.log(err));

            const temp_message_continue = await ctx.reply(script.deTask.finalOrMore, {
                reply_markup: {
                one_time_keyboard: true,
                keyboard: keyboards.deTaskStudentFinishAttempt()
                }
            })

            await set('detask_teacher_temp_message_continue')(`${temp_message_continue.message_id}`);
        }
        else if (CheckException.VoiceException(data)){
            await set('teacher_filecontent_detask')(`${user['teacher_filecontent_detask'] ? `${user['teacher_filecontent_detask']}§` : ''}${data.voice}`);
            await set('teacher_typeofcontent_detask')(`${user['teacher_typeofcontent_detask'] ? `${user['teacher_typeofcontent_detask']},` : ''}voice`);

            if (user['detask_teacher_temp_message_continue']) await ctx.deleteMessage(parseInt(user['detask_teacher_temp_message_continue'])).then().catch((err) => console.log(err));

            const temp_message_continue = await ctx.reply(script.deTask.finalOrMore, {
                reply_markup: {
                    one_time_keyboard: true,
                    keyboard: keyboards.deTaskStudentFinishAttempt()
                }
            })

            await set('detask_teacher_temp_message_continue')(`${temp_message_continue.message_id}`);
        }
        else if (CheckException.VideoNoteException(data)){
            await set('teacher_filecontent_detask')(`${user['teacher_filecontent_detask'] ? `${user['teacher_filecontent_detask']}§` : ''}${data.video_circle}`);
            await set('teacher_typeofcontent_detask')(`${user['teacher_typeofcontent_detask'] ? `${user['teacher_typeofcontent_detask']},` : ''}video_circle`);

            if (user['detask_teacher_temp_message_continue']) await ctx.deleteMessage(parseInt(user['detask_teacher_temp_message_continue'])).then().catch((err) => console.log(err));

            const temp_message_continue = await ctx.reply(script.deTask.finalOrMore, {
                reply_markup: {
                    one_time_keyboard: true,
                    keyboard: keyboards.deTaskStudentFinishAttempt()
                }
            })
            
            await set('detask_teacher_temp_message_continue')(`${temp_message_continue.message_id}`);
        }
        else ctx.reply('помилка(\n\nсхоже ви надіслали не підтримуваний тип повідомлення або ж тицьнули не туди')
    })
}