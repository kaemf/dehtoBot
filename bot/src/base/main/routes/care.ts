import { Response, Router } from "express";
import { ObjectId } from "mongodb";
import { RouteDeps } from "./types";

/*
 * Служба турботи — живі канали підтримки між учнем і оператором.
 *
 * Канал бачить його власник і панель. Оператор (system_role: 'worker')
 * прирівняний до панелі: саме він на них і відповідає.
 */
export default function careRoutes({ dbProcess, route, authorize, PANEL_ROLES, ANY_ROLE }: RouteDeps) {
    const router = Router();
    const anyone = authorize(ANY_ROLE);

    const isStaff = (user: any) =>
        PANEL_ROLES.includes(user.role) || user.system_role === 'worker';

    const toObjectId = (raw: string, res: Response) => {
        if (!ObjectId.isValid(raw)) {
            res.status(400).send({ status: "failed", message: "Invalid channel id" });
            return null;
        }

        return new ObjectId(raw);
    };

    router.get("/:id", anyone, route(async (req, res) => {
        const id = toObjectId(req.params.id, res);

        if (!id) return;

        const channel = await dbProcess.GetServiceCareObject(id);

        if (!channel) return res.status(404).send({ status: "failed", message: "Channel not found" });

        const user = req.authUser;

        if (!isStaff(user) && channel.idUser !== user.id) {
            return res.status(403).send({ status: "failed", message: "Access denied" });
        }

        return res.send({ status: "success", channel });
    }));

    router.post("/:id/question", anyone, route(async (req, res) => {
        const id = toObjectId(req.params.id, res);

        if (!id) return;

        const channel = await dbProcess.GetServiceCareObject(id);

        if (!channel) return res.status(404).send({ status: "failed", message: "Channel not found" });

        const user = req.authUser;

        if (!isStaff(user) && channel.idUser !== user.id) {
            return res.status(403).send({ status: "failed", message: "Access denied" });
        }

        const { question, questionType, questionFiles } = req.body;

        if (!question && !questionFiles) {
            return res.status(400).send({ status: "failed", message: "Question needs text or files" });
        }

        await dbProcess.WriteAdditionalQuestionToServiceCare(id, question, questionType, questionFiles);

        return res.send({ status: "success" });
    }));

    /** Закрити канал. Учень може закрити свій, персонал — будь-який. */
    router.delete("/:id", anyone, route(async (req, res) => {
        const id = toObjectId(req.params.id, res);

        if (!id) return;

        const channel = await dbProcess.GetServiceCareObject(id);

        if (!channel) return res.status(404).send({ status: "failed", message: "Channel not found" });

        const user = req.authUser;

        if (!isStaff(user) && channel.idUser !== user.id) {
            return res.status(403).send({ status: "failed", message: "Access denied" });
        }

        await dbProcess.DeleteServiceCare(id);

        return res.send({ status: "success" });
    }));

    return router;
}
