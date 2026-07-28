import { NextFunction, Request, Response } from "express";

export type AuthedRequest = Request & { authUser?: any };

export type RouteHandler = (req: AuthedRequest, res: Response) => Promise<unknown>;

/**
 * Спільна інфраструктура, яку requests.ts роздає групам маршрутів.
 *
 * route  — обгортка, що ловить throw в асинхронному обробнику (без неї це
 *          unhandledRejection і смерть процесу разом з ботом)
 * authorize — перевіряє токен, знаходить користувача й звіряє роль
 */
export type RouteDeps = {
    dbProcess: any;
    route: (handler: RouteHandler) => (req: AuthedRequest, res: Response) => void;
    authorize: (roles: string[]) => (req: AuthedRequest, res: Response, next: NextFunction) => void;
    PANEL_ROLES: string[];
    TEACHER_ROLES: string[];
    ANY_ROLE: string[];
    /** Бот сповіщень; відсутній у тестах і в демо */
    telegram?: any;
};
