import { Response, Router } from "express";
import { ObjectId } from "mongodb";
import { RouteDeps } from "./types";

/*
 * деЗавдання — завдання, які викладач видає учневі, і відповідь учня на них.
 *
 * Зв'язки в базі: у учня одне активне завдання в полі `detask`, у викладача
 * список виданих у `set_detasks`. Тому «мої завдання» для різних ролей
 * читаються з різних місць.
 */
export default function deTaskRoutes({ dbProcess, route, authorize, PANEL_ROLES, TEACHER_ROLES, ANY_ROLE }: RouteDeps) {
    const router = Router();
    const teacher = authorize(TEACHER_ROLES);
    const anyone = authorize(ANY_ROLE);

    const toObjectId = (raw: string, res: Response) => {
        if (!ObjectId.isValid(raw)) {
            res.status(400).send({ status: "failed", message: "Invalid task id" });
            return null;
        }

        return new ObjectId(raw);
    };

    const mayTouch = (task: any, user: any) =>
        PANEL_ROLES.includes(user.role)
        || task.idTeacher === user.id
        || task.idStudent === user.id;

    /** Активне завдання того, хто запитує */
    router.get("/mine", anyone, route(async (req, res) => {
        const user = req.authUser;

        if (!user.detask) return res.send({ status: "success", task: null });

        const task = await dbProcess.GetDeTaskForStudent(new ObjectId(user.detask));

        return res.send({ status: "success", task: task ?? null });
    }));

    /** Завдання, видані викладачем, що запитує */
    router.get("/issued", teacher, route(async (req, res) => {
        const ids: any[] = req.authUser.set_detasks ?? [];

        const tasks = await Promise.all(
            ids.map((id: any) => dbProcess.GetDeTaskForStudent(new ObjectId(id))),
        );

        return res.send({ status: "success", tasks: tasks.filter(Boolean) });
    }));

    router.get("/:id", anyone, route(async (req, res) => {
        const id = toObjectId(req.params.id, res);

        if (!id) return;

        const task = await dbProcess.GetDeTaskForStudent(id);

        if (!task) return res.status(404).send({ status: "failed", message: "Task not found" });
        if (!mayTouch(task, req.authUser)) {
            return res.status(403).send({ status: "failed", message: "Access denied" });
        }

        return res.send({ status: "success", task });
    }));

    router.post("/", teacher, route(async (req, res) => {
        const idStudent = parseInt(req.body.idStudent);
        const { content, files, typeOfFiles } = req.body;

        if (isNaN(idStudent)) {
            return res.status(400).send({ status: "failed", message: "Invalid student id" });
        }

        if (!content && !files) {
            return res.status(400).send({ status: "failed", message: "Task needs text or files" });
        }

        const student = await dbProcess.ShowOneUser(idStudent);

        if (!student) return res.status(404).send({ status: "failed", message: "Student not found" });

        const user = req.authUser;

        // Викладач видає завдання тільки своїм студентам. Адмін — будь-кому.
        if (!PANEL_ROLES.includes(user.role)) {
            const own: number[] = user.registered_students ?? [];

            if (!own.includes(idStudent)) {
                return res.status(403).send({ status: "failed", message: "Not your student" });
            }
        }

        const idTeacher = PANEL_ROLES.includes(user.role)
            ? parseInt(req.body.idTeacher ?? user.id)
            : user.id;

        await dbProcess.WriteNewDeTask(
            idTeacher,
            idStudent,
            content ?? false,
            files ?? false,
            typeOfFiles ?? false,
        );

        return res.status(201).send({ status: "success" });
    }));

    /** Відповідь учня на завдання */
    router.post("/:id/answer", anyone, route(async (req, res) => {
        const id = toObjectId(req.params.id, res);

        if (!id) return;

        const task = await dbProcess.GetDeTaskForStudent(id);

        if (!task) return res.status(404).send({ status: "failed", message: "Task not found" });

        const user = req.authUser;

        // Відповідати може лише той, кому завдання видали
        if (task.idStudent !== user.id && !PANEL_ROLES.includes(user.role)) {
            return res.status(403).send({ status: "failed", message: "Access denied" });
        }

        const { content, files, typeOfFiles } = req.body;

        if (!content && !files) {
            return res.status(400).send({ status: "failed", message: "Answer needs text or files" });
        }

        await dbProcess.WriteAnswerToDeTask(id, content ?? false, files ?? false, typeOfFiles ?? false);

        return res.send({ status: "success" });
    }));

    router.delete("/:id", teacher, route(async (req, res) => {
        const id = toObjectId(req.params.id, res);

        if (!id) return;

        const task = await dbProcess.GetDeTaskForStudent(id);

        if (!task) return res.status(404).send({ status: "failed", message: "Task not found" });

        const user = req.authUser;

        if (!PANEL_ROLES.includes(user.role) && task.idTeacher !== user.id) {
            return res.status(403).send({ status: "failed", message: "Access denied" });
        }

        await dbProcess.DeleteDeTask(id);

        return res.send({ status: "success" });
    }));

    return router;
}
