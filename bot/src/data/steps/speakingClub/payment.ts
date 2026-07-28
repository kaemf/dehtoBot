import { ObjectId } from "mongodb";
import { CheckException } from "../../../base/handlers/check";
import { Message } from "../../../base/main/types";
import script from "../../general/script";
import keyboards from "../../keyboard/keyboards";
import { SendNotification,  } from "../../notifications/notificationProcess";
import { inlinePay } from "../../keyboard/paymentButtons";
import DateRecord from "../../../base/handlers/getTime";
import { Context, Telegraf } from "telegraf";
import { Update } from "telegraf/typings/core/types/typegram";
import clubPackets from "../../course/speakingClub";
import Monobank from "../../../base/payment/mono";

export default async function Payment(onTextMessage: Message, onPhotoMessage: Message, dbProcess: any, db: any, bot: Telegraf<Context<Update>>) {
    // Check count of lessons and pay more if it need
    onTextMessage('RespondCheckLessonsAndGetLessons', async(ctx, user, set, data) => {
        const userObject = await dbProcess.ShowOneUser(ctx?.chat?.id ?? -1);
        if (CheckException.BackRoot(data)){
            ctx.reply("Виберіть одну із запропонованих кнопок", {
                parse_mode: "Markdown",
                reply_markup: {
                one_time_keyboard: true,
                keyboard: await keyboards.speakingClubMenu(userObject!.role)
                },
            });

            await set('state')('ActionClubRespondAndRootAction');
        }
        else if (data.text === 'так'){
            await set('temp-prev-state')('countCheck-state');
            ctx.reply(script.speakingClub.payPacketLesson, {
                reply_markup: {
                    one_time_keyboard: true,
                    keyboard: keyboards.payPacketLessons()
                },
            });
            await set('state')('RespondTypePacketAndGetPayment');
        }
        else if (data.text === 'ні'){
            ctx.reply(script.speakingClub.trialLesson.ifNo, {
                reply_markup: {
                    one_time_keyboard: true,
                    keyboard: keyboards.toMenu()
                },
            });

            await set('state')('EndRootManager');
        }
        else ctx.reply(script.errorException.chooseButtonError, {
            reply_markup: {
                one_time_keyboard: true,
                keyboard: keyboards.yesNo()
            }
        });
    })

    // Pay Club Type
    onTextMessage('RespondTypePacketAndGetPayment', async(ctx, user, set, data) => {
        const prevState = user['temp-prev-state'],
            currentUser = await dbProcess.ShowOneUser(ctx?.chat?.id ?? -1);

        if (CheckException.BackRoot(data) && prevState === 'clubList-state'){
            const results = await dbProcess.ShowAll();
        
            for (let i = 0; i < results.length; i++) {
                await ctx.reply(script.speakingClub.report.showClub(
                    i + 1,
                    results[i].title,
                    dbProcess.getDateClub(new Date(results[i].teacher)),
                    results[i].date,
                    results[i].time,
                    results[i].count > 0 ? `<b>кількість доступних місць</b>: ${results[i].count}` : `❌ немає вільних місць ❌`
                ));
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
        else if (CheckException.BackRoot(data) && prevState === 'menu-state'){
            ctx.reply("Виберіть одну із запропонованих кнопок", {
                reply_markup: {
                    one_time_keyboard: true,
                    keyboard: await keyboards.speakingClubMenu(currentUser!.role)
                }
            });

            await set('state')('ActionClubRespondAndRootAction');
        }
        else if (CheckException.BackRoot(data) && prevState === 'countCheck-state'){
            if (currentUser!.count > 0){
                ctx.reply(script.speakingClub.lessLessons(currentUser!.count), {
                    reply_markup: {
                        one_time_keyboard: true,
                        keyboard: keyboards.toMenu()
                    }
                });
                await set('state')('EndRootManager');
            }
            else{
                ctx.reply(script.speakingClub.lessLessons(currentUser!.count), {
                    reply_markup: {
                        one_time_keyboard: true,
                        keyboard: keyboards.yesNo()
                    }
                });
                await set('state')('RespondCheckLessonsAndGetLessons');
            }
        }
        else if (CheckException.RegularButtons(keyboards.payPacketLessons(), data.text)){
          const mono = new Monobank(),
            invoice = await mono.createMonobankInvoice(
              `${clubPackets[data.text].name} (${clubPackets[data.text].count} ${clubPackets[data.text].name === 'Разове заняття' ? 'заняття' : 'занять'})`, 
              clubPackets[data.text].price,
              { 
                typeOfLessons : `SpeakingClub,${clubPackets[data.text].name},${user['sc_request_torecord_usertoclub']}`, 
                countOfLessons : clubPackets[data.text].count, 
                idUser : ctx?.chat?.id ?? -1 
              }
            );

          ctx.reply(script.speakingClub.paymentClubRequest(clubPackets[data.text].name, clubPackets[data.text].price), {
            reply_markup: {
              inline_keyboard: inlinePay(invoice)
            }
          })

          await set('club-typeclub')(data.text);
        }
        else ctx.reply(script.errorException.chooseButtonError, {
          reply_markup: {
            one_time_keyboard: true,
            keyboard: keyboards.payPacketLessons()
          }
        })
    })

    // onPhotoMessage('RespondPaymentAndGetCourseOrFinal', async(ctx, user, set, data) => {
    //     const id = ctx?.chat?.id ?? -1,
    //       get = db.get(id),
    //       clubIndex = user['sc_request_torecord_usertoclub'];
    
    //     if (CheckException.BackRoot(data)){
    //       ctx.reply(script.speakingClub.payPacketLesson, {
    //         reply_markup: {
    //           one_time_keyboard: true,
    //           keyboard: keyboards.payPacketLessons()
    //         },
    //       });
    //       await set('state')('RespondTypePacketAndGetPayment');
    //     }
    //     else if (CheckException.PhotoException(data)){
    //       await set('paymentStatusClubOrPacket')('unknown');
    //       const paymentStatus = await get('paymentStatusClubOrPacket') ?? 'unknown',
    //         unique_file_id = data.photo[0],
    //         date = DateRecord();
    
    //       switch (user['club-typeclub']){
    //         case "Разове заняття":
    //           SendClubPaymentNotificationWithMediaAndKeyboard(
    //             bot,
    //             script.speakingClub.report.forAcceptPayment.Once(user['name'], user['username'], user['phone_number'], date),
    //             {_fileid: unique_file_id},
    //             'photo',
    //             ClubInlineKeyboardGenerate(user['club-typeclub'], id, clubIndex, paymentStatus, undefined, date),
    //           )
    //           break;
    
    //         case "Шпрах клуб":
    //           SendClubPaymentNotificationWithMediaAndKeyboard(
    //             bot,
    //             script.speakingClub.report.forAcceptPayment.nonPlus(user['name'], user['username'], user['phone_number'], date),
    //             { _fileid: unique_file_id},
    //             'photo',
    //             ClubInlineKeyboardGenerate(user['club-typeclub'], id, clubIndex, paymentStatus, 's', date),
    //           )
    //           break;
    
    //         case "Шпрах клуб плюс":
    //           await set('sc_clubplus_proof')(data.photo[0]);
    //           await set('sc_clubplus_typeproof')('photo');
    //           ctx.reply(script.speakingClub.thanksType.typePlus, {
    //             parse_mode: "Markdown",
    //             reply_markup: {
    //               one_time_keyboard: true,
    //               keyboard: keyboards.coursesTeacherOnHour()
    //             },
    //           });
    //           await set('state')('RespondCourseAndGetMail');
    //           break;
    
    //         default:
    //           ctx.reply('Вибачте за труднощі, але виникла помилка.\n\nПри можливості, повідомте підтримку. Код помилки: ERROR_CLUB_TYPECLUB_UNCORRECT_IN_RESPOND_PAYMENT');
    //           break;
    //       }
    //     }
    //     else if (CheckException.FileException(data)){
    //       const paymentStatus = await get('paymentStatusClubOrPacket') ?? 'unknown',
    //         unique_file_id = data.file[0],
    //         date = DateRecord();
    
    //       switch (user['club-typeclub']){
    //         case 'Разове заняття':
    //           SendClubPaymentNotificationWithMediaAndKeyboard(
    //             bot,
    //             script.speakingClub.report.forAcceptPayment.Once(user['name'], user['username'], user['phone_number'], date),
    //             { _fileid: unique_file_id },
    //             'document',
    //             ClubInlineKeyboardGenerate(user['club-typeclub'], id, clubIndex, paymentStatus, undefined, date),
    //           )
    //           break;
    
    //         case "Шпрах клуб":
    //           SendClubPaymentNotificationWithMediaAndKeyboard(
    //             bot,
    //             script.speakingClub.report.forAcceptPayment.nonPlus(user['name'], user['username'], user['phone_number'], date),
    //             { _fileid: unique_file_id },
    //             'document',
    //             ClubInlineKeyboardGenerate(user['club-typeclub'], id, clubIndex, paymentStatus, 's', date),
    //           )
    //           break;
    
    //         case "Шпрах клуб плюс":
    //           await set('sc_clubplus_proof')(data.file[0]);
    //           await set('sc_clubplus_typeproof')('file');
    //           ctx.reply(script.speakingClub.thanksType.typePlus, {
    //             reply_markup: {
    //               one_time_keyboard: true,
    //               keyboard: keyboards.coursesTeacherOnHour()
    //             },
    //           });
    //           await set('state')('RespondCourseAndGetMail');
    //           break;
    
    //         default:
    //           ctx.reply('Вибачте за труднощі, але виникла помилка.\n\nПри можливості, повідомте підтримку. Код помилки: ERROR_CLUB_TYPECLUB_UNCORRECT_IN_RESPOND_PAYMENT');
    //           break;
    //       }
    //     }
    //     else ctx.reply(script.errorException.paymentGettingError);
    // })

    onTextMessage('RespondCourseAndGetMail', async(ctx, user, set, data) => {
        if (CheckException.BackRoot(data)){
          const mono = new Monobank(),
            invoice = await mono.createMonobankInvoice(
              `${clubPackets[user['club-typeclub']].name} (${clubPackets[user['club-typeclub']].count} ${clubPackets[user['club-typeclub']].name === 'Разове заняття' ? 'заняття' : 'занять'})`, 
              clubPackets[user['club-typeclub']].price,
              { typeOfLessons : `SpeakingClub,${user['sc_request_torecord_usertoclub']}`, countOfLessons : clubPackets[user['club-typeclub']].count, idUser : ctx?.chat?.id ?? -1 }
            );

          ctx.reply(script.speakingClub.paymentClubRequest(clubPackets[user['club-typeclub']].name, clubPackets[user['club-typeclub']].price), {
            reply_markup: {
              inline_keyboard: inlinePay(invoice)
            }
          })
        }
        else if (CheckException.RegularButtons(keyboards.coursesTeacherOnHour(), data.text)){
          await set('club-coursename')(data.text);
    
          ctx.reply(script.speakingClub.getMail);
          await set('state')('RespondMailAndFinal');
        }
        else{
          ctx.reply(script.errorException.chooseButtonError, {
            parse_mode: "Markdown",
            reply_markup: {
              one_time_keyboard: true,
              keyboard: keyboards.coursesTeacherOnHour()
            },
          });
        }
    })

    onTextMessage('RespondMailAndFinal', async(ctx, user, set, data) => {
        const get = db.get(ctx?.chat?.id ?? -1);
        //set mail

        if (CheckException.BackRoot(data)){
            ctx.reply(script.speakingClub.thanksType.typePlus, {
                parse_mode: "Markdown",
                reply_markup: {
                one_time_keyboard: true,
                keyboard: keyboards.coursesTeacherOnHour()
                },
            });
            await set('state')('RespondCourseAndGetMail')
        }
        else if (CheckException.TextException(data)){
            await set('paymentStatusClubOrPacket')('unknown');
            const paymentStatus = await get('paymentStatusClubOrPacket') ?? 'unknown',
                typeOfProof = user['sc_clubplus_typeproof'],
                course = user['club-coursename'];

            if (await dbProcess.SetMailForUser(ctx?.chat?.id ?? -1, data.text)){
                await set('sc_local_user_mail')(data.text);
                const date = DateRecord();

                SendNotification(
                  bot,
                  script.speakingClub.report.forAcceptPayment.Plus(user['name'], user['username'], user['phone_number'], data.text, course, date)
                )
        
                ctx.reply(script.speakingClub.thanksAfterMail(user['name'], user['club-coursename']), {
                    reply_markup: {
                        one_time_keyboard: true,
                        keyboard: keyboards.toMenu()
                    }
                });
        
                await set('state')('EndRootManager');
            }
            else ctx.reply(script.errorException.textGettingError.mailException);
        }
        else ctx.reply(script.errorException.textGettingError.defaultException);
    })
}