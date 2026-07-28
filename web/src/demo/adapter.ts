import axios, { AxiosAdapter, AxiosRequestConfig, AxiosResponse } from 'axios';
import { DEMO_PACKETS, DEMO_SUPPORT_CHANNELS } from './seed';
import { findUser, load, save } from './store';

/*
 * Демо-бекенд як адаптер axios.
 *
 * Перехоплення саме на рівні HTTP, а не підміна функцій: увесь код застосунку
 * — і api/client.ts, і два десятки старих хелперів — ходить через axios.
 * Тому жоден виклик міняти не треба, шлях виконання лишається тим самим,
 * і вітрина показує справжній інтерфейс, а не паралельну гілку.
 *
 * Токен тут — просто рядок з id: підпису немає й бути не може, бо секрет
 * у статичній збірці зберігати ніде. Демо не захищає дані, воно їх показує.
 */

const PANEL = ['admin', 'developer'];

type Handler = (ctx: {
    body: any;
    query: URLSearchParams;
    params: string[];
    user: any;
}) => { status?: number; data: any };

const ok = (data: any) => ({ data: { status: 'success', ...data } });
const fail = (status: number, message: string) => ({ status, data: { status: 'failed', message } });

/** Маршрут: метод, шаблон шляху, чи потрібна сесія, обробник */
const routes: Array<[string, RegExp, boolean, Handler]> = [
    // --- Вхід -----------------------------------------------------------
    ['POST', /^\/web\/auth\/demo$/, false, ({ body }) => {
        const id = parseInt(body?.telegramId);
        const user = findUser(id);

        if (!user) return fail(403, 'Not registered');

        const s = load();

        s.sessionId = user.id;
        save();

        return ok({ role: user.role, name: user.name, token: `demo.${user.id}` });
    }],

    ['GET', /^\/web\/verify$/, true, ({ user }) => ok({ role: user.role })],
    ['GET', /^\/web\/getme$/, true, ({ user }) => ok({ role: user.role, name: user.name })],

    ['GET', /^\/web\/me$/, true, ({ user }) => ok({
        me: {
            id: user.id,
            name: user.name ?? '',
            role: user.role,
            username: user.username ?? null,
            number: user.number ?? null,
            balance: user.individual_count ?? 0,
            teacher: user.teacher ?? null,
            trial: Boolean(user.trial),
            miroLink: user.miro_link ?? null,
            hasActiveTask: Boolean(user.detask),
            isOperator: user.system_role === 'worker',
        },
    })],

    // --- Зведення -------------------------------------------------------
    ['GET', /^\/web\/getlessonsgraph$/, true, () => {
        const l = load().lessons;

        return ok({
            trial: l.filter((x) => x.type === 'trial').length,
            classic: l.filter((x) => x.type === 'classic').length,
            clubs: load().clubs.length,
        });
    }],

    ['GET', /^\/web\/getrolesgraph$/, true, () => {
        const u = load().users;
        const by = (r: string) => u.filter((x) => x.role === r).length;

        return ok({
            admin: by('admin'), guest: by('guest'), student: by('student'),
            teacher: by('teacher'), supporter: u.filter((x) => x.system_role === 'worker').length,
        });
    }],

    ['GET', /^\/web\/getdetaskgraph$/, true, () => ok({
        deTask: load().tasks.length, support: DEMO_SUPPORT_CHANNELS,
    })],

    // --- Користувачі ----------------------------------------------------
    ['GET', /^\/web\/getallusers$/, true, () => ok({ user: load().users })],
    ['GET', /^\/web\/getallteachers$/, true, () => ok({
        user: load().users.filter((u) => u.role === 'teacher'),
    })],
    ['GET', /^\/web\/getallstudents$/, true, () => ok({
        users: load().users.filter((u) => u.role === 'student' || u.role === 'guest'),
    })],

    ['GET', /^\/web\/getuser$/, true, ({ query }) => {
        const user = findUser(parseInt(query.get('id') ?? ''));

        return user ? ok({ user }) : fail(404, 'User not found');
    }],

    ['GET', /^\/web\/getuserbyfind$/, true, ({ query }) => {
        const q = (query.get('find') ?? '').toLowerCase();
        const user = load().users.find((u) =>
            String(u.id) === q || u.username?.toLowerCase() === q
            || u.name?.toLowerCase().includes(q) || u.number === q);

        return user ? ok({ user }) : fail(404, 'User not found');
    }],

    ['POST', /^\/web\/teachersstudents$/, true, ({ body }) => {
        const t = findUser(parseInt(body?.id));

        return ok({ users: (t?.registered_students ?? []).map(findUser).filter(Boolean) });
    }],

    ['POST', /^\/web\/teacherstrialstudents$/, true, ({ body }) => {
        const t = findUser(parseInt(body?.id));

        return ok({ users: (t?.trial_students ?? []).map(findUser).filter(Boolean) });
    }],

    ['POST', /^\/web\/changerole$/, true, ({ body }) => {
        const u = findUser(parseInt(body?.id));

        if (!u) return fail(404, 'User not found');

        u.role = body.role;
        save();

        return ok({ user: true });
    }],

    ['POST', /^\/web\/changename$/, true, ({ body }) => {
        const u = findUser(parseInt(body?.oid));

        if (!u) return fail(404, 'User not found');

        u.name = body.name;
        save();

        return ok({ user: true });
    }],

    ['POST', /^\/web\/changebalance$/, true, ({ body }) => {
        const u = findUser(parseInt(body?.id));

        if (!u) return fail(404, 'User not found');

        u.individual_count = parseInt(body.balance);
        save();

        return ok({ user: true });
    }],

    ['POST', /^\/web\/editlink$/, true, ({ body }) => {
        const u = findUser(parseInt(body?.id));

        if (!u) return fail(404, 'User not found');

        u.miro_link = body.link;
        save();

        return ok({ user: true });
    }],

    ['POST', /^\/web\/deletestudent$/, true, ({ body }) => {
        const s = load();
        const id = parseInt(body?.id);

        s.users = s.users.filter((u) => u.id !== id);
        s.lessons = s.lessons.filter((l) => l.idStudent !== id);
        save();

        return ok({ user: true });
    }],

    ['POST', /^\/web\/deleteteacher$/, true, ({ body }) => {
        const u = findUser(parseInt(body?.id));

        if (!u) return fail(404, 'User not found');

        u.role = 'guest';
        u.registered_students = [];
        save();

        return ok({ user: true });
    }],

    // --- Клуби -----------------------------------------------------------
    ['GET', /^\/web\/clubs$/, true, () => ok({ clubs: load().clubs })],

    ['POST', /^\/web\/clubs$/, true, ({ body, user }) => {
        if (!PANEL.includes(user.role)) return fail(403, 'Access denied');

        const s = load();

        s.clubs.push({ ...body, _id: `c${Date.now()}`, teacher_id: user.id });
        save();

        return { status: 201, data: { status: 'success' } };
    }],

    ['PATCH', /^\/web\/clubs\/([^/]+)$/, true, ({ body, params, user }) => {
        if (!PANEL.includes(user.role)) return fail(403, 'Access denied');

        const club = load().clubs.find((c) => c._id === params[0]);

        if (!club) return fail(404, 'Club not found');

        (club as any)[body.key] = body.value;
        save();

        return ok({});
    }],

    ['DELETE', /^\/web\/clubs\/([^/]+)$/, true, ({ params, user }) => {
        if (!PANEL.includes(user.role)) return fail(403, 'Access denied');

        const s = load();

        s.clubs = s.clubs.filter((c) => c._id !== params[0]);
        save();

        return ok({});
    }],

    // --- Заняття ---------------------------------------------------------
    ['GET', /^\/web\/lessons$/, true, ({ user }) => {
        const all = load().lessons;
        const mine = PANEL.includes(user.role)
            ? all
            : all.filter((l) => l.idTeacher === user.id || l.idStudent === user.id);

        return ok({
            lessons: mine.map((l) => ({
                ...l,
                studentName: findUser(l.idStudent)?.name ?? null,
                teacherName: findUser(l.idTeacher)?.name ?? null,
            })),
        });
    }],

    ['PATCH', /^\/web\/lessons\/([^/]+)$/, true, ({ body, params }) => {
        const lesson = load().lessons.find((l) => l._id === params[0]);

        if (!lesson) return fail(404, 'Lesson not found');

        lesson.date = body.date;
        lesson.time = body.time;

        if (body.duration) lesson.duration = body.duration;

        save();

        return ok({});
    }],

    ['DELETE', /^\/web\/lessons\/([^/]+)$/, true, ({ params }) => {
        const s = load();

        s.lessons = s.lessons.filter((l) => l._id !== params[0]);
        save();

        return ok({});
    }],

    // --- Слоти й запис ----------------------------------------------------
    ['GET', /^\/web\/lessons\/slots$/, true, ({ query }) => {
        const teacher = parseInt(query.get('teacher') ?? '');
        const date = query.get('date') ?? '';
        const duration = parseInt(query.get('duration') ?? '60');

        const busy = load().lessons
            .filter((l) => l.idTeacher === teacher && l.date === date)
            .map((l) => {
                const [h, m] = l.time.split(':').map(Number);
                const start = h * 60 + m;

                return { from: start - 30, to: start + (l.duration ?? 60) };
            });

        const slots: string[] = [];

        for (let m = 8 * 60; m + duration <= 21 * 60; m += 30) {
            if (!busy.some((b) => m < b.to && m + duration > b.from)) {
                slots.push(`${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`);
            }
        }

        return ok({ slots });
    }],

    ['POST', /^\/web\/lessons\/book$/, true, ({ body, user }) => {
        const duration = parseInt(body.duration);

        if ((user.individual_count ?? 0) < duration) return fail(409, 'not_enough_minutes');
        if (!user.teacher) return fail(409, 'no_teacher');

        const s = load();

        s.lessons.push({
            _id: `l${Date.now()}`, idStudent: user.id, idTeacher: user.teacher,
            type: 'classic', date: body.date, time: body.time, duration,
            zoom_link: 'https://meet.example.com/new',
        });

        const u = s.users.find((x) => x.id === user.id);

        if (u) u.individual_count = (u.individual_count ?? 0) - duration;

        save();

        return { status: 201, data: { status: 'success' } };
    }],

    // --- Клуби: запис -----------------------------------------------------
    ['GET', /^\/web\/clubs\/mine$/, true, ({ user }) => {
        const ids = (user.recordClubs ?? '').toString().split(',').filter(Boolean);

        return ok({ clubs: load().clubs.filter((c) => ids.includes(c._id)) });
    }],

    ['POST', /^\/web\/clubs\/([^/]+)\/join$/, true, ({ params, user }) => {
        const s = load();
        const club = s.clubs.find((c) => c._id === params[0]);

        if (!club) return fail(404, 'Club not found');
        if (club.count <= 0) return fail(409, 'no_seats');

        const u = s.users.find((x) => x.id === user.id) as any;
        const ids = (u.recordClubs ?? '').toString().split(',').filter(Boolean);

        if (ids.includes(club._id)) return fail(409, 'already');

        u.recordClubs = [...ids, club._id].join(',');
        club.count -= 1;
        save();

        return ok({});
    }],

    ['DELETE', /^\/web\/clubs\/([^/]+)\/join$/, true, ({ params, user }) => {
        const s = load();
        const club = s.clubs.find((c) => c._id === params[0]);
        const u = s.users.find((x) => x.id === user.id) as any;
        const ids = (u.recordClubs ?? '').toString().split(',').filter(Boolean);

        if (!club || !ids.includes(club._id)) return fail(409, 'not_joined');

        u.recordClubs = ids.filter((i: string) => i !== club._id).join(',');
        club.count += 1;
        save();

        return ok({});
    }],

    // --- Служба турботи ---------------------------------------------------
    ['GET', /^\/web\/support\/mine$/, true, ({ user }) => ok({
        requests: load().support.filter((r) => r.idUser === user.id),
    })],

    ['GET', /^\/web\/support\/open$/, true, ({ user }) => {
        const staff = PANEL.includes(user.role) || user.system_role === 'worker';

        if (!staff) return fail(403, 'Access denied');

        return ok({
            requests: load().support.filter((r) => r.status === 'open').map((r) => ({
                ...r, userName: findUser(r.idUser)?.name ?? null,
            })),
        });
    }],

    ['POST', /^\/web\/support$/, true, ({ body, user }) => {
        const s = load();
        const now = new Date().toISOString();

        s.support.unshift({
            _id: `s${Date.now()}`, idUser: user.id, topic: body.topic,
            status: 'open', createdAt: now,
            messages: [{ from: user.id, text: body.message, at: now }],
        });
        save();

        return { status: 201, data: { status: 'success' } };
    }],

    ['POST', /^\/web\/support\/([^/]+)\/message$/, true, ({ body, params, user }) => {
        const r = load().support.find((x) => x._id === params[0]);

        if (!r) return fail(404, 'Not found');

        r.messages.push({ from: user.id, text: body.text, at: new Date().toISOString() });
        save();

        return ok({});
    }],

    ['POST', /^\/web\/support\/([^/]+)\/close$/, true, ({ params }) => {
        const r = load().support.find((x) => x._id === params[0]);

        if (!r) return fail(404, 'Not found');

        r.status = 'closed';
        save();

        return ok({});
    }],

    // --- Розсилка ---------------------------------------------------------
    ['POST', /^\/web\/notifications$/, true, ({ body, user }) => {
        if (!PANEL.includes(user.role)) return fail(403, 'Access denied');

        const users = load().users;
        const total = body.audience === 'one' ? 1
            : body.audience === 'all' ? users.length
            : users.filter((u) => u.role === (body.audience === 'teachers' ? 'teacher' : 'student')).length;

        // Телеграма немає — показуємо, скільки б пішло
        return ok({ sent: total, failed: 0, total });
    }],

    ['PATCH', /^\/web\/me$/, true, ({ body, user }) => {
        const u = findUser(user.id) as any;

        if (u) { u.courseLevel = body.courseLevel; save(); }

        return ok({});
    }],

    // --- Оплати ----------------------------------------------------------
    ['GET', /^\/web\/payments\/packets$/, true, () => ok({ levels: DEMO_PACKETS })],

    ['GET', /^\/web\/payments\/mine$/, true, ({ user }) => ok({
        payments: load().payments.filter((p) => p.idUser === user.id),
    })],

    ['GET', /^\/web\/payments$/, true, () => ok({ payments: load().payments })],

    /*
     * У вітрині немає банку, тому оплата зараховується одразу: відвідувач має
     * побачити, як поповнюється баланс і зʼявляється запис в історії.
     */
    ['POST', /^\/web\/payments\/invoice$/, true, ({ body, user }) => {
        const level = DEMO_PACKETS.find((l) => l.level === body.level);
        const option = level?.options.find((o) => o.key === body.packetKey);

        if (!option) return fail(400, 'Unknown packet');

        const s = load();
        const now = new Date().toISOString();

        s.payments.unshift({
            _id: `p${Date.now()}`, idUser: user.id, invoiceId: `demo-${Date.now()}`,
            amount: option.total, lessons: option.lessons, packet: option.name,
            level: body.level, status: 'paid', createdAt: now, paidAt: now,
        });

        const u = s.users.find((x) => x.id === user.id);

        if (u) u.individual_count = (u.individual_count ?? 0) + option.lessons * 60;

        save();

        return { status: 201, data: {
            status: 'success', payUrl: '#/dashboard?section=billing',
            invoiceId: 'demo', amount: option.total, lessons: option.lessons,
        } };
    }],

    ['POST', /^\/web\/payments\/check$/, true, () => ok({ paid: true })],

    // --- деЗавдання ------------------------------------------------------
    ['GET', /^\/web\/detask\/mine$/, true, ({ user }) => ok({
        task: load().tasks.find((t) => t._id === user.detask) ?? null,
    })],

    ['GET', /^\/web\/detask\/issued$/, true, ({ user }) => ok({
        tasks: load().tasks.filter((t) => t.idTeacher === user.id),
    })],

    ['POST', /^\/web\/detask$/, true, ({ body, user }) => {
        const s = load();
        const id = `t${Date.now()}`;

        s.tasks.push({
            _id: id, idTeacher: user.id, idStudent: parseInt(body.idStudent),
            content: body.content, files: false, answer: false, answerFiles: false,
        });

        const student = s.users.find((u) => u.id === parseInt(body.idStudent));

        if (student) student.detask = id;

        const teacher = s.users.find((u) => u.id === user.id);

        if (teacher) teacher.set_detasks = [...(teacher.set_detasks ?? []), id];

        save();

        return { status: 201, data: { status: 'success' } };
    }],

    ['POST', /^\/web\/detask\/([^/]+)\/answer$/, true, ({ body, params }) => {
        const task = load().tasks.find((t) => t._id === params[0]);

        if (!task) return fail(404, 'Task not found');

        task.answer = body.content;
        save();

        return ok({});
    }],
];

function resolve(config: AxiosRequestConfig) {
    const method = (config.method ?? 'get').toUpperCase();
    const url = new URL(config.url ?? '', 'http://demo.local');
    const path = url.pathname;

    for (const [m, pattern, needsAuth, handler] of routes) {
        if (m !== method) continue;

        const match = pattern.exec(path);

        if (!match) continue;

        let user: any = null;

        if (needsAuth) {
            const token = String(config.headers?.Authorization ?? '').replace('Bearer ', '');
            const id = parseInt(token.replace('demo.', ''));

            user = findUser(id);

            if (!user) return fail(401, 'Invalid token');
        }

        const body = typeof config.data === 'string' ? JSON.parse(config.data) : config.data;

        return handler({ body, query: url.searchParams, params: match.slice(1), user });
    }

    return fail(404, `No demo route for ${method} ${path}`);
}

/** Ставить адаптер на глобальний axios */
export function installDemoBackend() {
    const adapter: AxiosAdapter = (config) =>
        new Promise((resolve_, reject) => {
            const result = resolve(config);
            const status = result.status ?? 200;

            const response: AxiosResponse = {
                data: result.data,
                status,
                statusText: String(status),
                headers: {},
                config: config as any,
            };

            // Невелика затримка, щоб було видно скелетони й спінери —
            // без неї демо виглядає штучно миттєвим
            setTimeout(() => {
                if (status >= 400) {
                    reject(Object.assign(new Error(result.data?.message ?? 'error'), {
                        isAxiosError: true, response, config,
                    }));
                }
                else resolve_(response);
            }, 120);
        });

    axios.defaults.adapter = adapter;
}
