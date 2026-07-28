import { Message } from "../../../base/main/types";
import script from "../../general/script";
import keyboards from "../../keyboard/keyboards";
import { CheckException } from "../../../base/handlers/check";
import packet from "../../course/packets";
import { Context, Telegraf } from "telegraf";
import { Update } from "telegraf/typings/core/types/typegram";
import Monobank from "../../../base/payment/mono";
import { inlinePay } from "../../keyboard/paymentButtons";

export default async function Payment(onTextMessage: Message, onPhotoMessage: Message, dbProcess: any, notifbot: Telegraf<Context<Update>>, notiftoken: string) {
    onTextMessage('NotEnoughIndividualLessonsHandler', async(ctx, user, set, data) => {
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
            switch(data.text){
                case "Так":
                    ctx.reply(script.payInvidualLesson.chooseLevelCourse, {
                        reply_markup: {
                        one_time_keyboard: true,
                        keyboard: keyboards.chooseLevelCourses()
                        },
                    });

                    await set('state')('RespondCourseAndGetPacket');
                    break;

                case "Ні":
                    ctx.reply('тоді гарного дня!🌱', {
                        reply_markup: {
                            one_time_keyboard: true,
                            keyboard: keyboards.indiviualMenu(userObject!.role)
                        }
                    });

                    await set('state')('IndividualHandler');
                    break;

                default:
                    ctx.reply(script.errorException.chooseButtonError, {
                        reply_markup: {
                            one_time_keyboard: true,
                            keyboard: keyboards.yesNo(true)
                        }
                    });

                    break;
            }
        }
    })

    onTextMessage('RespondCourseAndGetPacket', async(ctx, user, set, data) => {
        const userI = await dbProcess.ShowOneUser(ctx?.chat?.id ?? -1);
        
        if (CheckException.BackRoot(data)){
          ctx.reply(script.entire.chooseFunction, {
            parse_mode: "Markdown",
            reply_markup: {
              one_time_keyboard: true,
              keyboard: keyboards.mainMenu(ctx?.chat?.id ?? -1, userI!.role)
            }
          })
          await set('state')('FunctionRoot');
        }
        else if (CheckException.RegularButtons(keyboards.chooseLevelCourses(), data.text)){
            const showLevel = packet[data.text as keyof typeof packet];
        
            await set('courseLevel')(data.text);
        
            ctx.reply(script.payInvidualLesson.choosePacket(
                showLevel['🔵 Мінімальний: 6 занять']['price'],
                showLevel['🟢 Популярний: 12 занять']['price'], 
                showLevel['🟡 Вигідний: 24 занять']['price']
            ), {
                reply_markup: {
                    one_time_keyboard: true,
                    keyboard: keyboards.choosePacket()
                },
            });
        
            await set('state')('RespondPacketAndGetPayment');
        }
        else ctx.reply(script.errorException.chooseButtonError, {
            reply_markup: {
                one_time_keyboard: true,
                keyboard: keyboards.chooseLevelCourses()
            },
        })
    })
    
    onTextMessage('RespondPacketAndGetPayment', async(ctx, user, set, data) => {
        if (CheckException.BackRoot(data)){
            ctx.reply(script.payInvidualLesson.chooseLevelCourse, {
                reply_markup: {
                    one_time_keyboard: true,
                    keyboard: keyboards.chooseLevelCourses()
                },
            });

            await set('state')('RespondCourseAndGetPacket');
        }
        else if (CheckException.RegularButtons(keyboards.choosePacket(), data.text)){
            const answer = data.text,
                showPacket = packet[user['courseLevel'] as keyof typeof packet][answer],
                mono = new Monobank();

            await set('choosedPacketColor')(answer);

            // await set('choosedPacket')(`${user['courseLevel']}, ${showPacket.name} (${showPacket.countOfLessons} занять) - ${showPacket.price}`);
            const invoice = await mono.createMonobankInvoice(
                `${user['courseLevel']}, ${showPacket.name} (${showPacket.countOfLessons} занять)`,
                showPacket.price * showPacket.countOfLessons,
                {typeOfLessons: 'individual', countOfLessons: showPacket.countOfLessons, idUser: ctx?.chat?.id ?? -1}
            );
        
            await ctx.reply(script.payInvidualLesson.statsAboutChoosedPacket(showPacket.name, showPacket.price, showPacket.countOfLessons), {
                reply_markup: {
                    inline_keyboard: inlinePay(invoice)
                }
            });
            await set('state')('RespondPaymentAndSendData');
        }
        else{
            ctx.reply(script.errorException.chooseButtonError, {
                reply_markup: {
                    one_time_keyboard: true,
                    keyboard: keyboards.choosePacket()
                },
            })
        }
    })

    // onPhotoMessage('RespondPaymentAndSendData', async(ctx, user, set, data) => {
    //     await set('paymentStatus')('unknown');

    //     // Оплата занять

    //     if (CheckException.BackRoot(data)){
    //         const showLevel = packet[user['courseLevel'] as keyof typeof packet];

    //         ctx.reply(script.payInvidualLesson.choosePacket(
    //             showLevel['🔵 Мінімальний: 6 занять']['price'],
    //             showLevel['🟢 Популярний: 12 занять']['price'], 
    //             showLevel['🟡 Вигідний: 24 занять']['price']
    //         ), {
    //             reply_markup: {
    //                 one_time_keyboard: true,
    //                 keyboard: keyboards.choosePacket()
    //             },
    //         });
        
    //         await set('state')('RespondPacketAndGetPayment');
    //     }
    //     else if (CheckException.PhotoException(data)){
    //         SendNotificationWithMedia(
    //             notifbot,
    //             script.payInvidualLesson.report(user['name'], user['username'], user['phone_number'], user['choosedPacket'], DateRecord()),
    //             (await NotificationReg(ctx, notiftoken!, data.photo[0])).url,
    //             'photo'
    //         );
        
    //         ctx.reply(script.payInvidualLesson.endWorkIndividual(user['name'] ?? "учень"), {
    //             reply_markup: {
    //                 one_time_keyboard: true,
    //                 keyboard: keyboards.toMenu()
    //             },
    //         });

    //         set('state')('EndRootManager')
    //     }
    //     else if (CheckException.FileException(data)){
    //         SendNotificationWithMedia(
    //             notifbot,
    //             script.payInvidualLesson.report(user['name'], user['username'], user['phone_number'], user['choosedPacket'], DateRecord()),
    //             (await NotificationReg(ctx, notiftoken!, data.file[0])).url,
    //             'document'
    //         );
        
    //         ctx.reply(script.payInvidualLesson.endWorkIndividual(user['name'] ?? "учень"), {
    //             reply_markup: {
    //                 one_time_keyboard: true,
    //                 keyboard: keyboards.toMenu()
    //             },
    //         });

    //         set('state')('EndRootManager')
    //     }
    //     else ctx.reply(script.errorException.paymentGettingError);
    // })
}