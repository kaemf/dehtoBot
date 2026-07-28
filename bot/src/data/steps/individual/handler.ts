import { CheckException } from "../../../base/handlers/check";
import { IndividualArray, Message } from "../../../base/main/types";
import script from "../../general/script";
import keyboards from "../../keyboard/keyboards";
import { DateProcessToPresentView, getDayOfWeek, SortSchedule } from "../../process/dateAndTimeProcess";

export default async function Handler(onTextMessage: Message, dbProcess: any) {
    onTextMessage('IndividualHandler', async(ctx, user, set, data) => {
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
        else if (data.text === "Пробне заняття" && userObject!.role === 'guest'){
            ctx.reply(script.trialLesson.niceWhatATime);
            await set('state')('GraphicRespondAndCountRequest');
        }
        else if (data.text === "Оплата занять"){
            ctx.reply(script.payInvidualLesson.chooseLevelCourse, {
                reply_markup: {
                    one_time_keyboard: true,
                    keyboard: keyboards.chooseLevelCourses()
                },
            });
            await set('state')('RespondCourseAndGetPacket');
        }
        else if (data.text === 'Баланс моїх занять' && userObject!.role === 'student'){
            const count = userObject!.individual_count;

            if (count > 0){
                ctx.reply(`✅ Баланс ваших індивідуальних занять ${count / 60} занять (${count}хв)`, {
                    reply_markup: {
                        one_time_keyboard: true,
                        keyboard: keyboards.indiviualMenu(userObject!.role)
                    }
                })
            }
            else{
                ctx.reply(`😢 ${user['name']} у вас немає проплачених занять, ${userObject!.role === 'guest' ? 'почнімо?' : 'будемо продовжувати?'}`, {
                    reply_markup: {
                        one_time_keyboard: true,
                        keyboard: keyboards.yesNo(true)
                    }
                })

                await set('state')('NotEnoughIndividualLessonsHandler');
            }
        }
        else if (data.text === 'Мої студенти' && userObject!.role === 'teacher'){
            const userData = await dbProcess.ShowOneUser(ctx?.chat?.id ?? -1),
                students = userData ? userData.registered_students : false;
            const studentsObjects = [];

            if (students && students.length){
                for (let i = 0; i < students.length; i++){
                    studentsObjects.push(await dbProcess.ShowOneUser(students[i]));
                }
                const sortedStudents = studentsObjects.slice().sort((a: any, b: any) => a.name.localeCompare(b.name));

                for (let i = 0; i < sortedStudents.length; i++){
                    await ctx.reply(script.studentFind.individualShow(
                        i + 1,
                        sortedStudents[i]!.name,
                        sortedStudents[i]!.username,
                        sortedStudents[i]!.number,
                        sortedStudents[i]!.individual_count ?? 0,
                        sortedStudents[i]!.miro_link ?? 'відсутнє'
                    ), {
                        reply_markup: {
                        one_time_keyboard: true,
                        keyboard: keyboards.indiviualMenu(userData!.role)
                        }
                    });
                }
            }
            else{
                ctx.reply('у вас відсутні студенти', {
                    reply_markup: {
                        one_time_keyboard: true,
                        keyboard: keyboards.indiviualMenu(userData!.role)
                    }
                })
            }
        }
        else if (data.text === 'Мої деЗавдання' && userObject!.role === 'student'){
            const userData = await dbProcess.ShowOneUser(ctx?.chat?.id ?? -1),
                actualTask = userData ? userData.detask : false;

            if (actualTask){
                const task = await dbProcess.GetDeTaskForStudent(actualTask);
                await ctx.reply(`😏 ${user['name']}, ваше актуальне завдання:`);
                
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
                    await ctx.reply('❗️*можна надсилати текстові повідомлення та усі види файлів (фото, відео, кружечки, войси і тд)\n\nнадішліть сюди усі відповіді, якщо їх декілька, надішліть по одному повідомленню');
                    await set('state')('RespondStudentDeTaskHandler');
                }
            }
            else ctx.reply('вибачте, але у вас немає активних деЗавдань :(', {
                reply_markup: {
                    one_time_keyboard: true,
                    keyboard: keyboards.indiviualMenu(userData!.role)
                }
            });
        }
        else if (data.text === 'Мій розклад'){
            if (userObject!.role === 'student'){
                const trialLessons = await dbProcess.GetUserTrialLessons(ctx?.chat?.id ?? -1);
                
                if (userObject!.individual_lessons || trialLessons?.length){
                    const lessons = SortSchedule([
                        ...(userObject?.individual_lessons?.length ? await dbProcess.GetSpecificIndividualLessons(userObject?.individual_lessons) : []),
                        ...(trialLessons?.length ? trialLessons : [])
                    ].filter((lesson: any) => Object.keys(lesson).length));

                    const lastDateLoop = '', lessonProcess: IndividualArray = {}

                    for (let i = 0; i < lessons.length; i++){
                        if (lastDateLoop === lessons[i]!.date) continue;
                        else lessonProcess[lessons[i]!.date] = []
                    }

                    const keys = Object.keys(lessonProcess);
                    for (let i = 0; i < keys.length; i++){
                        for (let j = 0; j < lessons.length; j++){
                            if (keys[i] === lessons[j]!.date){
                                lessonProcess[keys[i]].push(lessons[j])
                            }
                        }
                    }

                    for (let i = 0; i < keys.length; i++){
                        const key = keys[i];
                        let message = `📋 <b>${getDayOfWeek(new Date(key))} ${(DateProcessToPresentView(key))[1]}</b>\n\n`;
                
                        for (let j = 0; j < lessonProcess[key].length; j++) {
                            const lesson = lessonProcess[key][j],
                                student = await dbProcess.ShowOneUser(lesson.idStudent),
                                teacher = await dbProcess.ShowOneUser(lesson.idTeacher);

                            message += script.indivdual.scheduleShowStudent(
                                lesson.time ?? 60,
                                lesson.duration,
                                teacher!.name,
                                teacher!.username,
                                teacher!.number,
                                student!.miro_link ?? "відсутнє"
                            )
                        }
                
                        await ctx.reply(message, {
                            reply_markup: {
                                one_time_keyboard: true,
                                keyboard: keyboards.indiviualMenu(userObject!.role)
                            }
                        });
                    }
                }
                else {
                    ctx.reply('на даний момент у вас відсутні заплановані заняття😐', {
                        reply_markup: {
                        one_time_keyboard: true,
                        keyboard: keyboards.indiviualMenu(userObject!.role)
                        }
                    });
                }
            }
            else if (userObject!.role === 'teacher'){
                const trialLessons = await dbProcess.GetUserTrialLessons(ctx?.chat?.id ?? -1);

                if (userObject?.set_individual_lessons?.length || trialLessons?.length){
                    console.log(userObject?.set_individual_lessons)
                    console.log(trialLessons?.length)
                    const lessons = SortSchedule([
                        ...(userObject?.set_individual_lessons?.length ? await dbProcess.GetSpecificIndividualLessons(userObject?.set_individual_lessons) : []),
                        ...(trialLessons?.length ? trialLessons : [])
                    ].filter((lesson: any) => Object.keys(lesson).length));

                    const lastDateLoop = '', lessonProcess: IndividualArray = {};

                    for (let i = 0; i < lessons.length; i++){
                        if (lastDateLoop === lessons[i]!.date) continue;
                        else lessonProcess[lessons[i]!.date] = []
                    }

                    const keys = Object.keys(lessonProcess);
                    for (let i = 0; i < keys.length; i++){
                        for (let j = 0; j < lessons.length; j++){
                            if (keys[i] === lessons[j]!.date){
                                lessonProcess[keys[i]].push(lessons[j])
                            }
                        }
                    }

                    for (let i = 0; i < keys.length; i++){
                        const key = keys[i];
                        let message = `📋 <b>${getDayOfWeek(new Date(key))} ${(DateProcessToPresentView(key))[1]}</b>\n\n`;
                
                        for (let j = 0; j < lessonProcess[key].length; j++) {
                            const lesson = lessonProcess[key][j],
                                student = await dbProcess.ShowOneUser(lesson.idStudent) ? await dbProcess.ShowOneUser(lesson.idStudent) : false;
                            message += script.indivdual.rescheduleForTeacher(
                                j + 1,
                                lesson.time,
                                lesson.duration ?? 60,
                                student? student.name : "Не вдалося знайти ім'я в БД :(",
                                student? student.username : "unknown",
                                student? student.number : "не вдалося знайти номеру :(",
                                lesson.type
                            )
                        }
                
                        await ctx.reply(message, {
                            reply_markup: {
                                one_time_keyboard: true,
                                keyboard: keyboards.myScheduleTeacher()
                            }
                        });
                    }
                    await set('state')('TeacherSchduleHandler');
                }
                else {
                    ctx.reply('на даний момент у вас відсутні заплановані заняття😐', {
                        reply_markup: {
                            one_time_keyboard: true,
                            keyboard: keyboards.myScheduleTeacher()
                        }
                    });
                    await set('state')('TeacherSchduleHandler');
                }
            }
            else{
                ctx.reply(script.errorException.chooseButtonError, {
                    reply_markup: {
                        one_time_keyboard: true,
                        keyboard: keyboards.indiviualMenu(userObject!.role)
                    }
                })
            }
        }
        else if (data.text === 'Знайти студента' && (userObject!.role === 'admin' || userObject!.role === 'developer')){
            ctx.reply('введіть його ID / повне ім’я / номер телефону / нік в телеграмі');
            await set('state')('StudentFindHandler');
        }
        else if (data.text === 'Наші викладачі' && (userObject!.role === 'admin' || userObject!.role === 'developer')){
            const teachers = await dbProcess.ShowAllUsers();
            const teachersKeyboard = [];

            for (let i = 0; i < teachers.length; i++){
                if (teachers[i].role === 'teacher'){
                    teachersKeyboard.push([{ text: teachers[i].name }]);
                }
            }

            ctx.reply('оберіть зі списку викладача з яким ви хочете щось зробити:', {
                reply_markup: {
                    one_time_keyboard: true,
                    keyboard: teachersKeyboard
                }
            });
            await set('state')('AdminTeachersOperationHandler');
        }
        else if (data.text === 'Показати усіх наших студентів' && (userObject!.role === 'admin' || userObject!.role === 'developer')){
            const users = await dbProcess.ShowAllUsers();
            let students = [], sortedStudents = [];

            for (let i = 0; i < users.length; i++){
                if (users[i].role === 'student'){
                    students.push(users[i]);
                }
            }

            sortedStudents = students.slice().sort((a: any, b: any) => a.name.localeCompare(b.name));

            for (let i = 0; i < sortedStudents.length; i++){
                const teacher = await dbProcess.ShowOneUser(sortedStudents[i]!.teacher);
                if (i % 10 === 0 && i != 0){
                    const messageWaiting = ctx.reply("Почекайте маленько, підгружаю ще...");
                    await new Promise(resolve => setTimeout(resolve, 3000));
                    ctx.telegram.deleteMessage(ctx?.chat?.id ?? -1, (await messageWaiting).message_id);
                    await ctx.reply(script.studentFind.generalFind(
                        sortedStudents[i].name,
                        sortedStudents[i].id,
                        sortedStudents[i].role,
                        sortedStudents[i].username,
                        sortedStudents[i].number,
                        sortedStudents[i].typeOfLessons ?? "Індивідуальні",
                        teacher?.name ?? "Відсутній",
                        sortedStudents[i].individual_count ?? 0,
                        sortedStudents[i].miro_link ?? "Відсутнє"
                    ))
                }
                else{
                    await ctx.reply(script.studentFind.generalFind(
                        sortedStudents[i].name,
                        sortedStudents[i].id,
                        sortedStudents[i].role,
                        sortedStudents[i].username,
                        sortedStudents[i].number,
                        sortedStudents[i].typeOfLessons ?? "Індивідуальні",
                        teacher?.name ?? "Відсутній",
                        sortedStudents[i].individual_count ?? 0,
                        sortedStudents[i].miro_link ?? "Відсутнє"
                    ))
                }
            }

            await ctx.reply(`Загальна кількість студентів: ${students.length}`, {
                reply_markup: {
                    one_time_keyboard: true,
                    keyboard: keyboards.indiviualMenu(userObject!.role)
                }
            });
        }
        else if (data.text === 'В МЕНЮ'){
            console.log('FunctionRoot');
            ctx.reply(script.entire.chooseFunction, {
                parse_mode: "Markdown",
                reply_markup: {
                    one_time_keyboard: true,
                    keyboard: keyboards.mainMenu(ctx?.chat?.id ?? -1, userObject!.role)
                }
            })
            await set('state')('FunctionRoot');
        }
        else{
            ctx.reply(script.errorException.chooseButtonError, {
                reply_markup: {
                    one_time_keyboard: true,
                    keyboard: keyboards.indiviualMenu(userObject!.role)
                }
            })
        }
    })
}