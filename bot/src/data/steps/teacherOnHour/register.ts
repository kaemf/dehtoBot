import { CheckException } from "../../../base/handlers/check";
import { Message } from "../../../base/main/types";
import getCourses, { Courses, Course, courseNumbersToSkip } from "../../course/coursesAndTopics";
import script from "../../general/script";
import keyboards from "../../keyboard/keyboards";

export default async function Register(onTextMessage: Message, dbProcess: any){
    onTextMessage('ChoosingCourses', async (ctx, user, set, data) => {
        const userObject = await dbProcess.ShowOneUser(ctx?.chat?.id ?? -1);
        if (CheckException.BackRoot(data)){
            ctx.reply(script.entire.chooseFunction, {
            reply_markup: {
                one_time_keyboard: true,
                keyboard: await keyboards.speakingClubMenu(userObject!.role)
            }
            })
            await set('state')('FunctionRoot');
        }
        else if (CheckException.RegularButtons(keyboards.coursesTeacherOnHour(), data.text)){
            const courses = getCourses(data.text as Courses);
            set('course')(data.text);
        
            console.log('Courses\n' + data.text);
            console.log(courses);
        
            //skiping process
            const keyboard = courses.map((el: Course, idx) => {
            const displayedIndex : number = idx + 1;
            if (courseNumbersToSkip[data.text].includes(displayedIndex)) return null;
                return [{ text: `${displayedIndex}. ${el}` }];
            }).filter(buttons => buttons !== null);
        
            ctx.reply(script.teacherOnHour.whatLecture, {
                reply_markup: {
                    one_time_keyboard: true,
                    keyboard: keyboard.map(buttons => buttons || []),
                },
            });
            await set('state')("AdditionalQuestions");
        }
        else{
            ctx.reply(script.errorException.chooseButtonError, {
                reply_markup: {
                    one_time_keyboard: true,
                    keyboard: keyboards.coursesTeacherOnHour()
                },
            })
        }
    })
}