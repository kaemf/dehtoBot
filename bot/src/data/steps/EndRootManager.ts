import { ObjectId } from "mongodb";
import DateRecord from "../../base/handlers/getTime";
import { Message } from "../../base/main/types";
import script from "../general/script";
import keyboards from "../keyboard/keyboards";

export default async function EndRootManager(onTextMessage: Message, dbProcess: any){
    onTextMessage('EndRootManager', async(ctx, user, set, data) => {
        const userI = await dbProcess.ShowOneUser(ctx?.chat?.id ?? -1);
        console.log('User go to end manager');

        if (data.text === 'Замовити ще одну зустріч'){
            console.log('User Choose more meet')
            ctx.reply(script.teacherOnHour.whatsTheProblem, {
                parse_mode: "Markdown",
                reply_markup: {
                one_time_keyboard: true,
                keyboard: keyboards.coursesTeacherOnHour()
                },
            });
            await set('state')('ChoosingCourses');
        } 
        else if (data.text === 'В МЕНЮ'){
            console.log('FunctionRoot');
            ctx.reply(script.entire.chooseFunction, {
                parse_mode: "Markdown",
                reply_markup: {
                one_time_keyboard: true,
                keyboard: keyboards.mainMenu(ctx?.chat?.id ?? -1, userI!.role)
                }
            })
            await set('state')('FunctionRoot');
        }
        else if (data.text === 'Назад до реєстрації'){
            const results = await dbProcess.ShowAll();
            let addString : string = '';
            
            for (let i = 0; i < results.length; i++) {
                if (results[i].count > 0) {
                    addString = `<b>кількість доступних місць</b>: ${results[i].count}`;
                } else {
                    addString = `❌ немає вільних місць ❌`;
                }

                await ctx.reply(script.speakingClub.report.showClub(i + 1, results[i].title, results[i].teacher, dbProcess.getDateClub(new Date(results[i].date)), results[i].time, addString), {
                parse_mode: "HTML"
                });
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
        else if (data.text === 'Запланувати ще одне заняття' && userI!.role === 'teacher'){
            const teachersStudents = (await dbProcess.ShowOneUser(ctx?.chat?.id ?? -1))?.registered_students?.length
            ?
            (await dbProcess.ShowOneUser(ctx?.chat?.id ?? -1))?.registered_students : false;
            if (teachersStudents){
                let studentsKeyboard = [];
                for (let i = 0; i < teachersStudents.length; i++){
                studentsKeyboard.push([{ text: (await dbProcess.ShowOneUser(teachersStudents[i]))?.name }]);
                }
                ctx.reply('оберіть студента, з яким плануєте заняття:', {
                reply_markup: {
                    one_time_keyboard: true,
                    keyboard: studentsKeyboard
                }
                })

                await set('state')('IndividualLessonScheduleCheckAvailibilityStudentAndGetDateTime');
            }
            else ctx.reply('на жаль, на данний момент ви не маєте жодного активного студента');
        }
        else if (data.text === 'Перенести ще одне заняття' && userI!.role === 'teacher'){
            ctx.reply(`вкажіть дату заняття, яке ви хочете перенести у форматі: ${DateRecord()}`);
            await set('state')('IndividualLessonRescheduleFindLesson');
        }
        else if (data.text === 'Видалити ще одне заняття' && userI!.role === 'teacher'){
            ctx.reply(`вкажіть дату заняття, яке ви хочете видалити у форматі: ${DateRecord()}`);
            await set('state')('IndividualLessonDeleteLessonFindLesson');
        }
        else{
            ctx.reply(script.errorException.chooseMenuButtonError, {
                reply_markup: {
                    one_time_keyboard: true,
                    keyboard: keyboards.toMenu()
                }
            })
        }
  })
}