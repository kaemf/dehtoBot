import { CheckException } from "../../../base/handlers/check";
import { Message } from "../../../base/main/types";
import Monobank from "../../../base/payment/mono";
import getCourses, { Courses, Course, courseNumbersToSkip } from "../../course/coursesAndTopics";
import script from "../../general/script";
import keyboards from "../../keyboard/keyboards";
import { inlinePay } from "../../keyboard/paymentButtons";

export default async function Questions(onTextMessage: Message) {
    onTextMessage('AdditionalQuestions', async (ctx, user, set, data) => {
        if (CheckException.BackRoot(data)){
            ctx.reply(script.teacherOnHour.whatsTheProblem, {
                reply_markup: {
                    one_time_keyboard: true,
                    keyboard: keyboards.coursesTeacherOnHour()
                },
            });

            await set('state')('ChoosingCourses');
        }
        else if (getCourses(user['course'] as Courses).some((item) => data.text.includes(item))){
            set('lecture')(data.text);
            ctx.reply(script.teacherOnHour.additionalQuestions.question, {
                reply_markup: {
                    one_time_keyboard: true,
                    keyboard: keyboards.teacherOnHourAdditionalQuestionsYesNo()
                }
            });
        
            await set('state')('AnswerForAdditionalQuestions');
        }
        else{
            const courses = getCourses(user['course'] as Courses);
        
            //skiping process
            const keyboard = courses.map((el: Course, idx) => {
                const displayedIndex : number = idx + 1;

                if (courseNumbersToSkip[user['course']].includes(displayedIndex)) return null;
                return [{ text: `${displayedIndex}. ${el}` }];
            }).filter(buttons => buttons !== null);

            ctx.reply(script.errorException.chooseButtonError, {
                reply_markup: {
                    one_time_keyboard: true,
                    keyboard: keyboard.map(buttons => buttons || []),
                },
            })
        }
    })

    onTextMessage('AnswerForAdditionalQuestions', async (ctx, user, set, data) => {
        if (CheckException.BackRoot(data)){
            const courses = getCourses(user['course'] as Courses);
            set('course')(user['course']);
        
            console.log('Courses\n' + user['course']);
            console.log(courses);
        
            //skiping process
            const keyboard = courses.map((el: Course, idx) => {
                const displayedIndex : number = idx + 1;

                if (courseNumbersToSkip[user['course']].includes(displayedIndex)) return null;
                return [{ text: `${displayedIndex}. ${el}` }];
            }).filter(buttons => buttons !== null);
        
            ctx.reply(script.teacherOnHour.whatLecture, {
                reply_markup: {
                    one_time_keyboard: true,
                    keyboard: keyboard.map(buttons => buttons || [])
                }
            });
            await set('state')("AdditionalQuestions");
        }
        else if (data.text === script.teacherOnHour.additionalQuestions.yes) {
            ctx.reply(script.teacherOnHour.additionalQuestions.ifYes);
            await set('state')("HaveAdditionalQuestion");
        } 
        else if (data.text === script.teacherOnHour.additionalQuestions.no) {
            const mono = new Monobank(),
                invoice = await mono.createMonobankInvoice("Оплата вчителя на годину", 400, { typeOfLessons: "teacherOnHour", countOfLessons: 1, idUser: ctx?.chat?.id ?? -1 });

            await set('question')('немає');

            await ctx.reply(script.teacherOnHour.payment.thanks, {
                reply_markup: {
                    inline_keyboard: inlinePay(invoice)
                }
            });
        }
        else ctx.reply(script.errorException.chooseButtonError, {
            reply_markup: {
                one_time_keyboard: true,
                keyboard: keyboards.teacherOnHourAdditionalQuestionsYesNo()
            },
        });
    })

    onTextMessage('HaveAdditionalQuestion', async (ctx, user, set, data) => {
        if (CheckException.BackRoot(data)){
          ctx.reply(script.teacherOnHour.additionalQuestions.question, {
            reply_markup: {
              one_time_keyboard: true,
              keyboard: keyboards.teacherOnHourAdditionalQuestionsYesNo()
            },
          });
      
          await set('state')('AnswerForAdditionalQuestions');
        }
        else if (CheckException.TextException(data)){
            set('question')(data.text);
            const mono = new Monobank(),
                invoice = await mono.createMonobankInvoice("Оплата вчителя на годину", 400, { typeOfLessons: "teacherOnHour", countOfLessons: 1, idUser: ctx?.chat?.id ?? -1 });

            await ctx.reply(script.teacherOnHour.payment.thanks, {
                reply_markup: {
                    inline_keyboard: inlinePay(invoice)
                }
            });
        }
        else ctx.reply(script.errorException.textGettingError.defaultException);
    })
}