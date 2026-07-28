import { Response, Router } from "express";
import { ObjectId } from "mongodb";
import { RouteDeps } from "./types";

/*
 * Індивідуальні заняття.
 *
 * Тут вперше з'являється не просто перевірка ролі, а перевірка власності:
 * викладач бачить лише свої заняття, учень — лише свої. Роль сама по собі
 * доступ не дає, інакше будь-який учень читав би розклад усієї школи.
 */
export default function lessonRoutes({ dbProcess, route, authorize, PANEL_ROLES, ANY_ROLE }: RouteDeps) {
    const router = Router();
    const panel = authorize(PANEL_ROLES);
    const anyone = authorize(ANY_ROLE);

    const toObjectId = (raw: string, res: Response) => {
        if (!ObjectId.isValid(raw)) {
            res.status(400).send({ status: "failed", message: "Invalid lesson id" });
            return null;
        }

        return new ObjectId(raw);
    };

    /** Чи має цей користувач право бачити або міняти це заняття */
    const mayTouch = (lesson: any, user: any) =>
        PANEL_ROLES.includes(user.role)
        || lesson.idTeacher === user.id
        || lesson.idStudent === user.id;

    /*
     * Список занять. Панель бачить усі, решта — тільки свої.
     * Фільтрація саме на сервері: віддавати все й ховати на клієнті означало б
     * віддавати чужий розклад будь-кому, хто відкриє devtools.
     */
    router.get("/", anyone, route(async (req, res) => {
        const user = req.authUser;
        const all = await dbProcess.ShowAllInvdividualLessons();

        const lessons = PANEL_ROLES.includes(user.role)
            ? all
            : all.filter((lesson: any) => lesson.idTeacher === user.id || lesson.idStudent === user.id);

        /*
         * Імена другої сторони підставляємо тут, а не на клієнті. Інакше
         * кабінету довелося б смикати /web/getuser на кожного — а це означало б
         * відкрити викладачу й учню читання довільних користувачів.
         * Так назовні їде рівно те, що видно в уже відфільтрованих заняттях.
         */
        const ids = [...new Set(lessons.flatMap((l: any) => [l.idStudent, l.idTeacher]))];
        const people = await Promise.all(ids.map((id) => dbProcess.ShowOneUser(id)));
        const names = new Map(people.filter(Boolean).map((p: any) => [p.id, p.name ?? '']));

        const enriched = lessons.map((lesson: any) => ({
            ...lesson,
            studentName: names.get(lesson.idStudent) ?? null,
            teacherName: names.get(lesson.idTeacher) ?? null,
        }));

        return res.send({ status: "success", lessons: enriched });
    }));

    /**
     * Вільні слоти викладача на дату.
     *
     * Рахує сервер, а не клієнт: інакше учень міг би надіслати будь-який час
     * і записатись поверх чужого заняття.
     */
    router.get("/slots", anyone, route(async (req, res) => {
        const idTeacher = parseInt(req.query.teacher as string);
        const duration = parseInt(req.query.duration as string) || 60;
        const date = req.query.date as string;

        if (isNaN(idTeacher) || !date) {
            return res.status(400).send({ status: "failed", message: "Missing teacher or date" });
        }

        if (![30, 60, 90].includes(duration)) {
            return res.status(400).send({ status: "failed", message: "Duration must be 30, 60 or 90" });
        }

        const slots = await dbProcess.GetFreeSlots(idTeacher, date, duration);

        return res.send({ status: "success", slots });
    }));

    /**
     * Запис учня на заняття до свого викладача.
     *
     * Окремо від адмінського POST /: учень записується тільки до свого
     * викладача й тільки собі, а хвилини списуються з його балансу.
     */
    router.post("/book", anyone, route(async (req, res) => {
        const user = req.authUser;
        const duration = parseInt(req.body.duration);
        const { date, time } = req.body;

        if (![30, 60, 90].includes(duration)) {
            return res.status(400).send({ status: "failed", message: "Duration must be 30, 60 or 90" });
        }

        if (!date || !time) {
            return res.status(400).send({ status: "failed", message: "Missing date or time" });
        }

        if (!user.teacher) {
            return res.status(409).send({ status: "failed", message: "no_teacher" });
        }

        if ((user.individual_count ?? 0) < duration) {
            return res.status(409).send({ status: "failed", message: "not_enough_minutes" });
        }

        // Слот міг зайнятись, поки учень заповнював форму
        const free = await dbProcess.GetFreeSlots(user.teacher, date, duration);

        if (!free.includes(time)) {
            return res.status(409).send({ status: "failed", message: "slot_taken" });
        }

        const result = await dbProcess.CreateNewIndividualLesson(
            user.id, user.teacher, date, time, duration,
        );

        if (result !== 'success') {
            return res.status(409).send({ status: "failed", message: result });
        }

        return res.status(201).send({ status: "success" });
    }));

    router.get("/:id", anyone, route(async (req, res) => {
        const id = toObjectId(req.params.id, res);

        if (!id) return;

        const [lesson] = await dbProcess.GetSpecificIndividualLessons([id]);

        if (!lesson) return res.status(404).send({ status: "failed", message: "Lesson not found" });
        if (!mayTouch(lesson, req.authUser)) {
            return res.status(403).send({ status: "failed", message: "Access denied" });
        }

        return res.send({ status: "success", lesson });
    }));

    router.post("/", panel, route(async (req, res) => {
        const idStudent = parseInt(req.body.idStudent),
            idTeacher = parseInt(req.body.idTeacher),
            duration = parseInt(req.body.duration),
            { date, time } = req.body;

        if (isNaN(idStudent) || isNaN(idTeacher)) {
            return res.status(400).send({ status: "failed", message: "Invalid user id" });
        }

        if (![30, 60, 90].includes(duration)) {
            return res.status(400).send({ status: "failed", message: "Duration must be 30, 60 or 90" });
        }

        if (!date || !time) {
            return res.status(400).send({ status: "failed", message: "Missing date or time" });
        }

        // Повертає рядок-код: 'success', 'not_enough_minutes' тощо
        const result = await dbProcess.CreateNewIndividualLesson(idStudent, idTeacher, date, time, duration);

        if (result !== 'success') {
            return res.status(409).send({ status: "failed", message: result });
        }

        return res.status(201).send({ status: "success" });
    }));

    router.post("/trial", panel, route(async (req, res) => {
        const idStudent = parseInt(req.body.idStudent),
            idTeacher = parseInt(req.body.idTeacher),
            { date, time, link } = req.body;

        if (isNaN(idStudent) || isNaN(idTeacher)) {
            return res.status(400).send({ status: "failed", message: "Invalid user id" });
        }

        if (!date || !time || !link) {
            return res.status(400).send({ status: "failed", message: "Missing date, time or link" });
        }

        await dbProcess.CreateTrialLesson(idStudent, idTeacher, date, time, link);

        return res.status(201).send({ status: "success" });
    }));

    /* Перенесення. Викладач може перенести своє заняття, учень — ні. */
    router.patch("/:id", anyone, route(async (req, res) => {
        const id = toObjectId(req.params.id, res);

        if (!id) return;

        const [lesson] = await dbProcess.GetSpecificIndividualLessons([id]);

        if (!lesson) return res.status(404).send({ status: "failed", message: "Lesson not found" });

        const user = req.authUser;
        const allowed = PANEL_ROLES.includes(user.role) || lesson.idTeacher === user.id;

        if (!allowed) return res.status(403).send({ status: "failed", message: "Access denied" });

        const { date, time } = req.body;
        const duration = req.body.duration === undefined ? undefined : parseInt(req.body.duration);

        if (!date || !time) {
            return res.status(400).send({ status: "failed", message: "Missing date or time" });
        }

        if (duration !== undefined && ![30, 60, 90].includes(duration)) {
            return res.status(400).send({ status: "failed", message: "Duration must be 30, 60 or 90" });
        }

        const result = await dbProcess.EditExistIndividualLesson(id, date, time, duration);

        if (result === false) {
            return res.status(409).send({ status: "failed", message: "not_enough_minutes" });
        }

        return res.send({ status: "success" });
    }));

    router.delete("/:id", anyone, route(async (req, res) => {
        const id = toObjectId(req.params.id, res);

        if (!id) return;

        const [lesson] = await dbProcess.GetSpecificIndividualLessons([id]);

        if (!lesson) return res.status(404).send({ status: "failed", message: "Lesson not found" });

        const user = req.authUser;
        const allowed = PANEL_ROLES.includes(user.role) || lesson.idTeacher === user.id;

        if (!allowed) return res.status(403).send({ status: "failed", message: "Access denied" });

        await dbProcess.DeleteIndividualLesson(id);

        return res.send({ status: "success" });
    }));



    /** Пробні заняття конкретного учня */
    router.get("/trial/user/:id", anyone, route(async (req, res) => {
        const targetId = parseInt(req.params.id);

        if (isNaN(targetId)) {
            return res.status(400).send({ status: "failed", message: "Invalid user id" });
        }

        const user = req.authUser;

        if (!PANEL_ROLES.includes(user.role) && user.id !== targetId) {
            return res.status(403).send({ status: "failed", message: "Access denied" });
        }

        const lessons = await dbProcess.GetUserTrialLessons(targetId);

        return res.send({ status: "success", lessons });
    }));

    return router;
}
