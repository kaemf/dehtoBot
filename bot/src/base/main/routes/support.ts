import { Response, Router } from "express";
import { ObjectId } from "mongodb";
import { RouteDeps } from "./types";

/*
 * Служба турботи.
 *
 * У боті це релей повідомлень між учнем і оператором через Telegram. Для вебу
 * потрібне сховище: звернення з переліком повідомлень усередині. Оператор
 * (system_role: 'worker') і панель бачать усі відкриті, учень — тільки свої.
 */
export default function supportRoutes({ dbProcess, route, authorize, PANEL_ROLES, ANY_ROLE, telegram }: RouteDeps) {
    const router = Router();
    const anyone = authorize(ANY_ROLE);

    const isStaff = (user: any) =>
        PANEL_ROLES.includes(user.role) || user.system_role === 'worker';

    const toObjectId = (raw: string, res: Response) => {
        if (!ObjectId.isValid(raw)) {
            res.status(400).send({ status: "failed", message: "Invalid request id" });
            return null;
        }

        return new ObjectId(raw);
    };

    /** Свої звернення */
    router.get("/mine", anyone, route(async (req, res) => {
        const requests = await dbProcess.GetUserSupportRequests(req.authUser.id);

        return res.send({ status: "success", requests });
    }));

    /** Відкриті звернення — для персоналу */
    router.get("/open", anyone, route(async (req, res) => {
        if (!isStaff(req.authUser)) {
            return res.status(403).send({ status: "failed", message: "Access denied" });
        }

        const requests = await dbProcess.GetOpenSupportRequests();

        // Ім'я автора поруч зі зверненням — оператор має бачити, з ким говорить
        const withNames = await Promise.all(requests.map(async (r: any) => ({
            ...r,
            userName: (await dbProcess.ShowOneUser(r.idUser))?.name ?? null,
        })));

        return res.send({ status: "success", requests: withNames });
    }));

    router.post("/", anyone, route(async (req, res) => {
        const { topic, message } = req.body;

        if (!topic || !message) {
            return res.status(400).send({ status: "failed", message: "Missing topic or message" });
        }

        const created = await dbProcess.CreateSupportRequest(req.authUser.id, topic, message);

        // Операторам у Telegram, щоб звернення не лежало непоміченим
        if (telegram) {
            const users = await dbProcess.ShowAllUsers();
            const operators = users.filter((u: any) => u.system_role === 'worker');

            await Promise.all(operators.map((op: any) =>
                telegram.sendMessage(op.id,
                    `Нове звернення до служби турботи\n\n${req.authUser.name}: ${topic}`)
                    .catch(() => undefined)));
        }

        return res.status(201).send({ status: "success", request: created });
    }));

    router.post("/:id/message", anyone, route(async (req, res) => {
        const id = toObjectId(req.params.id, res);

        if (!id) return;

        const channel = await dbProcess.GetServiceCareObject(id);

        if (!channel) return res.status(404).send({ status: "failed", message: "Not found" });

        const user = req.authUser;

        if (!isStaff(user) && channel.idUser !== user.id) {
            return res.status(403).send({ status: "failed", message: "Access denied" });
        }

        const { text } = req.body;

        if (!text?.trim()) {
            return res.status(400).send({ status: "failed", message: "Empty message" });
        }

        await dbProcess.AddSupportMessage(id, user.id, text.trim());

        // Відповідь оператора дублюємо учневі в Telegram
        if (telegram && isStaff(user) && channel.idUser !== user.id) {
            await telegram.sendMessage(channel.idUser,
                `Відповідь служби турботи:\n\n${text.trim()}`).catch(() => undefined);
        }

        return res.send({ status: "success" });
    }));

    router.post("/:id/close", anyone, route(async (req, res) => {
        const id = toObjectId(req.params.id, res);

        if (!id) return;

        const channel = await dbProcess.GetServiceCareObject(id);

        if (!channel) return res.status(404).send({ status: "failed", message: "Not found" });

        if (!isStaff(req.authUser) && channel.idUser !== req.authUser.id) {
            return res.status(403).send({ status: "failed", message: "Access denied" });
        }

        await dbProcess.CloseSupportRequest(id);

        return res.send({ status: "success" });
    }));

    return router;
}
