import { Response, Router } from "express";
import { ObjectId } from "mongodb";
import { AuthedRequest, RouteDeps } from "./types";

/*
 * Розмовні клуби.
 *
 * Читати може будь-хто, хто увійшов: учень має бачити розклад, щоб записатись.
 * Створювати, правити й видаляти — тільки панельні ролі.
 */
export default function clubRoutes({ dbProcess, route, authorize, PANEL_ROLES, ANY_ROLE }: RouteDeps) {
    const router = Router();
    const panel = authorize(PANEL_ROLES);
    const anyone = authorize(ANY_ROLE);

    const toObjectId = (raw: string, res: Response) => {
        if (!ObjectId.isValid(raw)) {
            res.status(400).send({ status: "failed", message: "Invalid club id" });
            return null;
        }

        return new ObjectId(raw);
    };

    router.get("/", anyone, route(async (_req, res) => {
        const clubs = await dbProcess.ShowAll();

        return res.send({ status: "success", clubs });
    }));

    /** Клуби, на які записаний той, хто питає */
    router.get("/mine", anyone, route(async (req, res) => {
        const clubs = await dbProcess.GetUserClubs(req.authUser.id);

        return res.send({ status: "success", clubs });
    }));

    router.get("/:id", anyone, route(async (req, res) => {
        const id = toObjectId(req.params.id, res);

        if (!id) return;

        const club = await dbProcess.ShowData(id);

        if (!club) return res.status(404).send({ status: "failed", message: "Club not found" });

        return res.send({ status: "success", club });
    }));


    router.post("/:id/join", anyone, route(async (req, res) => {
        const id = toObjectId(req.params.id, res);

        if (!id) return;

        const result = await dbProcess.JoinClub(req.authUser.id, id);

        if (result === 'not_found') return res.status(404).send({ status: "failed", message: "Club not found" });
        if (result === 'no_seats') return res.status(409).send({ status: "failed", message: "no_seats" });
        if (result === 'already') return res.status(409).send({ status: "failed", message: "already" });

        return res.send({ status: "success" });
    }));

    router.delete("/:id/join", anyone, route(async (req, res) => {
        const id = toObjectId(req.params.id, res);

        if (!id) return;

        const result = await dbProcess.LeaveClub(req.authUser.id, id);

        if (result === 'not_joined') return res.status(409).send({ status: "failed", message: "not_joined" });

        return res.send({ status: "success" });
    }));

    router.post("/", panel, route(async (req, res) => {
        const { title, teacher, date, time, count, link } = req.body;

        // Дата й час у тому ж форматі, що й у боті: YYYY.MM.DD і HH:MM
        if (!title || !teacher || !date || !time || !link) {
            return res.status(400).send({ status: "failed", message: "Missing club fields" });
        }

        const seats = parseInt(count);

        if (isNaN(seats) || seats < 0) {
            return res.status(400).send({ status: "failed", message: "Invalid seat count" });
        }

        const created = await dbProcess.AddData({ title, teacher, date, time, count: seats, link });

        return res.status(201).send({ status: "success", id: created?.insertedId });
    }));

    router.patch("/:id", panel, route(async (req, res) => {
        const id = toObjectId(req.params.id, res);

        if (!id) return;

        const { key, value } = req.body;

        // Білий список: ChangeKeyData пише будь-яке поле, тому ключ не можна
        // брати з тіла запиту без перевірки
        const EDITABLE = ['title', 'teacher', 'date', 'time', 'count', 'link'];

        if (!EDITABLE.includes(key)) {
            return res.status(400).send({ status: "failed", message: "Field is not editable" });
        }

        if (value === undefined || value === null) {
            return res.status(400).send({ status: "failed", message: "Missing value" });
        }

        await dbProcess.ChangeKeyData({ _id: id }, key, key === 'count' ? parseInt(value) : value, true);

        return res.send({ status: "success" });
    }));

    router.delete("/:id", panel, route(async (req, res) => {
        const id = toObjectId(req.params.id, res);

        if (!id) return;

        const club = await dbProcess.ShowData(id);

        if (!club) return res.status(404).send({ status: "failed", message: "Club not found" });

        await dbProcess.DeleteData(id);

        return res.send({ status: "success" });
    }));

    return router;
}
