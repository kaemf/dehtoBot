import { createHmac, timingSafeEqual } from "crypto";
import { createRemoteJWKSet, jwtVerify } from "jose";
import dotenv from "dotenv";

dotenv.config();

/*
 * Перевірка того, що користувач справді той, за кого себе видає в Telegram.
 *
 * Механізмів два, і моделі довіри в них РІЗНІ:
 *
 *   1. OAuth-віджет (браузер) — Telegram підписує id_token своїм приватним
 *      ключем, ми перевіряємо підпис публічним ключем з JWKS. Токен бота
 *      в перевірці не бере участі, тож його витік підробити вхід не дозволяє.
 *
 *   2. Mini App (всередині Telegram) — HMAC, де ключ виводиться з токена бота.
 *      Тут витік токена = повний обхід автентифікації: знаючи токен, можна
 *      згенерувати валідний initData з будь-яким telegram id. Вмикати цей шлях
 *      можна лише після ротації токенів, які лежать в історії git.
 *
 * Обидва шляхи повертають одне й те саме — telegram id. Далі роль вирішує
 * база, а не Telegram.
 */

export type TelegramIdentity = {
    id: number;
    name?: string;
    username?: string;
    photoUrl?: string;
};

const TELEGRAM_ISSUER = 'https://oauth.telegram.org';
const TELEGRAM_JWKS_URL = new URL('https://oauth.telegram.org/.well-known/jwks.json');

// createRemoteJWKSet сам кешує ключі й перезавантажує їх при ротації —
// створюємо один раз на процес, а не на запит.
const jwks = createRemoteJWKSet(TELEGRAM_JWKS_URL);

/**
 * OAuth-віджет: перевіряє підпис id_token, видавця, аудиторію та строк дії.
 *
 * jwtVerify робить усі чотири перевірки сам і кидає помилку, якщо будь-яка
 * не пройшла — власноруч звіряти exp чи iss не треба й не варто.
 */
export async function verifyTelegramIdToken(idToken: string): Promise<TelegramIdentity> {
    const clientId = process.env.TELEGRAM_CLIENT_ID;

    if (!clientId) throw new Error('TELEGRAM_CLIENT_ID не задано — дивіться .env.example');

    const { payload } = await jwtVerify(idToken, jwks, {
        issuer: TELEGRAM_ISSUER,
        audience: clientId,
    });

    // За документацією telegram id приходить у `sub` (обов'язковий для openid)
    // і дублюється в `id` зі scope profile. Беремо перше, що є числом.
    const rawId = payload.sub ?? (payload as Record<string, unknown>).id;
    const id = typeof rawId === 'string' ? parseInt(rawId, 10) : Number(rawId);

    if (!Number.isFinite(id)) throw new Error('В id_token немає придатного telegram id');

    const claims = payload as Record<string, unknown>;

    return {
        id,
        name: typeof claims.name === 'string' ? claims.name : undefined,
        username: typeof claims.preferred_username === 'string' ? claims.preferred_username : undefined,
        photoUrl: typeof claims.picture === 'string' ? claims.picture : undefined,
    };
}

/**
 * Mini App: HMAC-перевірка initData.
 *
 * Ключ — HMAC_SHA256(bot_token, "WebAppData"), далі підписується
 * data_check_string: усі поля крім hash, відсортовані за іменем,
 * у форматі key=value через \n.
 *
 * Поки не під'єднано до жодного маршруту: вмикати тільки після ротації
 * токенів бота (див. коментар зверху).
 */
export function verifyTelegramInitData(initData: string, maxAgeSeconds = 86400): TelegramIdentity {
    const botToken = process.env.MAIN;

    if (!botToken) throw new Error('MAIN (токен бота) не задано');

    const params = new URLSearchParams(initData);
    const hash = params.get('hash');

    if (!hash) throw new Error('В initData немає hash');

    params.delete('hash');

    const dataCheckString = [...params.entries()]
        .sort(([a], [b]) => a.localeCompare(b))
        .map(([key, value]) => `${key}=${value}`)
        .join('\n');

    const secretKey = createHmac('sha256', 'WebAppData').update(botToken).digest();
    const expected = createHmac('sha256', secretKey).update(dataCheckString).digest();
    const received = Buffer.from(hash, 'hex');

    // timingSafeEqual падає на різній довжині, тому довжину звіряємо окремо
    if (received.length !== expected.length || !timingSafeEqual(received, expected)) {
        throw new Error('Підпис initData не збігається');
    }

    const authDate = parseInt(params.get('auth_date') ?? '', 10);

    if (!Number.isFinite(authDate)) throw new Error('В initData немає auth_date');

    // Захист від повторного використання перехопленого initData
    if (Math.floor(Date.now() / 1000) - authDate > maxAgeSeconds) {
        throw new Error('initData застарів');
    }

    const rawUser = params.get('user');

    if (!rawUser) throw new Error('В initData немає user');

    const user = JSON.parse(rawUser);
    const id = Number(user?.id);

    if (!Number.isFinite(id)) throw new Error('В initData немає придатного telegram id');

    return {
        id,
        name: [user.first_name, user.last_name].filter(Boolean).join(' ') || undefined,
        username: typeof user.username === 'string' ? user.username : undefined,
        photoUrl: typeof user.photo_url === 'string' ? user.photo_url : undefined,
    };
}
