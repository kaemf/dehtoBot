import { Router } from "express";
import Monobank from "../../payment/mono";
import packetData from "../../../data/course/packets";
import { RouteDeps } from "./types";

/*
 * Оплати.
 *
 * Пакети беруться з того самого джерела, що й у боті (data/course/packets),
 * тому ціни не можуть розійтися між каналами: правиться один файл.
 *
 * Історія оплат — нова сутність. У боті її не було: рахунок створювався,
 * баланс поповнювався, а запису не лишалось.
 */
export default function paymentRoutes({ dbProcess, route, authorize, PANEL_ROLES, ANY_ROLE }: RouteDeps) {
    const router = Router();
    const anyone = authorize(ANY_ROLE);
    const panel = authorize(PANEL_ROLES);

    /** Каталог пакетів: рівень -> варіанти */
    router.get("/packets", anyone, route(async (_req, res) => {
        const levels = Object.entries(packetData).map(([level, options]) => ({
            level,
            options: Object.entries(options as Record<string, any>).map(([key, o]) => ({
                key,
                name: o.name,
                lessons: o.countOfLessons,
                pricePerLesson: o.price,
                total: o.price * o.countOfLessons,
            })),
        }));

        return res.send({ status: "success", levels });
    }));

    /** Історія оплат того, хто питає */
    router.get("/mine", anyone, route(async (req, res) => {
        const payments = await dbProcess.GetUserPayments(req.authUser.id);

        return res.send({ status: "success", payments });
    }));

    /** Уся історія — тільки панель */
    router.get("/", panel, route(async (_req, res) => {
        const payments = await dbProcess.GetAllPayments();

        return res.send({ status: "success", payments });
    }));

    /**
     * Створити рахунок.
     *
     * Ціну беремо з каталогу за ключем, а не з тіла запиту: інакше клієнт
     * міг би надіслати свою суму й купити пакет за гривню.
     */
    router.post("/invoice", anyone, route(async (req, res) => {
        const { level, packetKey } = req.body;

        const levelPackets = (packetData as Record<string, any>)[level];

        if (!levelPackets) {
            return res.status(400).send({ status: "failed", message: "Unknown level" });
        }

        const option = levelPackets[packetKey];

        if (!option) {
            return res.status(400).send({ status: "failed", message: "Unknown packet" });
        }

        const amount = option.price * option.countOfLessons;
        const description = `${level}, ${option.name} (${option.countOfLessons} занять)`;

        const mono = new Monobank();

        let invoice;

        try {
            invoice = await mono.createMonobankInvoice(description, amount, {
                typeOfLessons: 'individual',
                countOfLessons: option.countOfLessons,
                idUser: req.authUser.id,
            });
        }
        catch (error) {
            console.error('\n\nНе вдалося створити рахунок Monobank:\n', error);
            return res.status(502).send({ status: "failed", message: "Payment provider error" });
        }

        await dbProcess.CreatePayment({
            idUser: req.authUser.id,
            invoiceId: invoice.invoiceId,
            amount,
            lessons: option.countOfLessons,
            packet: option.name,
            level,
        });

        return res.status(201).send({
            status: "success",
            invoiceId: invoice.invoiceId,
            payUrl: invoice.pageUrl,
            amount,
            lessons: option.countOfLessons,
        });
    }));

    /**
     * Перевірити стан рахунку й нарахувати заняття, якщо оплачено.
     *
     * Клієнт смикає це після повернення зі сторінки оплати. Нарахування
     * ідемпотентне, тому повторний виклик безпечний.
     */
    router.post("/check", anyone, route(async (req, res) => {
        const { invoiceId } = req.body;

        if (!invoiceId) {
            return res.status(400).send({ status: "failed", message: "Missing invoiceId" });
        }

        const payments = await dbProcess.GetUserPayments(req.authUser.id);
        const own = payments.find((p: any) => p.invoiceId === invoiceId);

        if (!own && !PANEL_ROLES.includes(req.authUser.role)) {
            return res.status(403).send({ status: "failed", message: "Access denied" });
        }

        const mono = new Monobank();
        const state = await mono.checkInvoiceStatus(invoiceId);

        if (state?.status === 'success') {
            await dbProcess.ConfirmPayment(invoiceId);

            return res.send({ status: "success", paid: true });
        }

        return res.send({ status: "success", paid: false, state: state?.status ?? 'unknown' });
    }));

    return router;
}
