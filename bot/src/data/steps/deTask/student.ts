import { CheckException } from "../../../base/handlers/check";
import { Message } from "../../../base/main/types";
import script from "../../general/script";
import keyboards from "../../keyboard/keyboards";
import { inlineGoToDetaskCheck } from "../../keyboard/paymentButtons";

export default async function Student(onTextMessage: Message, dbProcess: any) {
    onTextMessage('RespondStudentDeTaskHandler', async(ctx, user, set, data) => {
        const student = await dbProcess.ShowOneUser(ctx?.chat?.id ?? -1);
        if (CheckException.BackRoot(data)){
            await set('student_content_detask')('');
            await set('student_filecontent_detask')('');
            await set('student_typeofcontent_detask')('');

            ctx.reply(script.indivdual.entire(student!.role), {
                reply_markup: {
                    one_time_keyboard: true,
                    keyboard: keyboards.indiviualMenu(student!.role)
                }
            })

            await set('state')('IndividualHandler');
        }
        else if (data.text === 'Відправити'){
            const deTask = await dbProcess.GetDeTaskForStudent(student!.detask),
                inline = inlineGoToDetaskCheck(student!.id);

            await dbProcess.WriteAnswerToDeTask(
                deTask!._id, 
                user['student_content_detask'] ? user['student_content_detask'].split('§') : false, 
                user['student_filecontent_detask'] ? user['student_filecontent_detask'].split('§') : false, 
                user['student_typeofcontent_detask'] ? user['student_typeofcontent_detask'].split(',') : false
            );

            await set('student_content_detask')('');
            await set('student_filecontent_detask')('');
            await set('student_typeofcontent_detask')('');

            ctx.telegram.sendMessage(deTask!.idTeacher, `студент ${student!.name} дав відповідь на ваше деЗавдання!`, {reply_markup: {inline_keyboard: inline}});

            ctx.reply('✅ відповіді успішно надіслано!', {
                reply_markup: {
                    one_time_keyboard: true,
                    keyboard: keyboards.toMenu()
                }
            })

            await set('state')('EndRootManager');
        }
        else if (CheckException.TextException(data)){
            if (user['detask_student_temp_message_continue']) await ctx.deleteMessage(parseInt(user['detask_student_temp_message_continue'])).then().catch((err) => console.log(err));

            await set('student_content_detask')(`${user['student_content_detask'] ? `${user['student_content_detask']}§` : ''}${data.text}`);

            const temp_message_continue = await ctx.reply(script.deTask.finalOrMoreStudentEdition, {
                reply_markup: {
                    one_time_keyboard: true,
                    keyboard: keyboards.deTaskStudentFinishAttempt()
                }
            })

            await set('detask_student_temp_message_continue')(`${temp_message_continue.message_id}`);
        }
        else if (CheckException.FileException(data)){
            if (user['detask_student_temp_message_continue']) await ctx.deleteMessage(parseInt(user['detask_student_temp_message_continue'])).then().catch((err) => console.log(err));
            
            await set('student_filecontent_detask')(`${user['student_filecontent_detask'] ? `${user['student_filecontent_detask']}§` : ''}${data.file[0]};${data.file[1]}`);
            await set('student_typeofcontent_detask')(`${user['student_typeofcontent_detask'] ? `${user['student_typeofcontent_detask']},` : ''}file`);

            const temp_message_continue = await ctx.reply(script.deTask.finalOrMoreStudentEdition, {
                reply_markup: {
                    one_time_keyboard: true,
                    keyboard: keyboards.deTaskStudentFinishAttempt()
                }
            })

            await set('detask_student_temp_message_continue')(`${temp_message_continue.message_id}`);
        }
        else if (CheckException.LocationException(data)){
            if (user['detask_student_temp_message_continue']) await ctx.deleteMessage(parseInt(user['detask_student_temp_message_continue'])).then().catch((err) => console.log(err));

            await set('student_filecontent_detask')(`${user['student_filecontent_detask'] ? `${user['student_filecontent_detask']}§` : ''}${data.location[0]};${data.location[1]}`);
            await set('student_typeofcontent_detask')(`${user['student_typeofcontent_detask'] ? `${user['student_typeofcontent_detask']},` : ''}location`);

            const temp_message_continue = await ctx.reply(script.deTask.finalOrMoreStudentEdition, {
                reply_markup: {
                    one_time_keyboard: true,
                    keyboard: keyboards.deTaskStudentFinishAttempt()
                }
            })

            await set('detask_student_temp_message_continue')(`${temp_message_continue.message_id}`);
        }
        else if (CheckException.PhoneException(data)){
            if (user['detask_student_temp_message_continue']) await ctx.deleteMessage(parseInt(user['detask_student_temp_message_continue'])).then().catch((err) => console.log(err));

            await set('student_content_detask')(`${user['student_content_detask'] ? `${user['student_content_detask']}§` : ''}${data.phone_number[0]};${data.phone_number[1]}`)

            const temp_message_continue = await ctx.reply(script.deTask.finalOrMoreStudentEdition, {
                reply_markup: {
                    one_time_keyboard: true,
                    keyboard: keyboards.deTaskStudentFinishAttempt()
                }
            })

            await set('detask_student_temp_message_continue')(`${temp_message_continue.message_id}`);
        }
        else if (CheckException.PhotoException(data)){
            if (user['detask_student_temp_message_continue']) await ctx.deleteMessage(parseInt(user['detask_student_temp_message_continue'])).then().catch((err) => console.log(err));

            await set('student_filecontent_detask')(`${user['student_filecontent_detask'] ? `${user['student_filecontent_detask']}§` : ''}${data.photo[0]};${data.photo[1]}`);
            await set('student_typeofcontent_detask')(`${user['student_typeofcontent_detask'] ? `${user['student_typeofcontent_detask']},` : ''}photo`);

            const temp_message_continue = await ctx.reply(script.deTask.finalOrMoreStudentEdition, {
                reply_markup: {
                    one_time_keyboard: true,
                    keyboard: keyboards.deTaskStudentFinishAttempt()
                }
            })

            await set('detask_student_temp_message_continue')(`${temp_message_continue.message_id}`);
        }
        else if (CheckException.StickerException(data)){
            if (user['detask_student_temp_message_continue']) await ctx.deleteMessage(parseInt(user['detask_student_temp_message_continue'])).then().catch((err) => console.log(err));

            await set('student_filecontent_detask')(`${user['student_filecontent_detask'] ? `${user['student_filecontent_detask']}§` : ''}${data.stickers}`);
            await set('student_typeofcontent_detask')(`${user['student_typeofcontent_detask'] ? `${user['student_typeofcontent_detask']},` : ''}sticker`);

            const temp_message_continue = await ctx.reply(script.deTask.finalOrMoreStudentEdition, {
                reply_markup: {
                    one_time_keyboard: true,
                    keyboard: keyboards.deTaskStudentFinishAttempt()
                }
            })

            await set('detask_student_temp_message_continue')(`${temp_message_continue.message_id}`);
        }
        else if (CheckException.VideoException(data)){
            if (user['detask_student_temp_message_continue']) await ctx.deleteMessage(parseInt(user['detask_student_temp_message_continue'])).then().catch((err) => console.log(err));

            await set('student_filecontent_detask')(`${user['student_filecontent_detask'] ? `${user['student_filecontent_detask']}§` : ''}${data.video[0]};${data.video[1]}`);
            await set('student_typeofcontent_detask')(`${user['student_typeofcontent_detask'] ? `${user['student_typeofcontent_detask']}` : ''}video`);

            const temp_message_continue = await ctx.reply(script.deTask.finalOrMoreStudentEdition, {
                reply_markup: {
                    one_time_keyboard: true,
                    keyboard: keyboards.deTaskStudentFinishAttempt()
                }
            })

            await set('detask_student_temp_message_continue')(`${temp_message_continue.message_id}`);
        }
        else if (CheckException.AudioException(data)){
            if (user['detask_student_temp_message_continue']) await ctx.deleteMessage(parseInt(user['detask_student_temp_message_continue'])).then().catch((err) => console.log(err));

            await set('student_filecontent_detask')(`${user['student_filecontent_detask'] ? `${user['student_filecontent_detask']}§` : ''}${data.audio}`);
            await set('student_typeofcontent_detask')(`${user['student_typeofcontent_detask'] ? `${user['student_typeofcontent_detask']},` : ''}audio`);

            const temp_message_continue = await ctx.reply(script.deTask.finalOrMoreStudentEdition, {
                reply_markup: {
                    one_time_keyboard: true,
                    keyboard: keyboards.deTaskStudentFinishAttempt()
                }
            })

            await set('detask_student_temp_message_continue')(`${temp_message_continue.message_id}`);
        }
        else if (CheckException.VoiceException(data)){
            if (user['detask_student_temp_message_continue']) await ctx.deleteMessage(parseInt(user['detask_student_temp_message_continue'])).then().catch((err) => console.log(err));

            await set('student_filecontent_detask')(`${user['student_filecontent_detask'] ? `${user['student_filecontent_detask']}§` : ''}${data.voice}`);
            await set('student_typeofcontent_detask')(`${user['student_typeofcontent_detask'] ? `${user['student_typeofcontent_detask']},` : ''}voice`);

            const temp_message_continue = await ctx.reply(script.deTask.finalOrMoreStudentEdition, {
                reply_markup: {
                    one_time_keyboard: true,
                    keyboard: keyboards.deTaskStudentFinishAttempt()
                }
            })

            await set('detask_student_temp_message_continue')(`${temp_message_continue.message_id}`);
        }
        else if (CheckException.VideoNoteException(data)){
            if (user['detask_student_temp_message_continue']) await ctx.deleteMessage(parseInt(user['detask_student_temp_message_continue'])).then().catch((err) => console.log(err));

            await set('student_filecontent_detask')(`${user['student_filecontent_detask'] ? `${user['student_filecontent_detask']}§` : ''}${data.video_circle}`);
            await set('student_typeofcontent_detask')(`${user['student_typeofcontent_detask'] ? `${user['student_typeofcontent_detask']},` : ''}video_circle`);

            const temp_message_continue = await ctx.reply(script.deTask.finalOrMoreStudentEdition, {
                reply_markup: {
                    one_time_keyboard: true,
                    keyboard: keyboards.deTaskStudentFinishAttempt()
                }
            })
            
            await set('detask_student_temp_message_continue')(`${temp_message_continue.message_id}`);
        }
        else ctx.reply('помилка(\n\nсхоже ви надіслали не підтримуваний тип повідомлення або ж тицьнули не туди');
    })
}