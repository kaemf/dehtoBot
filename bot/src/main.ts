// DehtoBot for Zhitomir Politechnical University
// Developed by Yaroslav Volkivskyi (TheLaidSon)

// Actual vDiploma

// Main File
import * as schedule from 'node-schedule';
import arch from './base/main/architecture';
import Start from "./data/steps/Start";
import BotCommands from "./data/steps/Commands";
import MainMenu from "./data/steps/MainMenu";
import IndividualLessons from "./data/steps/IndividualLessons";
import EndRootManager from "./data/steps/EndRootManager";
import Actions from "./data/steps/Actions";
import TeacherOnHour from "./data/steps/TeacherOnHour";
import SpeakingClub from "./data/steps/SpeakingClub";
import AdminMenu from "./data/steps/AdminMenu";
import SummerCamp from "./data/steps/SummerCamp";
import UserHandler from './data/steps/UserHandler';
import StudentHandler from './data/steps/StudentHandler';
import TeacherHandler from './data/steps/TeacherHandler';
import DeTask from './data/steps/deTask';
import CareService from './data/steps/CareService';
import AdminNotifications from './data/steps/AdminNotifications';
import Web from './data/steps/Web';

process.env.TZ = 'Europe/Kiev';

async function main() {
  const [ onTextMessage, onContactMessage, onPhotoMessage, onDocumentationMessage, bot, notifbot, notiftoken, db, dbProcess ] = await arch();

  await Start(onTextMessage, onContactMessage, bot, notifbot, db, dbProcess);

  await BotCommands(bot, notifbot, db, dbProcess);

  await Actions(bot, dbProcess, db, notifbot);

  await MainMenu(onTextMessage, dbProcess, db);

  await AdminMenu(onTextMessage, dbProcess, db);

  await AdminNotifications(onTextMessage, dbProcess);

  await EndRootManager(onTextMessage, dbProcess);

  await IndividualLessons(onTextMessage, onPhotoMessage, dbProcess, db, notifbot, notiftoken!);

  await SpeakingClub(onTextMessage, onPhotoMessage, onDocumentationMessage, dbProcess, db, bot, notifbot);

  await DeTask(onTextMessage, onPhotoMessage, dbProcess, db, notifbot, notiftoken!);

  await TeacherOnHour(onTextMessage, dbProcess, notifbot, notiftoken!);

  await SummerCamp(onTextMessage, dbProcess, notifbot);

  await UserHandler(onTextMessage, dbProcess, db);

  await StudentHandler(onTextMessage, dbProcess);

  await TeacherHandler(onTextMessage, dbProcess);

  await CareService(onTextMessage, dbProcess, db);

  await Web(onTextMessage, dbProcess, db)

  schedule.scheduleJob('*/5 * * * *', async () => {
    console.log('Notification job');
    await dbProcess.DeleteExpiredClubs();
    await dbProcess.DeleteExpiredIndividualLessons();
    await dbProcess.NotificateUserAboutLesson(bot.telegram);
    await dbProcess.NotificateUserAboutClubLesson(bot.telegram);
    await dbProcess.DeleteTeNoticationEntryData();
    await dbProcess.DeleteExpiredIndividualLessons();
  });

  await Actions(bot, dbProcess, db, notifbot);

  bot.launch();
  notifbot.launch();
}

main();