import { CheckException } from "../../base/handlers/check";
import { Message } from "../../base/main/types";
import script from "../general/script";
import keyboards from "../keyboard/keyboards";

export default async function AdminNotifications(onTextMessage: Message, dbProcess: any) {
    onTextMessage('AdminNotificationRepondText', async(ctx, user, set, data) => {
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
        else if (CheckException.TextException(data)){
            await set('admin_notification_type_of_files')('text');
            await set('admin_notification_text')(data.text);

            ctx.reply('кому ви хочете віправити це сповіщення?', {
                reply_markup: {
                    one_time_keyboard: true,
                    keyboard: keyboards.notificationSenders()
                }
            })

            await set('state')('AdminNotificationHandler');
        }
        else if (CheckException.PhotoException(data)){
            await set('admin_notification_type_of_files')('photo');
            await set('admin_notification_capture_text')(data.photo[1]);
            await set('admin_notification_media')(data.photo[0]);

            ctx.reply('кому ви хочете віправити це сповіщення?', {
                reply_markup: {
                    one_time_keyboard: true,
                    keyboard: keyboards.notificationSenders()
                }
            })

            await set('state')('AdminNotificationHandler');
        }
        else if (CheckException.FileException(data)){
            await set('admin_notification_type_of_files')('file');
            await set('admin_notification_capture_text')(data.file[1]);
            await set('admin_notification_media')(data.file[0]);

            ctx.reply('кому ви хочете віправити це сповіщення?', {
                reply_markup: {
                    one_time_keyboard: true,
                    keyboard: keyboards.notificationSenders()
                }
            })

            await set('state')('AdminNotificationHandler');
        }
        else if (CheckException.VideoNoteException(data)){
            await set('admin_notification_type_of_files')('video_circle');
            await set('admin_notification_media')(data.video_circle);

            ctx.reply('кому ви хочете віправити це сповіщення?', {
                reply_markup: {
                    one_time_keyboard: true,
                    keyboard: keyboards.notificationSenders()
                }
            })

            await set('state')('AdminNotificationHandler');
        }
        else if (CheckException.VoiceException(data)){
            await set('admin_notification_type_of_files')('voice');
            await set('admin_notification_media')(data.voice);

            ctx.reply('кому ви хочете віправити це сповіщення?', {
                reply_markup: {
                    one_time_keyboard: true,
                    keyboard: keyboards.notificationSenders()
                }
            })

            await set('state')('AdminNotificationHandler');
        }
        else if (CheckException.VideoException(data)){
            await set('admin_notification_type_of_files')('video');
            await set('admin_notification_capture_text')(data.video[1]);
            await set('admin_notification_media')(data.video[0]);

            ctx.reply('кому ви хочете віправити це сповіщення?', {
                reply_markup: {
                    one_time_keyboard: true,
                    keyboard: keyboards.notificationSenders()
                }
            })

            await set('state')('AdminNotificationHandler');
        }
        else if (CheckException.AudioException(data)){
            await set('admin_notification_type_of_files')('audio');
            await set('admin_notification_media')(data.audio);

            ctx.reply('кому ви хочете віправити це сповіщення?', {
                reply_markup: {
                    one_time_keyboard: true,
                    keyboard: keyboards.notificationSenders()
                }
            })

            await set('state')('AdminNotificationHandler');
        }
        else if (CheckException.StickerException(data)){
            await set('admin_notification_type_of_files')('sticker');
            await set('admin_notification_media')(data.stickers);

            ctx.reply('кому ви хочете віправити це сповіщення?', {
                reply_markup: {
                    one_time_keyboard: true,
                    keyboard: keyboards.notificationSenders()
                }
            })

            await set('state')('AdminNotificationHandler');
        }
        else if (CheckException.LocationException(data)){
            await set('admin_notification_type_of_files')('location');
            await set('admin_notification_media')(`${data.location[0]},${data.location[1]}`);
            
            ctx.reply('кому ви хочете віправити це сповіщення?', {
                reply_markup: {
                    one_time_keyboard: true,
                    keyboard: keyboards.notificationSenders()
                }
            })

            await set('state')('AdminNotificationHandler');
        }
        else if (CheckException.PhoneException(data)){
            await set('admin_notification_type_of_files')('phone');
            await set('admin_notification_media')(`${data.phone_number[0]},${data.phone_number[1]}`);

            ctx.reply('кому ви хочете віправити це сповіщення?', {
                reply_markup: {
                    one_time_keyboard: true,
                    keyboard: keyboards.notificationSenders()
                }
            })

            await set('state')('AdminNotificationHandler');
        }
        else ctx.reply(script.errorException.textGettingError.defaultException);
    })

    onTextMessage('AdminNotificationHandler', async(ctx, user, set, data) => {
        const AllUsers = await dbProcess.ShowAllUsers();
        if (CheckException.BackRoot(data)){
            ctx.reply('напишіть текст сповіщення, який ви хочете віправити');
            await set('state')('AdminNotificationRepondText');
        }
        else{
            switch(data.text){
                case "Усім користувачам":
                    for (let i = 0; i < AllUsers.length; i++){
                        if (AllUsers[i].id !== ctx?.chat?.id){
                            try{
                                switch(user['admin_notification_type_of_files']){
                                    case "text":
                                        ctx.telegram.sendMessage(AllUsers[i].id, user['admin_notification_text']).then(() => console.log('')).catch((err) => console.log(err));

                                        await set('admin_notification_type_of_files')('');
                                        await set('admin_notification_capture_text')('');
                                        await set('admin_notification_text')('');
                                        await set('admin_notification_media')('');

                                        break;
                    
                                    case "photo":
                                        ctx.telegram.sendPhoto(AllUsers[i].id, user['admin_notification_media'], {caption: user['admin_notification_capture_text']}).then(() => console.log('')).catch((err) => console.log(err));

                                        await set('admin_notification_type_of_files')('');
                                        await set('admin_notification_capture_text')('');
                                        await set('admin_notification_text')('');
                                        await set('admin_notification_media')('');

                                        break;
                    
                                    case "file":
                                        ctx.telegram.sendDocument(AllUsers[i].id, user['admin_notification_media'], {caption: user['admin_notification_capture_text']}).then(() => console.log('')).catch((err) => console.log(err));

                                        await set('admin_notification_type_of_files')('');
                                        await set('admin_notification_capture_text')('');
                                        await set('admin_notification_text')('');
                                        await set('admin_notification_media')('');

                                        break;
                    
                                    case "voice":
                                        ctx.telegram.sendVoice(AllUsers[i].id, user['admin_notification_media']).then(() => console.log('')).catch((err) => console.log(err));

                                        await set('admin_notification_type_of_files')('');
                                        await set('admin_notification_capture_text')('');
                                        await set('admin_notification_text')('');
                                        await set('admin_notification_media')('');

                                        break;
                    
                                    case "video":
                                        ctx.telegram.sendVideo(AllUsers[i].id, user['admin_notification_media'], {caption: user['admin_notification_capture_text']}).then(() => console.log('')).catch((err) => console.log(err));

                                        await set('admin_notification_type_of_files')('');
                                        await set('admin_notification_capture_text')('');
                                        await set('admin_notification_text')('');
                                        await set('admin_notification_media')('');

                                        break;
                    
                                    case "location":
                                        ctx.telegram.sendLocation(AllUsers[i].id, parseInt(user['admin_notification_media'].split(',')[0]), parseInt(user['admin_notification_media'].split(',')[1])).then(() => console.log('')).catch((err) => console.log(err));

                                        await set('admin_notification_type_of_files')('');
                                        await set('admin_notification_capture_text')('');
                                        await set('admin_notification_media')('');

                                        break;
                    
                                    case "phone":
                                        ctx.telegram.sendContact(AllUsers[i].id, user['admin_notification_media'].split(',')[0], user['admin_notification_media'].split(',')[1]).then(() => console.log('')).catch((err) => console.log(err));

                                        await set('admin_notification_type_of_files')('');
                                        await set('admin_notification_capture_text')('');
                                        await set('admin_notification_text')('');
                                        await set('admin_notification_media')('');

                                        break;
                    
                                    case "sticker":
                                        ctx.telegram.sendSticker(AllUsers[i].id, user['admin_notification_media']).then(() => console.log('')).catch((err) => console.log(err));

                                        await set('admin_notification_type_of_files')('');
                                        await set('admin_notification_capture_text')('');
                                        await set('admin_notification_text')('');
                                        await set('admin_notification_media')('');

                                        break;
                    
                                    case "audio":
                                        ctx.telegram.sendAudio(AllUsers[i].id, user['admin_notification_media']).then(() => console.log('')).catch((err) => console.log(err));

                                        await set('admin_notification_type_of_files')('');
                                        await set('admin_notification_capture_text')('');
                                        await set('admin_notification_text')('');
                                        await set('admin_notification_media')('');

                                        break;
                    
                                    default:
                                        ctx.reply('невідомий тип файлу, спробуйте ще раз, будь ласка');

                                        break;
                
                                }
                            } catch(error) {
                                console.error(error);
                            }
                        }
                    }

                    ctx.reply('віправлено ✅', {
                        reply_markup: {
                            one_time_keyboard: true,
                            keyboard: keyboards.toMenu()
                        }
                    })

                    await set('state')('EndRootManager')
                    
                    break;

                case "Лише викладачам":
                    for (let i = 0; i < AllUsers.length; i++){
                        if (AllUsers[i].role === 'teacher'){
                            try{
                                switch(user['admin_notification_type_of_files']){
                                    case "text":
                                        ctx.telegram.sendMessage(AllUsers[i].id, user['admin_notification_text']).then(() => console.log('')).catch((err) => console.log(err));

                                        await set('admin_notification_type_of_files')('');
                                        await set('admin_notification_capture_text')('');
                                        await set('admin_notification_media')('');

                                        break;
                    
                                    case "photo":
                                        ctx.telegram.sendPhoto(AllUsers[i].id, user['admin_notification_media'], {caption: user['admin_notification_capture_text']}).then(() => console.log('')).catch((err) => console.log(err));

                                        await set('admin_notification_type_of_files')('');
                                        await set('admin_notification_capture_text')('');
                                        await set('admin_notification_media')('');

                                        break;
                    
                                    case "file":
                                        ctx.telegram.sendDocument(AllUsers[i].id, user['admin_notification_media'], {caption: user['admin_notification_capture_text']}).then(() => console.log('')).catch((err) => console.log(err));

                                        await set('admin_notification_type_of_files')('');
                                        await set('admin_notification_capture_text')('');
                                        await set('admin_notification_media')('');

                                        break;
                    
                                    case "voice":
                                        ctx.telegram.sendVoice(AllUsers[i].id, user['admin_notification_media']).then(() => console.log('')).catch((err) => console.log(err));

                                        await set('admin_notification_type_of_files')('');
                                        await set('admin_notification_capture_text')('');
                                        await set('admin_notification_media')('');

                                        break;
                    
                                    case "video":
                                        ctx.telegram.sendVideo(AllUsers[i].id, user['admin_notification_media'], {caption: user['admin_notification_capture_text']}).then(() => console.log('')).catch((err) => console.log(err));

                                        await set('admin_notification_type_of_files')('');
                                        await set('admin_notification_capture_text')('');
                                        await set('admin_notification_media')('');

                                        break;
                    
                                    case "location":
                                        ctx.telegram.sendLocation(AllUsers[i].id, parseInt(user['admin_notification_media'].split(',')[0]), parseInt(user['admin_notification_media'].split(',')[1])).then(() => console.log('')).catch((err) => console.log(err));

                                        await set('admin_notification_type_of_files')('');
                                        await set('admin_notification_capture_text')('');
                                        await set('admin_notification_media')('');

                                        break;
                    
                                    case "phone":
                                        ctx.telegram.sendContact(AllUsers[i].id, user['admin_notification_media'].split(',')[0], user['admin_notification_media'].split(',')[1]).then(() => console.log('')).catch((err) => console.log(err));

                                        await set('admin_notification_type_of_files')('');
                                        await set('admin_notification_capture_text')('');
                                        await set('admin_notification_media')('');

                                        break;
                    
                                    case "sticker":
                                        ctx.telegram.sendSticker(AllUsers[i].id, user['admin_notification_media']).then(() => console.log('')).catch((err) => console.log(err));

                                        await set('admin_notification_type_of_files')('');
                                        await set('admin_notification_capture_text')('');
                                        await set('admin_notification_media')('');

                                        break;
                    
                                    case "audio":
                                        ctx.telegram.sendAudio(AllUsers[i].id, user['admin_notification_media']).then(() => console.log('')).catch((err) => console.log(err));

                                        await set('admin_notification_type_of_files')('');
                                        await set('admin_notification_capture_text')('');
                                        await set('admin_notification_media')('');

                                        break;
                    
                                    default:
                                        ctx.reply('невідомий тип файлу, спробуйте ще раз, будь ласка');

                                        break;
                
                                }
                            } catch (err) {
                                console.log("Error to send message to user " +AllUsers[i].name +":"+err);
                                ctx.reply(`не вдалося надіслати сповіщення користувачу ${AllUsers[i].name} :( Скоріш за все він нас заблокував)`)
                            }
                        }
                    }

                    ctx.reply('віправлено ✅', {
                        reply_markup: {
                            one_time_keyboard: true,
                            keyboard: keyboards.toMenu()
                        }
                    })

                    await set('state')('EndRootManager');

                    break;

                case "Лише студентам":
                    for (let i = 0; i < AllUsers.length; i++){
                        if (AllUsers[i].role === 'student'){
                            try{
                                switch(user['admin_notification_type_of_files']){
                                    case "text":
                                        ctx.telegram.sendMessage(AllUsers[i].id, user['admin_notification_text']).then(() => console.log('')).catch((err) => console.log(err));

                                        await set('admin_notification_type_of_files')('');
                                        await set('admin_notification_capture_text')('');
                                        await set('admin_notification_text')('');
                                        await set('admin_notification_media')('');

                                        break;
                    
                                    case "photo":
                                        ctx.telegram.sendPhoto(AllUsers[i].id, user['admin_notification_media'], {caption: user['admin_notification_capture_text']}).then(() => console.log('')).catch((err) => console.log(err));

                                        await set('admin_notification_type_of_files')('');
                                        await set('admin_notification_capture_text')('');
                                        await set('admin_notification_text')('');
                                        await set('admin_notification_media')('');

                                        break;
                    
                                    case "file":
                                        ctx.telegram.sendDocument(AllUsers[i].id, user['admin_notification_media'], {caption: user['admin_notification_capture_text']}).then(() => console.log('')).catch((err) => console.log(err));

                                        await set('admin_notification_type_of_files')('');
                                        await set('admin_notification_capture_text')('');
                                        await set('admin_notification_text')('');
                                        await set('admin_notification_media')('');

                                        break;
                    
                                    case "voice":
                                        ctx.telegram.sendVoice(AllUsers[i].id, user['admin_notification_media']).then(() => console.log('')).catch((err) => console.log(err));

                                        await set('admin_notification_type_of_files')('');
                                        await set('admin_notification_capture_text')('');
                                        await set('admin_notification_text')('');
                                        await set('admin_notification_media')('');

                                        break;
                    
                                    case "video":
                                        ctx.telegram.sendVideo(AllUsers[i].id, user['admin_notification_media'], {caption: user['admin_notification_capture_text']}).then(() => console.log('')).catch((err) => console.log(err));

                                        await set('admin_notification_type_of_files')('');
                                        await set('admin_notification_capture_text')('');
                                        await set('admin_notification_text')('');
                                        await set('admin_notification_media')('');

                                        break;
                    
                                    case "location":
                                        ctx.telegram.sendLocation(AllUsers[i].id, parseInt(user['admin_notification_media'].split(',')[0]), parseInt(user['admin_notification_media'].split(',')[1])).then(() => console.log('')).catch((err) => console.log(err));

                                        await set('admin_notification_type_of_files')('');
                                        await set('admin_notification_capture_text')('');
                                        await set('admin_notification_media')('');

                                        break;
                    
                                    case "phone":
                                        ctx.telegram.sendContact(AllUsers[i].id, user['admin_notification_media'].split(',')[0], user['admin_notification_media'].split(',')[1]).then(() => console.log('')).catch((err) => console.log(err));

                                        await set('admin_notification_type_of_files')('');
                                        await set('admin_notification_capture_text')('');
                                        await set('admin_notification_text')('');
                                        await set('admin_notification_media')('');

                                        break;
                    
                                    case "sticker":
                                        ctx.telegram.sendSticker(AllUsers[i].id, user['admin_notification_media']).then(() => console.log('')).catch((err) => console.log(err));
                                        
                                        await set('admin_notification_type_of_files')('');
                                        await set('admin_notification_capture_text')('');
                                        await set('admin_notification_text')('');
                                        await set('admin_notification_media')('');
                                        
                                        break;
                    
                                    case "audio":
                                        ctx.telegram.sendAudio(AllUsers[i].id, user['admin_notification_media']).then(() => console.log('')).catch((err) => console.log(err));

                                        await set('admin_notification_type_of_files')('');
                                        await set('admin_notification_capture_text')('');
                                        await set('admin_notification_text')('');
                                        await set('admin_notification_media')('');

                                        break;
                    
                                    default:
                                        ctx.reply('невідомий тип файлу, спробуйте ще раз, будь ласка');

                                        break;
                                }
                            } catch (err) {
                                console.log("Error to send message to user " +AllUsers[i].name +":"+err);
                                ctx.reply(`не вдалося надіслати сповіщення користувачу ${AllUsers[i].name} :( Скоріш за все він нас заблокував)`)
                            }
                        }
                    }

                    ctx.reply('віправлено ✅', {
                        reply_markup: {
                            one_time_keyboard: true,
                            keyboard: keyboards.toMenu()
                        }
                    })

                    await set('state')('EndRootManager');
                    break;

                case "Відправити конкретному юзеру":
                    ctx.reply('введіть його ID / повне ім’я / номер телефону / нік в телеграмі');

                    await set('state')('AdminSendNotificationSpecificUser');

                    break;

                default:
                    ctx.reply(script.errorException.chooseButtonError, {
                        reply_markup: {
                            one_time_keyboard: true,
                            keyboard: keyboards.notificationSenders()
                        }
                    })

                    break;
            }
        }
    })

    onTextMessage('AdminSendNotificationSpecificUser', async(ctx, user, set, data) => {
        if (CheckException.BackRoot(data)){
            ctx.reply('кому ви хочете віправити це сповіщення?', {
                reply_markup: {
                one_time_keyboard: true,
                keyboard: keyboards.notificationSenders()
                }
            })

            await set('state')('AdminNotificationHandler');
        }
        else if (CheckException.TextException(data)){
            const User = await dbProcess.FindUser(data.text);

            if (User){
                const teacher = await dbProcess.ShowOneUser(User.teacher);

                await set('admin_specific_user_send_notification_id')(User.id);

                await ctx.reply(script.studentFind.diffUserFind(
                    User.role,
                    User.id,
                    User.name,
                    User.username,
                    User.number,
                    teacher? teacher.name: "відсутній",
                    User.individual_count ?? 0,
                    User.count ?? 0,
                    User.miro_link ?? "відсутнє",
                    data.text,
                    User.registered_students?.length ?? 0 
                ), {
                    reply_markup: {
                        one_time_keyboard: true,
                        keyboard: keyboards.yesNo()
                    }
                })

                await set('state')('AdminSendNotificationSpecificUserHandler');
            }
            else ctx.reply('на жаль, такого користувача не знайдено, спробуйте ще раз, будь ласка')
        }
        else ctx.reply(script.errorException.textGettingError.defaultException);
    })

    onTextMessage('AdminSendNotificationSpecificUserHandler', async(ctx, user, set, data) => {
        if (CheckException.BackRoot(data)){
            ctx.reply('введіть його ID / повне ім’я / номер телефону / нік в телеграмі');
            await set('state')('AdminSendNotificationSpecificUser');
        }
        else{
            switch(data.text){
                case "так":
                    try{
                        switch(user['admin_notification_type_of_files']){
                        case "text":
                            ctx.telegram.sendMessage(parseInt(user['admin_specific_user_send_notification_id']), user['admin_notification_text']).then(() => console.log('')).catch((err) => console.log(err));

                            await set('admin_notification_type_of_files')('');
                            await set('admin_notification_capture_text')('');
                            await set('admin_notification_text')('');
                            await set('admin_notification_media')('');

                            break;

                        case "photo":
                            ctx.telegram.sendPhoto(parseInt(user['admin_specific_user_send_notification_id']), user['admin_notification_media'], {caption: user['admin_notification_capture_text']}).then(() => console.log('')).catch((err) => console.log(err));

                            await set('admin_notification_type_of_files')('');
                            await set('admin_notification_capture_text')('');
                            await set('admin_notification_text')('');
                            await set('admin_notification_media')('');

                            break;

                        case "file":
                            ctx.telegram.sendDocument(parseInt(user['admin_specific_user_send_notification_id']), user['admin_notification_media'], {caption: user['admin_notification_capture_text']}).then(() => console.log('')).catch((err) => console.log(err));

                            await set('admin_notification_type_of_files')('');
                            await set('admin_notification_capture_text')('');
                            await set('admin_notification_text')('');
                            await set('admin_notification_media')('');

                            break;

                        case "voice":
                            ctx.telegram.sendVoice(parseInt(user['admin_specific_user_send_notification_id']), user['admin_notification_media']).then(() => console.log('')).catch((err) => console.log(err));

                            await set('admin_notification_type_of_files')('');
                            await set('admin_notification_capture_text')('');
                            await set('admin_notification_text')('');
                            await set('admin_notification_media')('');

                            break;

                        case "video":
                            ctx.telegram.sendVideo(parseInt(user['admin_specific_user_send_notification_id']), user['admin_notification_media'], {caption: user['admin_notification_capture_text']}).then(() => console.log('')).catch((err) => console.log(err));

                            await set('admin_notification_type_of_files')('');
                            await set('admin_notification_capture_text')('');
                            await set('admin_notification_text')('');
                            await set('admin_notification_media')('');

                            break;

                        case "location":
                            ctx.telegram.sendLocation(parseInt(user['admin_specific_user_send_notification_id']), parseInt(user['admin_notification_media'].split(',')[0]), parseInt(user['admin_notification_media'].split(',')[1])).then(() => console.log('')).catch((err) => console.log(err));

                            await set('admin_notification_type_of_files')('');
                            await set('admin_notification_capture_text')('');
                            await set('admin_notification_text')('');
                            await set('admin_notification_media')('');

                            break;

                        case "phone":
                            ctx.telegram.sendContact(parseInt(user['admin_specific_user_send_notification_id']), user['admin_notification_media'].split(',')[0], user['admin_notification_media'].split(',')[1]).then(() => console.log('')).catch((err) => console.log(err));

                            await set('admin_notification_type_of_files')('');
                            await set('admin_notification_capture_text')('');
                            await set('admin_notification_text')('');
                            await set('admin_notification_media')('');

                            break;

                        case "sticker":
                            ctx.telegram.sendSticker(parseInt(user['admin_specific_user_send_notification_id']), user['admin_notification_media']).then(() => console.log('')).catch((err) => console.log(err));

                            await set('admin_notification_type_of_files')('');
                            await set('admin_notification_capture_text')('');
                            await set('admin_notification_text')('');
                            await set('admin_notification_media')('');

                            break;

                        case "audio":
                            ctx.telegram.sendAudio(parseInt(user['admin_specific_user_send_notification_id']), user['admin_notification_media']).then(() => console.log('')).catch((err) => console.log(err));

                            await set('admin_notification_type_of_files')('');
                            await set('admin_notification_capture_text')('');
                            await set('admin_notification_text')('');
                            await set('admin_notification_media')('');

                            break;

                        default:
                            ctx.reply('невідомий тип файлу, спробуйте ще раз, будь ласка');

                            break;

                        }
                    } catch (err) {
                        const User = await dbProcess.ShowOneUser(parseInt(user['admin_specific_user_send_notification_id']));

                        console.log("Error to send message to user " + User?.name + " " + err);
                        ctx.reply(`не вдалося надіслати сповіщення користувачу ${User?.name ?? '(імені нема, можливо навіть в бд його нема)'} :( Скоріш за все він нас заблокував)`)
                    }

                    ctx.reply('віправлено ✅', {
                        reply_markup: {
                            one_time_keyboard: true,
                            keyboard: keyboards.toMenu()
                        }
                    })

                    await set('state')('EndRootManager');

                    break;

                case "ні":
                    ctx.reply('добренько, тоді шукаємо далі');

                    await set('state')('AdminSendNotificationSpecificUser');

                    break;

                default:
                    ctx.reply(script.errorException.chooseButtonError, {
                        reply_markup: {
                            one_time_keyboard: true,
                            keyboard: keyboards.yesNo()
                        }
                    })

                    break;
            }
        }
    })
}