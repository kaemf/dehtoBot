import Express, { NextFunction, Request, Response } from "express";
import jwt from "jsonwebtoken";
import cors from "cors";
import dotenv from "dotenv";
import { ObjectId } from "mongodb";
import { verifyTelegramIdToken, verifyTelegramInitData } from "./telegramAuth";
import clubRoutes from "./routes/clubs";
import lessonRoutes from "./routes/lessons";
import deTaskRoutes from "./routes/detask";
import careRoutes from "./routes/care";
import paymentRoutes from "./routes/payments";
import supportRoutes from "./routes/support";
import notificationRoutes from "./routes/notifications";

dotenv.config();

/*
 * Набори ролей під портали. Роль вирішує не тільки «пускати чи ні», а й який
 * портал показати: адмінка, кабінет викладача чи кабінет учня.
 */
const PANEL_ROLES = ['admin', 'developer'];
const TEACHER_ROLES = ['teacher', ...PANEL_ROLES];
const ANY_ROLE = ['student', 'guest', 'teacher', ...PANEL_ROLES];

/*
 * Автентифікація тепер через Telegram, паролів немає зовсім. Це означає, що
 * підтвердитись може будь-який власник акаунта Telegram, тож уся межа доступу
 * лежить на авторизації: невідомий telegram id не отримує сесію взагалі,
 * а роль з нашої бази вирішує, який портал показати.
 */
const LOGIN_WINDOW_MS = 15 * 60 * 1000,
    LOGIN_MAX_ATTEMPTS = 20;

const loginAttempts = new Map<string, { count: number, resetAt: number }>();

function loginRateLimited(ip: string){
    const now = Date.now();

    for (const [key, value] of loginAttempts){
        if (value.resetAt <= now) loginAttempts.delete(key);
    }

    const record = loginAttempts.get(ip);

    if (!record){
        loginAttempts.set(ip, { count: 1, resetAt: now + LOGIN_WINDOW_MS });
        return false;
    }

    record.count++;
    return record.count > LOGIN_MAX_ATTEMPTS;
}

type AuthedRequest = Request & { authUser?: any };

const app = Express();
app.use(Express.json());

// '*' лишається дефолтом, щоб не зламати наявний деплой, але задається через .env
const corsOrigin = process.env.WEB_ORIGIN;
if (!corsOrigin) console.warn('WEB_ORIGIN не задано — CORS відкритий для будь-якого домену');
app.use(cors({ origin: corsOrigin || '*' }));

// Раніше було app.listen(process.env.API_PORT): якщо змінна не задана, Express
// мовчки брав випадковий вільний порт, а веб стукав на 4000.
const API_PORT_DEFAULT = 4000;
const parsedPort = parseInt(process.env.API_PORT ?? '', 10),
    apiPort = isNaN(parsedPort) ? API_PORT_DEFAULT : parsedPort;

if (isNaN(parsedPort)) console.warn(`API_PORT не задано або не є числом — використовуємо ${API_PORT_DEFAULT}`);

/**
 * @param telegram — інстанс бота сповіщень. Потрібен, щоб розсилка з панелі
 *                   доходила до людей у Telegram, а не лишалась у базі.
 */
export default function Requests(dbProcess: any, telegram?: any) {
    // Кожен обробник асинхронний: без цієї обгортки будь-який throw всередині стає
    // unhandledRejection і вбиває процес разом з ботом.
    const route = (handler: (req: AuthedRequest, res: Response) => Promise<unknown>) =>
        (req: AuthedRequest, res: Response) => {
            handler(req, res).catch((error) => {
                console.error(`\n\nError in ${req.method} ${req.path}:\n`, error);
                if (!res.headersSent) res.status(500).send({ status: "failed", message: "Internal error" });
            });
        };

    const authorize = (roles: string[]) =>
        (req: AuthedRequest, res: Response, next: NextFunction) => {
            const token = req.headers.authorization?.split(" ")[1];

            if (!token) return res.status(401).send({ status: "failed", message: "Invalid token" });

            let decoded: any;

            try {
                decoded = jwt.verify(token, process.env.JWT_SECRET!);
            }
            catch {
                return res.status(401).send({ status: "failed", message: "Invalid token" });
            }

            dbProcess.ShowOneUser(decoded?.id)
                .then((user: any) => {
                    if (!user) return res.status(401).send({ status: "failed", message: "Invalid token" });
                    if (!roles.includes(user.role)) return res.status(403).send({ status: "failed", message: "Access denied" });

                    req.authUser = user;
                    next();
                })
                .catch((error: unknown) => {
                    console.error('\n\nError in authorize():\n', error);
                    if (!res.headersSent) res.status(500).send({ status: "failed", message: "Internal error" });
                });
        };

    const panel = authorize(PANEL_ROLES);

    /*
     * Групи маршрутів винесені у ./routes. Файл на 400 рядків з 20 однаковими
     * блоками був початком тієї самої проблеми, що й Modal.tsx на фронті.
     */
    const deps = { dbProcess, route, authorize, PANEL_ROLES, TEACHER_ROLES, ANY_ROLE, telegram };

    app.use("/web/clubs", clubRoutes(deps));
    app.use("/web/lessons", lessonRoutes(deps));
    app.use("/web/detask", deTaskRoutes(deps));
    app.use("/web/care", careRoutes(deps));
    app.use("/web/payments", paymentRoutes(deps));
    app.use("/web/support", supportRoutes(deps));
    app.use("/web/notifications", notificationRoutes(deps));

    /** Спільний фінал для всіх способів входу: telegram id -> користувач -> наш JWT */
    const issueSession = async (telegramId: number, res: Response) => {
        const user = await dbProcess.ShowOneUser(telegramId);

        // Особу підтверджено, але в боті такого користувача немає — сесію не видаємо.
        if (!user){
            return res.status(403).send({ status: "failed", message: "Not registered" });
        }

        const token = jwt.sign(
            { id: user.id },
            process.env.JWT_SECRET!,
            { expiresIn: "24h" }
        );

        return res.send({
            status: "success",
            role: user.role,
            name: user.name,
            token,
        });
    };

    /*
     * Вхід через Telegram. Ендпоінт спільний для двох джерел:
     *   idToken  — OAuth-віджет у браузері (підпис перевіряє Telegram по JWKS)
     *   initData — Mini App усередині Telegram (HMAC на основі токена бота)
     *
     * Гілка Mini App увімкнена, бо токени бота ротовані: старі, що лежали
     * в історії git, відкликані й більше не дозволяють підробити initData.
     */
    app.post("/web/auth/telegram", route(async (req, res) => {
        if (loginRateLimited(req.ip ?? 'unknown')){
            return res.status(429).send({ status: "failed", message: "Too many attempts" });
        }

        const { idToken, initData } = req.body;

        if (typeof idToken !== 'string' && typeof initData !== 'string'){
            return res.status(400).send({ status: "failed", message: "Missing idToken or initData" });
        }

        let identity;

        try {
            identity = typeof idToken === 'string' && idToken
                ? await verifyTelegramIdToken(idToken)
                : verifyTelegramInitData(initData);
        }
        catch (error) {
            console.warn('\n\nTelegram не пройшов перевірку:\n', error);
            return res.status(401).send({ status: "failed", message: "Telegram verification failed" });
        }

        return issueSession(identity.id, res);
    }));

    /*
     * Локальний вхід без Telegram.
     *
     * Потрібен, бо OAuth-віджет вимагає зареєстрований у BotFather домен —
     * на localhost його не підняти. Ендпоінт взагалі не реєструється, якщо
     * прапорець не виставлено явно, і ніколи не працює в production.
     */
    const devAuthEnabled = process.env.DEV_AUTH_ENABLED === 'true'
        && process.env.NODE_ENV !== 'production';

    if (devAuthEnabled){
        console.warn(
            '\n' +
            '  ⚠  DEV_AUTH_ENABLED=true — увімкнено /web/auth/dev\n' +
            '     Вхід за одним лише telegram id, без будь-якої перевірки.\n' +
            '     Тільки для локальної розробки. Не вмикайте на сервері.\n'
        );

        app.post("/web/auth/dev", route(async (req, res) => {
            const id = parseInt(req.body?.telegramId);

            if (isNaN(id)) return res.status(400).send({ status: "failed", message: "Invalid telegram id" });

            return issueSession(id, res);
        }));
    }

    /*
     * Перевірка сесії. Доступна будь-якій ролі: відколи з'явились кабінети
     * викладача й учня, обмеження панельними ролями викидало їх на логін.
     * Права дає не цей ендпоінт, а роль на кожному конкретному маршруті.
     */
    app.get("/web/verify", authorize(ANY_ROLE), route(async (req, res) => {
        return res.send({ status: "success", role: req.authUser.role });
    }));

    app.get("/web/getme", panel, route(async (req, res) => {
        return res.send({ status: "success", role: req.authUser.role, name: req.authUser.name });
    }));

    /*
     * Профіль того, хто увійшов — для кабінетів викладача й учня.
     * Віддаємо явний перелік полів, а не весь документ: у ньому лежать
     * і внутрішні зв'язки, яким нема чого їхати на клієнт.
     */
    app.get("/web/me", authorize(ANY_ROLE), route(async (req, res) => {
        const u = req.authUser;

        return res.send({
            status: "success",
            me: {
                id: u.id,
                name: u.name ?? '',
                role: u.role,
                username: u.username ?? null,
                number: u.number ?? null,
                balance: u.individual_count ?? 0,
                teacher: u.teacher ?? null,
                trial: Boolean(u.trial),
                miroLink: u.miro_link ?? null,
                hasActiveTask: Boolean(u.detask),
                isOperator: u.system_role === 'worker',
                courseLevel: u.courseLevel ?? null,
            },
        });
    }));

    /** Рівень курсу — від нього залежать ціни пакетів */
    app.patch("/web/me", authorize(ANY_ROLE), route(async (req, res) => {
        const { courseLevel } = req.body;

        if (!courseLevel) {
            return res.status(400).send({ status: "failed", message: "Missing courseLevel" });
        }

        await dbProcess.SetCourseLevel(req.authUser.id, courseLevel);

        return res.send({ status: "success" });
    }));

    app.get("/web/getlessonsgraph", panel, route(async (req, res) => {
        const lessons = await dbProcess.CountLessons();
        return res.send({ status: "success", trial: lessons.trial, classic: lessons.classic, clubs: lessons.club });
    }));

    app.get("/web/getrolesgraph", panel, route(async (req, res) => {
        const roles = await dbProcess.CountUserRoles();
        return res.send({ status: "success", admin: roles.admin, teacher: roles.teacher, student: roles.student, guest: roles.guest, supporter: roles.supporter });
    }));

    app.get("/web/getdetaskgraph", panel, route(async (req, res) => {
        const count = await dbProcess.CountDeTaskAndSupportChannel();
        return res.send({ status: "success", deTask: count.countDe, support: count.countSupport });
    }));

    app.get("/web/getallstudents", panel, route(async (req, res) => {
        const users = await dbProcess.GetAllStundetsAndGuests();
        return res.send({ status: "success", users: users });
    }));

    app.get("/web/getuser", panel, route(async (req, res) => {
        const id = parseInt(req.query.id as string);

        if (isNaN(id)) return res.status(400).send({ status: "failed", message: "Invalid user id" });

        const user = await dbProcess.ShowOneUser(id);
        return res.send({ status: "success", user: user });
    }));

    app.get("/web/getallteachers", panel, route(async (req, res) => {
        const users = await dbProcess.GetAllTeachers();
        return res.send({ status: "success", user: users });
    }));

    app.get("/web/getallusers", panel, route(async (req, res) => {
        const users = await dbProcess.ShowAllUsers();
        return res.send({ status: "success", user: users });
    }));

    app.get("/web/getuserbyfind", panel, route(async (req, res) => {
        const find = req.query.find as string;

        if (!find) return res.status(400).send({ status: "failed", message: "Invalid user data to find" });

        const user = await dbProcess.FindUser(find);
        return res.send({ status: "success", user: user });
    }));

    app.post("/web/changerole", panel, route(async (req, res) => {
        const id = parseInt(req.body.id),
            role = req.body.role;

        if (isNaN(id)) return res.status(400).send({ status: "failed", message: "Invalid user id" });
        if (!role) return res.status(400).send({ status: "failed", message: "Invalid user role" });

        const user = await dbProcess.ChangeUserRole(id, role);
        return res.send({ status: "success", user: user });
    }));

    app.post("/web/changename", panel, route(async (req, res) => {
        const name = req.body.name,
            oid = parseInt(req.body.oid);

        if (!name) return res.status(400).send({ status: "failed", message: "Invalid user name" });
        if (isNaN(oid)) return res.status(400).send({ status: "failed", message: "Invalid user id" });

        const _user = await dbProcess.ShowOneUser(oid);

        if (!_user) return res.status(404).send({ status: "failed", message: "User not found" });

        const user = await dbProcess.ChangeUserName(new ObjectId(_user._id), name);
        return res.send({ status: "success", user: user });
    }));

    app.post("/web/trialteacher", panel, route(async (req, res) => {
        const idTeacher = parseInt(req.body.idTeacher),
            idStudent = parseInt(req.body.idStudent);

        if (isNaN(idTeacher) || isNaN(idStudent)) return res.status(400).send({ status: "failed", message: "Invalid user id" });

        const transferToTrial = await dbProcess.UsersOperationWithGuest(idStudent, idTeacher, "miro.app", 0, "trial_teacher");
        return res.send({ status: "success", user: transferToTrial });
    }));

    app.post("/web/transfertoteacher", panel, route(async (req, res) => {
        const idTeacher = req.body.idTeacher,
            idStudent = req.body.idStudent;

        if (!idTeacher || !idStudent) return res.status(400).send({ status: "failed", message: "Invalid user id" });

        const transferToTeacher = await dbProcess.UsersOperationWithGuest(idStudent, idTeacher, "miro.app", 0, "just_teacher");
        return res.send({ status: "success", user: transferToTeacher });
    }));

    app.post("/web/changebalance", panel, route(async (req, res) => {
        const id = parseInt(req.body.id),
            balance = parseInt(req.body.balance);

        if (isNaN(id)) return res.status(400).send({ status: "failed", message: "Invalid user id" });
        if (isNaN(balance)) return res.status(400).send({ status: "failed", message: "Invalid user balance" });

        const user = await dbProcess.IndividualChangeUserData(id, 'individual_count', balance);
        return res.send({ status: "success", user: user });
    }));

    app.post("/web/transfertoanotherteacher", panel, route(async (req, res) => {
        const teacherName = req.body.teacherName,
            idStudent = parseInt(req.body.idStudent);

        if (!teacherName) return res.status(400).send({ status: "failed", message: "Invalid teacher name" });
        if (isNaN(idStudent)) return res.status(400).send({ status: "failed", message: "Invalid user id" });

        const user = await dbProcess.IndividualChangeUserData(idStudent, 'translate_to_another_teacher', teacherName);
        return res.send({ status: "success", user: user });
    }));

    app.post("/web/deletestudent", panel, route(async (req, res) => {
        const id = parseInt(req.body.id);

        if (isNaN(id)) return res.status(400).send({ status: "failed", message: "Invalid user id" });

        const user = await dbProcess.IndividualChangeUserData(id, 'delete_student', '');
        return res.send({ status: "success", user: user });
    }));

    /*
     * Студенти викладача. Викладач має бачити СВОЇХ — інакше його кабінет
     * порожній. Чужих не віддаємо: id у тілі запиту перевіряємо проти того,
     * хто питає.
     */
    app.post("/web/teachersstudents", authorize(TEACHER_ROLES), route(async (req, res) => {
        const id = parseInt(req.body.id);

        if (isNaN(id)) return res.status(400).send({ status: "failed", message: "Invalid user id" });

        if (!PANEL_ROLES.includes(req.authUser.role) && req.authUser.id !== id) {
            return res.status(403).send({ status: "failed", message: "Access denied" });
        }

        const teachers_students = await dbProcess.GetTeacherStudents(id);
        const users = await Promise.all(teachers_students.map(async (item: any) => {
            return await dbProcess.ShowOneUser(item);
        }));
        return res.send({ status: "success", users: users });
    }));

    app.post("/web/teacherstrialstudents", authorize(TEACHER_ROLES), route(async (req, res) => {
        const id = parseInt(req.body.id);

        if (isNaN(id)) return res.status(400).send({ status: "failed", message: "Invalid user id" });

        if (!PANEL_ROLES.includes(req.authUser.role) && req.authUser.id !== id) {
            return res.status(403).send({ status: "failed", message: "Access denied" });
        }

        const teachers_students = await dbProcess.GetTeachersTrialsStudents(id);
        const users = await Promise.all(teachers_students.map(async (item: any) => {
            return await dbProcess.ShowOneUser(item);
        }));
        return res.send({ status: "success", users: users });
    }));

    app.post("/web/deleteteacher", panel, route(async (req, res) => {
        const id = parseInt(req.body.id);

        if (isNaN(id)) return res.status(400).send({ status: "failed", message: "Invalid user id" });

        const user = await dbProcess.DeleteTeacherFromPost(id);
        return res.send({ status: "success", user: user });
    }));

    app.post("/web/editlink", panel, route(async (req, res) => {
        const id = parseInt(req.body.id),
            link = req.body.link;

        if (isNaN(id)) return res.status(400).send({ status: "failed", message: "Invalid user id" });
        if (!link) return res.status(400).send({ status: "failed", message: "Invalid link" });

        const user = await dbProcess.IndividualChangeUserData(id, 'miro_link', link);
        return res.send({ status: "success", user: user });
    }));

    app.listen(apiPort, () => console.log(`API слухає порт ${apiPort}`));
}
