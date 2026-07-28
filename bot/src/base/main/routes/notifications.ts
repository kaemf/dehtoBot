import { Router } from "express";
import { RouteDeps } from "./types";

/*
 * Розсилка сповіщень.
 *
 * Те саме, що пункт «Відправити сповіщення» в адмін-меню бота: усім,
 * лише викладачам, лише студентам або конкретній людині.
 */
export default function notificationRoutes({ dbProcess, route, authorize, PANEL_ROLES, telegram }: RouteDeps) {
    const router = Router();
    const panel = authorize(PANEL_ROLES);

    const AUDIENCES = ['all', 'teachers', 'students', 'one'] as const;

    router.post("/", panel, route(async (req, res) => {
        const { audience, text, telegramId } = req.body;

        if (!AUDIENCES.includes(audience)) {
            return res.status(400).send({ status: "failed", message: "Unknown audience" });
        }

        if (!text?.trim()) {
            return res.status(400).send({ status: "failed", message: "Empty text" });
        }

        if (!telegram) {
            return res.status(503).send({ status: "failed", message: "Telegram unavailable" });
        }

        let targets: any[];

        if (audience === 'one') {
            const id = parseInt(telegramId);

            if (isNaN(id)) {
                return res.status(400).send({ status: "failed", message: "Invalid telegram id" });
            }

            const user = await dbProcess.ShowOneUser(id);

            if (!user) return res.status(404).send({ status: "failed", message: "User not found" });

            targets = [user];
        }
        else {
            const users = await dbProcess.ShowAllUsers();

            targets = audience === 'all'
                ? users
                : users.filter((u: any) =>
                    audience === 'teachers' ? u.role === 'teacher' : u.role === 'student');
        }

        /*
         * Відправка по черзі з невеликою паузою: Telegram обмежує близько
         * 30 повідомлень на секунду, і на сотні користувачів залп призводить
         * до 429 і мовчазної втрати частини розсилки.
         */
        let sent = 0;
        let failed = 0;

        for (const user of targets) {
            try {
                await telegram.sendMessage(user.id, text.trim());
                sent++;
            }
            catch {
                failed++;
            }

            await new Promise((r) => setTimeout(r, 40));
        }

        return res.send({ status: "success", sent, failed, total: targets.length });
    }));

    return router;
}
