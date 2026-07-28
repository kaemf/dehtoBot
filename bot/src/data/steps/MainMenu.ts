import { Markup } from "telegraf";
import { DateHistory } from "../../base/handlers/getTime";
import script from "../general/script";
import keyboards, { checkChats } from "../keyboard/keyboards";
import { liveKeyboard } from "../keyboard/livekeyboard";
import { CheckException } from "../../base/handlers/check";
import { Message } from "../../base/main/types";

export default async function MainMenu(onTextMessage: Message, dbProcess: any, db: any) {
    onTextMessage('FunctionRoot', async (ctx, user, set, data) => {
        const userI = await dbProcess.ShowOneUser(ctx?.chat?.id ?? -1);

        await set('sc_request_torecord_usertoclub')('');

        if (CheckException.BackRoot(data)){
            ctx.reply(script.entire.niceNameAndGetPhone(user['name']), {
                reply_markup: {
                    one_time_keyboard: true,
                    keyboard: keyboards.sharePhoneKeyboard()
                }
            });
            await set('state')('AskingForPhoneNumber');
        }
        else if (data.text === 'Індивідуальні заняття' || data.text === 'Мої індивідуальні заняття'){
            ctx.reply(script.indivdual.entire(userI!.role), {
                reply_markup: {
                    one_time_keyboard: true,
                    keyboard: keyboards.indiviualMenu(userI!.role)
                }
            })

            await set('state')('IndividualHandler');
        }
        else if (data.text === 'деЗавдання' && (userI!.role === 'admin' || userI!.role === 'developer' || userI!.role === 'teacher')){
            const userObject = await dbProcess.ShowOneUser(ctx?.chat?.id ?? -1);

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
                if (userI!.registered_students?.length){
                    ctx.reply('надішліть сюди усі матеріали, якщо їх декілька, надішліть по одному повідомленню та після виберіть студента, якому адресовано деЗавдання');
                    await set('detask_teacher_temp_message_continue')('');
                    await set('state')('TeachersSetTasksHandler');
                }
                else ctx.reply('наразі у вас немає актуальних студентів', {
                    reply_markup: {
                        one_time_keyboard: true,
                        keyboard: keyboards.mainMenu(ctx?.chat?.id ?? -1, userObject && userObject!.role !== undefined && userObject!.role !== null ? userObject!.role : 'guest')
                    }
                });
            }
        }
        else if (data.text === "Вчитель на годину" && userI!.role === 'guest'){
            ctx.reply(script.teacherOnHour.whatsTheProblem, {
                reply_markup: {
                    one_time_keyboard: true,
                    keyboard: keyboards.coursesTeacherOnHour()
                },
            });
            await set('state')('ChoosingCourses');
        }
        else if (data.text === "Розмовні клуби" && (userI!.role === 'student' || userI!.role === 'guest')){
            ctx.reply("оберіть, що вас цікавить :)", {
                reply_markup: {
                    one_time_keyboard: true,
                    keyboard: await keyboards.speakingClubMenu(userI!.role)
                },
            });

            await set('state')('ActionClubRespondAndRootAction');
        }
        else if (data.text === 'Користувачі' && (userI!.role === 'developer' || userI!.role === 'admin')){
            ctx.reply('оберіть одну із кнопок нижче:', {
                reply_markup: {
                    one_time_keyboard: true,
                    keyboard: keyboards.usersMenu()
                }
            })

            await set('state')('AdminUsersOperationHandler');
        }
        else if (data.text === 'Відправити сповіщення' && (userI!.role === 'admin' || userI!.role === 'developer')){
            ctx.reply('напишіть текст сповіщення, який ви хочете віправити');
            await set('state')('AdminNotificationRepondText');
        }
        else if (data.text === "Розмовні клуби" && checkChats(ctx?.chat?.id ?? -1)){
            ctx.reply("що цікавить? :)", {
                parse_mode: "Markdown",
                reply_markup: {
                    one_time_keyboard: true,
                    keyboard: keyboards.speakingClubStartAdminMenu()
                },
            })

            await set('state')('AdminRootHandler');
        }
        else if (data.text === 'Мої розмовні клуби' && userI!.role === 'teacher'){
            const results = await dbProcess.ShowAll(),
                users = await dbProcess.ShowAllUsers();
            let haveClubs = false;

            // For Teachers
            for (let i = 0; i < results.length; i++){
                if (parseInt(results[i].teacher_id) === ctx?.chat?.id){
                    let userHaved : string = '\n\n<b>👉Зареєстровані користувачі</b>\n';
                    for (let j = 0; j < users.length; j++) {
                        if (await dbProcess.HasThisClubUser(users[j].id, results[i]._id)){
                        userHaved += `- ${users[j].name} (@${users[j].username})\n📲${users[j].number}\n\n`;
                        }
                    }
                    
                    if (userHaved === '\n\n<b>👉Зареєстровані користувачі</b>\n'){
                        userHaved = '';
                    }

                    await ctx.telegram.sendDocument(
                        ctx?.chat?.id ?? -1,
                        results[i].documentation, { 
                            caption: script.speakingClub.report.showClubTypeTeacher(
                                i + 1,
                                results[i].title,
                                results[i].teacher,
                                dbProcess.getDateClub(new Date(results[i].date)),
                                results[i].time,
                                results[i].count > 0 ? `<b>кількість доступних місць</b>: ${results[i].count}` : `❌ немає вільних місць ❌`,
                                userHaved,
                                results[i].link
                            ), parse_mode: "HTML" 
                        }
                    );

                    haveClubs = true;
                }
            }

            if (!haveClubs){
                const userObject = await dbProcess.ShowOneUser(ctx?.chat?.id ?? -1);
                ctx.reply('на данний момент у вас немає клубів', {
                    parse_mode: "Markdown",
                    reply_markup: {
                        one_time_keyboard: true,
                        keyboard: keyboards.mainMenu(ctx?.chat?.id ?? -1, userObject && userObject!.role !== undefined && userObject!.role !== null ? userObject!.role : 'guest')
                    }
                });
            }
        }
        else if ((data.text === 'Служба турботи' || data.text === 'Моя служба турботи') && (userI!.role === 'guest' || userI!.role === 'student' || userI!.role === 'developer')){
            const objectList = await dbProcess.CreateNewLiveSupport(),
                status = await db.get(ctx?.chat?.id ?? -1)('processStatus') ?? "waiting",
                usersCollection = await dbProcess.ShowAllUsers(),
                inline = liveKeyboard(ctx?.chat?.id ?? -1, status, objectList.insertedId.toString());
            let allBusy = true,
                arrayIDs = [], arrayCIDs = [];

            for (let n = 0; n < usersCollection.length; n++){
                if (usersCollection[n].system_role === 'worker' && usersCollection[n].available === 'available'){
                    const message = ctx.telegram.sendMessage(
                    usersCollection[n].id,
                    script.liveSupport.userRequest(
                        user['name'],
                        user['username'],
                        user['phone_number'],
                        DateHistory()
                    ), {
                    parse_mode: "HTML",
                    ...Markup.inlineKeyboard(inline)
                    });

                    arrayIDs.push((await message).message_id);
                    arrayCIDs.push(usersCollection[n].id);
                    allBusy = false;
                }
            }

            if (allBusy){
                await dbProcess.DeleteServiceCare(objectList.insertedId);
                ctx.reply(script.liveSupport.allBusy, {
                    reply_markup: {
                    one_time_keyboard: true,
                    keyboard: keyboards.mainMenu(ctx?.chat?.id ?? -1, userI!.role)
                    }
                });
            }
            else{
                await dbProcess.AddMessageIDsLiveSupport(objectList.insertedId, arrayIDs, arrayCIDs);
                await set('student_tmp_service_care_id')(objectList.insertedId.toString());
                await ctx.reply(script.liveSupport.userRespond, {
                    reply_markup: {
                        one_time_keyboard: true,
                        keyboard: [[{ text: "ВІДМІНИТИ" }]]
                    }
                });
                await set('state')('CareServiceQuestionHandler')
            }
        }
        else if (data.text === 'Літній кемп' && (userI!.role === 'student' || userI!.role === 'guest')){
            ctx.reply(script.summerCamp.entire, {
                reply_markup: {
                    one_time_keyboard: true,
                    keyboard: keyboards.yesNo(true)
                }
            })

            await set('state')('SummerCampEntire');
        }
        else if (data.text === 'Доступ до вебу' && (userI!.role === 'admin' || userI!.role === 'developer')){
            ctx.reply(`Ваш id для входу: <b>${ctx?.chat?.id ?? -1}</b>\n\nЯкщо ви забули пароль, ви можете його змінити нажавши на кнопку "Змінити пароль"`, {
                reply_markup: {
                    one_time_keyboard: true,
                    keyboard: [[{ text: "Змінити пароль" }]]
                }
            });

            await set('state')('WebPChangePassword');
        }
        else{
            ctx.reply(script.errorException.chooseFunctionError, {
                reply_markup: {
                    one_time_keyboard: true,
                    keyboard: keyboards.mainMenu(ctx?.chat?.id ?? -1, userI!.role)
                },
            });
        }
    })
}