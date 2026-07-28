import { ObjectId } from "mongodb";
import { Message } from "../../base/main/types";
import { Markup } from "telegraf";
import { CheckException } from "../../base/handlers/check";
import script from "../general/script";
import keyboards from "../keyboard/keyboards";
import { liveKeyboard } from "../keyboard/livekeyboard";

export default async function CareService(onTextMessage: Message, dbProcess: any, db: any) {
    onTextMessage('UserLiveSupportHandler', async(ctx, user, set, data) => {
        if (data.text === 'ВІДМІНА'){
            const [ messages, chats ] = await dbProcess.GetMessageIDsLiveSupport(new ObjectId(user['userObjectCloseLiveSupport']));

            for(let n = 0; n < messages.length; n++){
                await ctx.telegram.editMessageReplyMarkup(chats[n], messages[n], undefined, Markup.inlineKeyboard(liveKeyboard(ctx?.chat?.id ?? -1, 'declined', user['userObjectCloseLiveSupport'])).reply_markup)
            }

            ctx.reply('дякуємо за звернення, сподіваємося, ваше питання було вирішено❤️', {
                reply_markup: {
                    one_time_keyboard: true,
                    keyboard: keyboards.toMenu()
                }
            });

            ctx.telegram.sendMessage(user['activeHelperLiveSupport'], "користувач закрив канал, тепер можете випити філіжанку кави", {
                reply_markup: {
                    one_time_keyboard: true,
                    keyboard: keyboards.toMenu()
                }
            })

            await dbProcess.ChangeAvaibiltyForOperator(parseInt(user['activeHelperLiveSupport']), true);
            await dbProcess.DeleteServiceCare(new ObjectId(user['userObjectCloseLiveSupport']));

            await db.set(parseInt(user['activeHelperLiveSupport']))('state')('EndRootManager');
            await set('state')('EndRootManager');
        }
        else{
            switch(true){
                case CheckException.TextException(data):
                    ctx.telegram.sendMessage(user['activeHelperLiveSupport'], data.text, {
                        reply_markup: {
                            one_time_keyboard: true,
                            keyboard: keyboards.liveSupportProbablyCancel()
                        }
                    })
                    break;

                case CheckException.FileException(data):
                    ctx.telegram.sendDocument(user['activeHelperLiveSupport'], data.file[0], {
                        caption: data.file[1],
                        reply_markup: {
                            one_time_keyboard: true,
                            keyboard: keyboards.liveSupportProbablyCancel()
                        }
                    })
                    break;

                case CheckException.PhotoException(data):
                    ctx.telegram.sendPhoto(user['activeHelperLiveSupport'], data.photo[0], {
                        caption: data.photo[1],
                        reply_markup: {
                            one_time_keyboard: true,
                            keyboard: keyboards.liveSupportProbablyCancel()
                        }
                    })
                    break;

                case CheckException.LocationException(data):
                    ctx.telegram.sendLocation(user['activeHelperLiveSupport'], data.location[0], data.location[1], {
                        reply_markup: {
                            one_time_keyboard: true,
                            keyboard: keyboards.liveSupportProbablyCancel()
                        }
                    })
                    break;

                case CheckException.PhoneException(data):
                    ctx.telegram.sendContact(user['activeHelperLiveSupport'], data.phone_number[0], user['name'], {
                        reply_markup: {
                            one_time_keyboard: true,
                            keyboard: keyboards.liveSupportProbablyCancel()
                        }
                    })
                    break;
        
                case CheckException.PollsException(data):
                    ctx.telegram.sendMessage(user['activeHelperLiveSupport'], "Користувач надіслав тип повідомлення Polls (котрий не підтримується)", {
                        reply_markup: {
                            one_time_keyboard: true,
                            keyboard: keyboards.liveSupportProbablyCancel()
                        }
                    })
        
                    ctx.reply("Вибачте, але такий тип повідомлення у нас не підтримується.", {
                        reply_markup: {
                            one_time_keyboard: true,
                            keyboard: keyboards.liveSupportProbablyCancel()
                        }
                    })
                    break;

                case CheckException.StickerException(data):
                    ctx.telegram.sendSticker(user['activeHelperLiveSupport'], data.stickers, {
                        reply_markup: {
                            one_time_keyboard: true,
                            keyboard: keyboards.liveSupportProbablyCancel()
                        }
                    })
                    break;

                case CheckException.VideoException(data):
                    ctx.telegram.sendVideo(user['activeHelperLiveSupport'], data.video[0], {
                        caption: data.video[1],
                        reply_markup: {
                            one_time_keyboard: true,
                            keyboard: keyboards.liveSupportProbablyCancel()
                        }
                    })
                    break;

                case CheckException.AudioException(data):
                    ctx.telegram.sendAudio(user['activeHelperLiveSupport'], data.audio, {
                        reply_markup: {
                            one_time_keyboard: true,
                            keyboard: keyboards.liveSupportProbablyCancel()
                        }
                    })
                    break;
                
                case CheckException.VoiceException(data):
                    ctx.telegram.sendVoice(user['activeHelperLiveSupport'], data.voice, {
                        reply_markup: {
                            one_time_keyboard: true,
                            keyboard: keyboards.liveSupportProbablyCancel()
                        }
                    })
                    break;
                
                case CheckException.VideoNoteException(data):
                    ctx.telegram.sendAudio(user['activeHelperLiveSupport'], data.video_circle, {
                        reply_markup: {
                            one_time_keyboard: true,
                            keyboard: keyboards.liveSupportProbablyCancel()
                        }
                    })
                    break;
                
                default:
                    ctx.reply("Вибачте, але таке не підтримується", {
                        reply_markup: {
                            one_time_keyboard: true,
                            keyboard: keyboards.liveSupportProbablyCancel()
                        }
                    });

                    ctx.telegram.sendMessage(user['activeHelperLiveSupport'], "Користувач надіслав непідтримуваний тип повідомлення.", {
                        reply_markup: {
                            one_time_keyboard: true,
                            keyboard: keyboards.liveSupportProbablyCancel()
                        }
                    })
                    break;
            }
        }
    })

    onTextMessage('OperatorLiveSupportHandler', async(ctx, user, set, data) => {
        if (data.text === 'ВІДМІНА'){
            const [ messages, chats ] = await dbProcess.GetMessageIDsLiveSupport(new ObjectId(user['operatorObjectCloseLiveSupport']));

            for(let n = 0; n < messages.length; n++){
                await ctx.telegram.editMessageReplyMarkup(chats[n], messages[n], undefined, Markup.inlineKeyboard(liveKeyboard(ctx?.chat?.id ?? -1, 'declined', user['operatorObjectCloseLiveSupport'])).reply_markup)
            }

            ctx.reply('прекрасно, тепер можете відпочивати', {
                reply_markup: {
                one_time_keyboard: true,
                keyboard: keyboards.toMenu()
                }
            })

            ctx.telegram.sendMessage(user['activeUserLiveSupport'], "дякуємо за звернення, сподіваємося, ваше питання було вирішено❤️", {
                reply_markup: {
                one_time_keyboard: true,
                keyboard: keyboards.toMenu()
                }
            })

            await dbProcess.ChangeAvaibiltyForOperator(ctx?.chat?.id ?? -1, true);
            await dbProcess.DeleteServiceCare(new ObjectId(user['operatorObjectCloseLiveSupport']));

            await db.set(parseInt(user['activeUserLiveSupport']))('state')('EndRootManager')
            await set('state')('EndRootManager');
        }
        else{
            switch(true){
                case CheckException.TextException(data):
                    ctx.telegram.sendMessage(user['activeUserLiveSupport'], data.text, {
                        reply_markup: {
                            one_time_keyboard: true,
                            keyboard: keyboards.liveSupportProbablyCancel()
                        }
                    })
                    break;

                case CheckException.FileException(data):
                    ctx.telegram.sendDocument(user['activeUserLiveSupport'], data.file[0], {
                        caption: data.file[1],
                        reply_markup: {
                            one_time_keyboard: true,
                            keyboard: keyboards.liveSupportProbablyCancel()
                        }
                    })
                    break;

                case CheckException.PhotoException(data):
                    ctx.telegram.sendPhoto(user['activeUserLiveSupport'], data.photo[0], {
                        caption: data.photo[1],
                        reply_markup: {
                            one_time_keyboard: true,
                            keyboard: keyboards.liveSupportProbablyCancel()
                        }
                    })
                    break;

                case CheckException.LocationException(data):
                    ctx.telegram.sendLocation(user['activeUserLiveSupport'], data.location[0], data.location[1], {
                        reply_markup: {
                            one_time_keyboard: true,
                            keyboard: keyboards.liveSupportProbablyCancel()
                        }
                    })
                    break;

                case CheckException.PhoneException(data):
                    ctx.telegram.sendContact(user['activeUserLiveSupport'], data.phone_number[0], user['name'], {
                        reply_markup: {
                            one_time_keyboard: true,
                            keyboard: keyboards.liveSupportProbablyCancel()
                            }
                    })
                    break;
        
                case CheckException.PollsException(data):
                    ctx.telegram.sendMessage(user['activeUserLiveSupport'], "Користувач надіслав тип повідомлення Polls (котрий не підтримується)", {
                        reply_markup: {
                            one_time_keyboard: true,
                            keyboard: keyboards.liveSupportProbablyCancel()
                        }
                    })
            
                    ctx.reply("Вибачте, але такий тип повідомлення у нас не підтримується.", {
                        reply_markup: {
                            one_time_keyboard: true,
                            keyboard: keyboards.liveSupportProbablyCancel()
                        }
                    })
                    break;

                case CheckException.StickerException(data):
                    ctx.telegram.sendSticker(user['activeUserLiveSupport'], data.stickers, {
                        reply_markup: {
                            one_time_keyboard: true,
                            keyboard: keyboards.liveSupportProbablyCancel()
                        }
                    })
                    break;

                case CheckException.VideoException(data):
                    ctx.telegram.sendVideo(user['activeUserLiveSupport'], data.video[0], {
                        caption: data.video[1],
                        reply_markup: {
                            one_time_keyboard: true,
                            keyboard: keyboards.liveSupportProbablyCancel()
                        }
                    })
                    break;

                case CheckException.AudioException(data):
                    ctx.telegram.sendAudio(user['activeUserLiveSupport'], data.audio, {
                        reply_markup: {
                            one_time_keyboard: true,
                            keyboard: keyboards.liveSupportProbablyCancel()
                        }
                    })
                    break;
                
                case CheckException.VoiceException(data):
                    ctx.telegram.sendVoice(user['activeUserLiveSupport'], data.voice, {
                        reply_markup: {
                            one_time_keyboard: true,
                            keyboard: keyboards.liveSupportProbablyCancel()
                        }
                    })
                    break;
                
                case CheckException.VideoNoteException(data):
                    ctx.telegram.sendAudio(user['activeUserLiveSupport'], data.video_circle, {
                        reply_markup: {
                            one_time_keyboard: true,
                            keyboard: keyboards.liveSupportProbablyCancel()
                        }
                    })
                    break;
                
                default:
                    ctx.reply("Вибачте, але таке не підтримується", {
                        reply_markup: {
                            one_time_keyboard: true,
                            keyboard: keyboards.liveSupportProbablyCancel()
                        }
                    });

                    ctx.telegram.sendMessage(user['activeUserLiveSupport'], "Користувач надіслав непідтримуваний тип повідомлення.", {
                        reply_markup: {
                            one_time_keyboard: true,
                            keyboard: keyboards.liveSupportProbablyCancel()
                        }
                    })
                    break;
            }
        }
    })

    onTextMessage('CareServiceQuestionHandler', async(ctx, user, set, data) => {
        const serviceCare = await dbProcess.GetServiceCareObject(new ObjectId(user['student_tmp_service_care_id']));

        if (data.text === 'ВІДМІНИТИ'){
            ctx.reply('окей, гадаємо це була помилка, гарного дня❤️', {
                reply_markup: {
                    one_time_keyboard: true,
                    keyboard: keyboards.toMenu()
                }
            })

            for(let n = 0; n < serviceCare!.messageIDs.length; n++){
                await ctx.telegram.editMessageReplyMarkup(serviceCare!.chatIDs[n], serviceCare!.messageIDs[n], undefined, Markup.inlineKeyboard(liveKeyboard(ctx?.chat?.id ?? -1, 'declined', user['userObjectCloseLiveSupport'])).reply_markup)
            }

            await dbProcess.DeleteServiceCare(serviceCare!._id);
            await set('temp_thanks_care_message')('');
            await set('state')('EndRootManager');
        }
        else if (CheckException.TextException(data)){
            await dbProcess.WriteAdditionalQuestionToServiceCare(serviceCare!._id, data.text);
            if (user['temp_thanks_care_message']) ctx.telegram.deleteMessage(ctx?.chat?.id ?? -1, parseInt(user['temp_thanks_care_message']));

            const temp_thanks_care_message = ctx.reply('супер, уточнюємо це', {
                reply_markup: {
                    one_time_keyboard: true,
                    keyboard: [[{ text: "ВІДМІНИТИ" }]]
                }
            })
            await set('temp_thanks_care_message')((await temp_thanks_care_message).message_id.toString());
        }
        else if (CheckException.PhotoException(data)){
            await dbProcess.WriteAdditionalQuestionToServiceCare(serviceCare!._id, undefined, 'photo', `${data.photo[0]};${data.photo[1]}`);
            if (user['temp_thanks_care_message']) ctx.telegram.deleteMessage(ctx?.chat?.id ?? -1, parseInt(user['temp_thanks_care_message']));

            const temp_thanks_care_message = ctx.reply('супер, уточнюємо це', {
                reply_markup: {
                    one_time_keyboard: true,
                    keyboard: [[{ text: "ВІДМІНИТИ" }]]
                }
            })
            await set('temp_thanks_care_message')((await temp_thanks_care_message).message_id.toString());
        }
        else if (CheckException.VideoException(data)){
            await dbProcess.WriteAdditionalQuestionToServiceCare(serviceCare!._id, undefined, 'video', `${data.video[0]};${data.video[1]}`);
            if (user['temp_thanks_care_message']) ctx.telegram.deleteMessage(ctx?.chat?.id ?? -1, parseInt(user['temp_thanks_care_message']));

            const temp_thanks_care_message = ctx.reply('супер, уточнюємо це', {
                reply_markup: {
                    one_time_keyboard: true,
                    keyboard: [[{ text: "ВІДМІНИТИ" }]]
                }
            })
            await set('temp_thanks_care_message')((await temp_thanks_care_message).message_id.toString());
        }
        else if (CheckException.AudioException(data)){
            await dbProcess.WriteAdditionalQuestionToServiceCare(serviceCare!._id, undefined, 'audio', data.audio);
            if (user['temp_thanks_care_message']) ctx.telegram.deleteMessage(ctx?.chat?.id ?? -1, parseInt(user['temp_thanks_care_message']));

            const temp_thanks_care_message = ctx.reply('супер, уточнюємо це', {
                reply_markup: {
                    one_time_keyboard: true,
                    keyboard: [[{ text: "ВІДМІНИТИ" }]]
                }
            })
            await set('temp_thanks_care_message')((await temp_thanks_care_message).message_id.toString());
        }
        else if (CheckException.StickerException(data)){
            await dbProcess.WriteAdditionalQuestionToServiceCare(serviceCare!._id, undefined, 'sticker', data.stickers);
            if (user['temp_thanks_care_message']) ctx.telegram.deleteMessage(ctx?.chat?.id ?? -1, parseInt(user['temp_thanks_care_message']));

            const temp_thanks_care_message = ctx.reply('супер, уточнюємо це', {
                reply_markup: {
                    one_time_keyboard: true,
                    keyboard: [[{ text: "ВІДМІНИТИ" }]]
                }
            })
            await set('temp_thanks_care_message')((await temp_thanks_care_message).message_id.toString());
        }
        else if (CheckException.LocationException(data)){
            await dbProcess.WriteAdditionalQuestionToServiceCare(serviceCare!._id, undefined, 'location', `${data.location[0]};${data.location[1]}`);
            if (user['temp_thanks_care_message']) ctx.telegram.deleteMessage(ctx?.chat?.id ?? -1, parseInt(user['temp_thanks_care_message']));

            const temp_thanks_care_message = ctx.reply('супер, уточнюємо це', {
                reply_markup: {
                    one_time_keyboard: true,
                    keyboard: [[{ text: "ВІДМІНИТИ" }]]
                }
            })
            await set('temp_thanks_care_message')((await temp_thanks_care_message).message_id.toString());
        }
        else if (CheckException.VideoNoteException(data)){
            await dbProcess.WriteAdditionalQuestionToServiceCare(serviceCare!._id, undefined, 'video_note', data.video_circle);
            if (user['temp_thanks_care_message']) ctx.telegram.deleteMessage(ctx?.chat?.id ?? -1, parseInt(user['temp_thanks_care_message']));

            const temp_thanks_care_message = ctx.reply('супер, уточнюємо це', {
                reply_markup: {
                    one_time_keyboard: true,
                    keyboard: [[{ text: "ВІДМІНИТИ" }]]
                }
            })
            await set('temp_thanks_care_message')((await temp_thanks_care_message).message_id.toString());
        }
        else if (CheckException.VoiceException(data)){
            await dbProcess.WriteAdditionalQuestionToServiceCare(serviceCare!._id, undefined, 'voice', data.voice);
            if (user['temp_thanks_care_message']) ctx.telegram.deleteMessage(ctx?.chat?.id ?? -1, parseInt(user['temp_thanks_care_message']));

            const temp_thanks_care_message = ctx.reply('супер, уточнюємо це', {
                reply_markup: {
                    one_time_keyboard: true,
                    keyboard: [[{ text: "ВІДМІНИТИ" }]]
                }
            })
            await set('temp_thanks_care_message')((await temp_thanks_care_message).message_id.toString());
        }
        else if (CheckException.PhoneException(data)){
            await dbProcess.WriteAdditionalQuestionToServiceCare(serviceCare!._id, undefined, 'phone', `${data.phone_number[0]};${data.phone_number[1]}`);
            if (user['temp_thanks_care_message']) ctx.telegram.deleteMessage(ctx?.chat?.id ?? -1, parseInt(user['temp_thanks_care_message']));

            const temp_thanks_care_message = ctx.reply('супер, уточнюємо це', {
                reply_markup: {
                    one_time_keyboard: true,
                    keyboard: [[{ text: "ВІДМІНИТИ" }]]
                }
            })
            await set('temp_thanks_care_message')((await temp_thanks_care_message).message_id.toString());
        }
        else if (CheckException.FileException(data)){
            await dbProcess.WriteAdditionalQuestionToServiceCare(serviceCare!._id, undefined, 'file', `${data.file[0]};${data.file[1]}`);
            if (user['temp_thanks_care_message']) ctx.telegram.deleteMessage(ctx?.chat?.id ?? -1, parseInt(user['temp_thanks_care_message']));

            const temp_thanks_care_message = ctx.reply('супер, уточнюємо це', {
                reply_markup: {
                    one_time_keyboard: true,
                    keyboard: [[{ text: "ВІДМІНИТИ" }]]
                }
            })
            await set('temp_thanks_care_message')((await temp_thanks_care_message).message_id.toString());
        }
        else ctx.reply(script.errorException.textGettingError.defaultException);
    })
}