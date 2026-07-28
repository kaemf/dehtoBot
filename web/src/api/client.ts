import axios, { AxiosRequestConfig } from 'axios';
import { API_URL } from '../config';

/*
 * Єдина точка спілкування з API.
 *
 * Раніше кожен виклик був окремим файлом-хелпером з власним try/catch і
 * власним трактуванням помилок — двадцять один файл, що робили те саме.
 * Тут один шар: токен, помилки й вихід при 401 обробляються в одному місці.
 */

export class ApiError extends Error {
    constructor(public status: number, message: string) {
        super(message);
        this.name = 'ApiError';
    }
}

/** Викликається, коли сесія протухла — сторінка сама вирішує, куди вести */
let onUnauthorized: (() => void) | null = null;

export function setUnauthorizedHandler(handler: () => void) {
    onUnauthorized = handler;
}

async function request<T>(method: string, path: string, body?: unknown): Promise<T> {
    const token = localStorage.getItem('token');

    const config: AxiosRequestConfig = {
        method,
        url: `${API_URL}${path}`,
        headers: token ? { Authorization: `Bearer ${token}` } : undefined,
        data: body,
    };

    try {
        const response = await axios.request<T>(config);

        return response.data;
    }
    catch (error) {
        if (!axios.isAxiosError(error)) throw new ApiError(0, 'Мережева помилка');

        const status = error.response?.status ?? 0;
        const message = (error.response?.data as any)?.message ?? error.message;

        // Токен протух або відкликаний — сесії більше немає
        if (status === 401) {
            localStorage.removeItem('token');
            onUnauthorized?.();
        }

        throw new ApiError(status, message);
    }
}

export const api = {
    get: <T>(path: string) => request<T>('get', path),
    post: <T>(path: string, body?: unknown) => request<T>('post', path, body),
    patch: <T>(path: string, body?: unknown) => request<T>('patch', path, body),
    del: <T>(path: string) => request<T>('delete', path),
};

/* ---------------------------------------------------------------- Типи */

export type Me = {
    id: number;
    name: string;
    role: string;
    username: string | null;
    number: string | null;
    balance: number;
    teacher: number | null;
    trial: boolean;
    miroLink: string | null;
    hasActiveTask: boolean;
    isOperator: boolean;
    courseLevel?: string | null;
};

export type Lesson = {
    _id: string;
    idStudent: number;
    idTeacher: number;
    type: 'classic' | 'trial';
    date: string;
    time: string;
    duration?: number;
    zoom_link?: string;
    studentName?: string | null;
    teacherName?: string | null;
};

export type Club = {
    _id: string;
    title: string;
    teacher: string;
    teacher_id?: number;
    date: string;
    time: string;
    count: number;
    link: string;
};

export type DeTask = {
    _id: string;
    idTeacher: number;
    idStudent: number;
    content: string[] | false;
    files: string[] | false;
    answer: string[] | false;
    answerFiles: string[] | false;
};

/* ------------------------------------------------------------ Виклики */

export const meApi = {
    get: () => api.get<{ me: Me }>('/web/me').then((r) => r.me),
};

export const lessonsApi = {
    list: () => api.get<{ lessons: Lesson[] }>('/web/lessons').then((r) => r.lessons),
    create: (body: { idStudent: number; idTeacher: number; date: string; time: string; duration: number }) =>
        api.post('/web/lessons', body),
    createTrial: (body: { idStudent: number; idTeacher: number; date: string; time: string; link: string }) =>
        api.post('/web/lessons/trial', body),
    slots: (teacher: number, date: string, duration: number) =>
        api.get<{ slots: string[] }>(
            `/web/lessons/slots?teacher=${teacher}&date=${date}&duration=${duration}`)
            .then((r) => r.slots),
    book: (body: { date: string; time: string; duration: number }) =>
        api.post('/web/lessons/book', body),
    reschedule: (id: string, body: { date: string; time: string; duration?: number }) =>
        api.patch(`/web/lessons/${id}`, body),
    cancel: (id: string) => api.del(`/web/lessons/${id}`),
};

export const clubsApi = {
    list: () => api.get<{ clubs: Club[] }>('/web/clubs').then((r) => r.clubs),
    mine: () => api.get<{ clubs: Club[] }>('/web/clubs/mine').then((r) => r.clubs),
    join: (id: string) => api.post(`/web/clubs/${id}/join`),
    leave: (id: string) => api.del(`/web/clubs/${id}/join`),
    create: (body: Omit<Club, '_id'>) => api.post('/web/clubs', body),
    update: (id: string, key: string, value: string | number) =>
        api.patch(`/web/clubs/${id}`, { key, value }),
    remove: (id: string) => api.del(`/web/clubs/${id}`),
};

export const deTaskApi = {
    mine: () => api.get<{ task: DeTask | null }>('/web/detask/mine').then((r) => r.task),
    issued: () => api.get<{ tasks: DeTask[] }>('/web/detask/issued').then((r) => r.tasks),
    create: (body: { idStudent: number; content: string[] }) => api.post('/web/detask', body),
    answer: (id: string, content: string[]) => api.post(`/web/detask/${id}/answer`, { content }),
    remove: (id: string) => api.del(`/web/detask/${id}`),
};

export type Payment = {
    _id: string;
    idUser: number;
    invoiceId: string;
    amount: number;
    lessons: number;
    packet: string;
    level: string;
    status: 'pending' | 'paid';
    createdAt: string;
    paidAt: string | null;
};

export type PacketOption = {
    key: string;
    name: string;
    lessons: number;
    pricePerLesson: number;
    total: number;
};

export type PacketLevel = { level: string; options: PacketOption[] };

export const paymentsApi = {
    packets: () => api.get<{ levels: PacketLevel[] }>('/web/payments/packets').then((r) => r.levels),
    mine: () => api.get<{ payments: Payment[] }>('/web/payments/mine').then((r) => r.payments),
    invoice: (level: string, packetKey: string) =>
        api.post<{ payUrl: string; invoiceId: string; amount: number; lessons: number }>(
            '/web/payments/invoice', { level, packetKey }),
    check: (invoiceId: string) =>
        api.post<{ paid: boolean }>('/web/payments/check', { invoiceId }),
};

export type SupportRequest = {
    _id: string;
    idUser: number;
    userName?: string | null;
    topic: string;
    status: 'open' | 'closed';
    createdAt: string;
    messages: Array<{ from: number; text: string; at: string }>;
};

export const supportApi = {
    mine: () => api.get<{ requests: SupportRequest[] }>('/web/support/mine').then((r) => r.requests),
    open: () => api.get<{ requests: SupportRequest[] }>('/web/support/open').then((r) => r.requests),
    create: (topic: string, message: string) => api.post('/web/support', { topic, message }),
    reply: (id: string, text: string) => api.post(`/web/support/${id}/message`, { text }),
    close: (id: string) => api.post(`/web/support/${id}/close`),
};

export const notificationsApi = {
    send: (audience: 'all' | 'teachers' | 'students' | 'one', text: string, telegramId?: string) =>
        api.post<{ sent: number; failed: number; total: number }>(
            '/web/notifications', { audience, text, telegramId }),
};

export const meApiExtra = {
    setLevel: (courseLevel: string) => api.patch('/web/me', { courseLevel }),
};

export const usersApi = {
    all: () => api.get<{ user: any[] }>('/web/getallusers').then((r) => r.user),
    teachers: () => api.get<{ user: any[] }>('/web/getallteachers').then((r) => r.user),
    students: (teacherId: number) =>
        api.post<{ users: any[] }>('/web/teachersstudents', { id: teacherId }).then((r) => r.users),
    one: (id: number) => api.get<{ user: any }>(`/web/getuser?id=${id}`).then((r) => r.user),
};
