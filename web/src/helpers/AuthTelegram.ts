import axios from 'axios';
import { API_URL } from '../config';

export type AuthOutcome =
    | { status: 'success'; role: string; name: string }
    | { status: 'not_registered' }
    | { status: 'rejected' }
    | { status: 'rate_limited' }
    | { status: 'network_error' };

/**
 * Міняє id_token від Telegram на нашу сесію.
 *
 * Бекенд сам перевіряє підпис Telegram, шукає користувача за telegram id
 * і лише тоді видає JWT. Тут ми тільки розкладаємо відповідь на випадки,
 * бо кожен з них показується користувачу по-різному.
 */
export default async function authWithTelegram(idToken: string): Promise<AuthOutcome> {
    return exchange('/web/auth/telegram', { idToken });
}

/**
 * Локальний вхід за telegram id, без Telegram.
 *
 * Працює тільки коли бекенд піднято з DEV_AUTH_ENABLED=true, і на сервері
 * цей маршрут не існує взагалі — там запит просто впаде в 404.
 */
export async function authWithDevId(telegramId: string): Promise<AuthOutcome> {
    return exchange('/web/auth/dev', { telegramId });
}

async function exchange(path: string, payload: Record<string, string>): Promise<AuthOutcome> {
    try {
        const response = await axios.post(`${API_URL}${path}`, payload);

        if (response.data?.status === 'success' && response.data?.token) {
            localStorage.setItem('token', response.data.token);

            return {
                status: 'success',
                role: response.data.role,
                name: response.data.name,
            };
        }

        return { status: 'rejected' };
    }
    catch (error) {
        if (axios.isAxiosError(error)) {
            // 403 — Telegram підтвердив особу, але такого користувача немає в боті
            if (error.response?.status === 403) return { status: 'not_registered' };
            if (error.response?.status === 429) return { status: 'rate_limited' };
            if (error.response?.status === 401) return { status: 'rejected' };
        }

        console.error('Помилка входу через Telegram', error);

        return { status: 'network_error' };
    }
}
