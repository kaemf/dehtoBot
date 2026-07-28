import {
    DEMO_CLUBS, DEMO_LESSONS, DEMO_PAYMENTS, DEMO_SUPPORT, DEMO_TASKS, DEMO_USERS,
    DemoClub, DemoLesson, DemoPayment, DemoSupport, DemoTask, DemoUser,
} from './seed';

/*
 * Сховище демо-режиму.
 *
 * Дані лежать у localStorage, тому правки переживають перезавантаження —
 * можна змінити роль користувачу, оновити сторінку й побачити результат.
 * Версія в ключі: коли міняється seed, старий зліпок треба відкинути,
 * інакше відвідувач з попереднім станом побачить поламану вітрину.
 */

const KEY = 'dehto.demo.v4';

export type DemoState = {
    users: DemoUser[];
    lessons: DemoLesson[];
    clubs: DemoClub[];
    tasks: DemoTask[];
    payments: DemoPayment[];
    support: DemoSupport[];
    /** Хто зараз «увійшов» — telegram id */
    sessionId: number | null;
};

function fresh(): DemoState {
    // Глибока копія, щоб правки не мутували імпортований seed
    return JSON.parse(JSON.stringify({
        users: DEMO_USERS,
        lessons: DEMO_LESSONS,
        clubs: DEMO_CLUBS,
        tasks: DEMO_TASKS,
        payments: DEMO_PAYMENTS,
        support: DEMO_SUPPORT,
        sessionId: null,
    }));
}

let state: DemoState | null = null;

export function load(): DemoState {
    if (state) return state;

    try {
        const raw = localStorage.getItem(KEY);

        state = raw ? JSON.parse(raw) as DemoState : fresh();
    }
    catch {
        state = fresh();
    }

    return state;
}

export function save() {
    if (!state) return;

    try {
        localStorage.setItem(KEY, JSON.stringify(state));
    }
    catch {
        // Приватний режим або переповнене сховище — демо працює й без запису
    }
}

/** Скинути демо до початкового стану */
export function reset() {
    state = fresh();
    save();
}

export function findUser(id: number): DemoUser | undefined {
    return load().users.find((u) => u.id === id);
}
