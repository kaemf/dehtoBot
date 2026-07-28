/*
 * Демо-дані для статичної збірки.
 *
 * Обсяг навмисно реалістичний: два десятки людей, місяць занять, кілька
 * клубів. На трьох записах будь-який інтерфейс виглядає порожнім, і вітрина
 * показувала б не продукт, а заготовку.
 *
 * Дати рахуються від дня відкриття, а не зашиті: інакше через тиждень усе
 * в демо стало б минулим і розклад був би порожній.
 */

export type DemoUser = {
    id: number;
    name: string;
    role: 'admin' | 'developer' | 'teacher' | 'student' | 'guest';
    username: string;
    number: string;
    individual_count?: number;
    teacher?: number;
    registered_students?: number[];
    trial_students?: number[];
    detask?: string;
    set_detasks?: string[];
    system_role?: string;
    miro_link?: string;
};

export type DemoLesson = {
    _id: string;
    idStudent: number;
    idTeacher: number;
    type: 'classic' | 'trial';
    date: string;
    time: string;
    duration?: number;
    zoom_link?: string;
};

export type DemoClub = {
    _id: string;
    title: string;
    teacher: string;
    teacher_id: number;
    date: string;
    time: string;
    count: number;
    link: string;
};

export type DemoTask = {
    _id: string;
    idTeacher: number;
    idStudent: number;
    content: string[] | false;
    files: string[] | false;
    answer: string[] | false;
    answerFiles: string[] | false;
};

/** Формат дати в системі — YYYY.MM.DD через крапки, як у боті */
function shift(days: number): string {
    const d = new Date();

    d.setDate(d.getDate() + days);

    const p = (n: number) => String(n).padStart(2, '0');

    return `${d.getFullYear()}.${p(d.getMonth() + 1)}.${p(d.getDate())}`;
}

const TEACHERS: DemoUser[] = [
    { id: 501, name: 'Олена Кравчук', role: 'teacher', username: 'olena_k', number: '+380671112233',
      registered_students: [701, 702, 703, 704], trial_students: [710] },
    { id: 502, name: 'Дмитро Гнатюк', role: 'teacher', username: 'dmytro_h', number: '+380671112244',
      registered_students: [705, 706, 707], trial_students: [711, 712] },
    { id: 503, name: 'Софія Мельник', role: 'teacher', username: 'sofia_m', number: '+380671112255',
      registered_students: [708, 709] },
];

const STUDENTS: DemoUser[] = [
    { id: 701, name: 'Андрій Бондаренко', role: 'student', username: 'andrii_b', number: '+380631000001', individual_count: 480, teacher: 501 },
    { id: 702, name: 'Марія Ткаченко', role: 'student', username: 'maria_t', number: '+380631000002', individual_count: 240, teacher: 501 },
    { id: 703, name: 'Ігор Савченко', role: 'student', username: 'ihor_s', number: '+380631000003', individual_count: 90, teacher: 501 },
    { id: 704, name: 'Юлія Романюк', role: 'student', username: 'yulia_r', number: '+380631000004', individual_count: 600, teacher: 501 },
    { id: 705, name: 'Олексій Шевчук', role: 'student', username: 'oleksii_sh', number: '+380631000005', individual_count: 120, teacher: 502 },
    { id: 706, name: 'Катерина Лисенко', role: 'student', username: 'kateryna_l', number: '+380631000006', individual_count: 360, teacher: 502 },
    { id: 707, name: 'Назар Поліщук', role: 'student', username: 'nazar_p', number: '+380631000007', individual_count: 30, teacher: 502 },
    { id: 708, name: 'Вікторія Гриценко', role: 'student', username: 'viktoria_h', number: '+380631000008', individual_count: 270, teacher: 503 },
    { id: 709, name: 'Тарас Мороз', role: 'student', username: 'taras_m', number: '+380631000009', individual_count: 150, teacher: 503 },
];

const GUESTS: DemoUser[] = [
    { id: 710, name: 'Олег Дяченко', role: 'guest', username: 'oleh_d', number: '+380931000010' },
    { id: 711, name: 'Анна Пилипенко', role: 'guest', username: 'anna_p', number: '+380931000011' },
    { id: 712, name: 'Роман Куценко', role: 'guest', username: 'roman_k', number: '+380931000012' },
    { id: 713, name: 'Ліна Захарчук', role: 'guest', username: 'lina_z', number: '+380931000013' },
];

const STAFF: DemoUser[] = [
    { id: 100, name: 'Марта Ковалевська', role: 'admin', username: 'marta_k', number: '+380501234567' },
    { id: 101, name: 'Ірина Козак', role: 'admin', username: 'iryna_k', number: '+380501234568' },
    { id: 102, name: 'Павло Остапчук', role: 'student', username: 'pavlo_o', number: '+380501234569',
      system_role: 'worker', individual_count: 0 },
];

export const DEMO_USERS: DemoUser[] = [...STAFF, ...TEACHERS, ...STUDENTS, ...GUESTS];

/** Хто входить під якою роллю на екрані вибору */
export const DEMO_IDENTITIES = {
    admin: 100,
    teacher: 501,
    student: 701,
} as const;

export type DemoRole = keyof typeof DEMO_IDENTITIES;

const LINK = 'https://meet.example.com/';

export const DEMO_LESSONS: DemoLesson[] = [
    // Тиждень назад — історія, показує приглушені рядки
    { _id: 'l01', idStudent: 701, idTeacher: 501, type: 'classic', date: shift(-6), time: '10:00', duration: 60, zoom_link: LINK + 'a1' },
    { _id: 'l02', idStudent: 705, idTeacher: 502, type: 'classic', date: shift(-4), time: '17:30', duration: 90, zoom_link: LINK + 'a2' },
    { _id: 'l03', idStudent: 708, idTeacher: 503, type: 'trial', date: shift(-2), time: '12:00', zoom_link: LINK + 'a3' },

    // Найближчі дні
    { _id: 'l04', idStudent: 701, idTeacher: 501, type: 'classic', date: shift(0), time: '09:00', duration: 60, zoom_link: LINK + 'b1' },
    { _id: 'l05', idStudent: 702, idTeacher: 501, type: 'classic', date: shift(0), time: '11:00', duration: 90, zoom_link: LINK + 'b2' },
    { _id: 'l06', idStudent: 706, idTeacher: 502, type: 'classic', date: shift(0), time: '14:00', duration: 60, zoom_link: LINK + 'b3' },
    { _id: 'l07', idStudent: 709, idTeacher: 503, type: 'classic', date: shift(1), time: '10:30', duration: 30, zoom_link: LINK + 'b4' },
    { _id: 'l08', idStudent: 703, idTeacher: 501, type: 'classic', date: shift(1), time: '13:00', duration: 60, zoom_link: LINK + 'b5' },
    { _id: 'l09', idStudent: 710, idTeacher: 501, type: 'trial', date: shift(1), time: '16:00', zoom_link: LINK + 'b6' },
    { _id: 'l10', idStudent: 704, idTeacher: 501, type: 'classic', date: shift(2), time: '09:30', duration: 90, zoom_link: LINK + 'c1' },
    { _id: 'l11', idStudent: 707, idTeacher: 502, type: 'classic', date: shift(2), time: '12:00', duration: 60, zoom_link: LINK + 'c2' },
    { _id: 'l12', idStudent: 711, idTeacher: 502, type: 'trial', date: shift(2), time: '15:00', zoom_link: LINK + 'c3' },
    { _id: 'l13', idStudent: 708, idTeacher: 503, type: 'classic', date: shift(3), time: '11:00', duration: 60, zoom_link: LINK + 'c4' },
    { _id: 'l14', idStudent: 702, idTeacher: 501, type: 'classic', date: shift(3), time: '14:30', duration: 60, zoom_link: LINK + 'c5' },
    { _id: 'l15', idStudent: 705, idTeacher: 502, type: 'classic', date: shift(4), time: '10:00', duration: 90, zoom_link: LINK + 'd1' },
    { _id: 'l16', idStudent: 701, idTeacher: 501, type: 'classic', date: shift(4), time: '17:00', duration: 60, zoom_link: LINK + 'd2' },
    { _id: 'l17', idStudent: 712, idTeacher: 502, type: 'trial', date: shift(5), time: '13:30', zoom_link: LINK + 'd3' },
    { _id: 'l18', idStudent: 709, idTeacher: 503, type: 'classic', date: shift(5), time: '16:30', duration: 60, zoom_link: LINK + 'd4' },
    { _id: 'l19', idStudent: 706, idTeacher: 502, type: 'classic', date: shift(6), time: '09:00', duration: 30, zoom_link: LINK + 'e1' },
    { _id: 'l20', idStudent: 704, idTeacher: 501, type: 'classic', date: shift(7), time: '11:30', duration: 90, zoom_link: LINK + 'e2' },
    { _id: 'l21', idStudent: 703, idTeacher: 501, type: 'classic', date: shift(8), time: '15:00', duration: 60, zoom_link: LINK + 'e3' },
    { _id: 'l22', idStudent: 707, idTeacher: 502, type: 'classic', date: shift(9), time: '10:00', duration: 60, zoom_link: LINK + 'e4' },
];

export const DEMO_CLUBS: DemoClub[] = [
    { _id: 'c01', title: 'Konversation A2 — Alltag', teacher: 'Олена Кравчук', teacher_id: 501,
      date: shift(1), time: '18:00', count: 6, link: LINK + 'club-a2' },
    { _id: 'c02', title: 'Konversation B1 — Arbeit', teacher: 'Дмитро Гнатюк', teacher_id: 502,
      date: shift(3), time: '19:00', count: 8, link: LINK + 'club-b1' },
    { _id: 'c03', title: 'Grammatik-Werkstatt', teacher: 'Софія Мельник', teacher_id: 503,
      date: shift(4), time: '17:30', count: 10, link: LINK + 'club-gram' },
    { _id: 'c04', title: 'Filmabend — Deutsch', teacher: 'Олена Кравчук', teacher_id: 501,
      date: shift(6), time: '20:00', count: 12, link: LINK + 'club-film' },
    { _id: 'c05', title: 'Konversation B2 — Debatte', teacher: 'Дмитро Гнатюк', teacher_id: 502,
      date: shift(8), time: '19:30', count: 6, link: LINK + 'club-b2' },
    { _id: 'c06', title: 'Prüfungsvorbereitung', teacher: 'Софія Мельник', teacher_id: 503,
      date: shift(11), time: '18:30', count: 8, link: LINK + 'club-pruf' },
];

export const DEMO_TASKS: DemoTask[] = [
    { _id: 't01', idTeacher: 501, idStudent: 701,
      content: ['Опрацювати Perfekt: вправи 4–7 на сторінці 82. Виписати десять дієслів із неправильною формою партиципа.'],
      files: false, answer: false, answerFiles: false },
    { _id: 't02', idTeacher: 501, idStudent: 702,
      content: ['Скласти діалог у булочній на 12 реплік. Використати щонайменше пʼять слів із теми Lebensmittel.'],
      files: false,
      answer: ['Готово, надсилаю текст діалогу. Використала Brötchen, Semmel, Teig, Kruste, belegen.'],
      answerFiles: false },
    { _id: 't03', idTeacher: 502, idStudent: 705,
      content: ['Прослухати подкаст Langsam gesprochene Nachrichten і виписати незнайомі слова.'],
      files: false, answer: false, answerFiles: false },
    { _id: 't04', idTeacher: 503, idStudent: 708,
      content: ['Написати лист-скаргу до готелю. Обсяг 120–150 слів, формальний регістр.'],
      files: false,
      answer: ['Sehr geehrte Damen und Herren, ich schreibe Ihnen bezüglich meines Aufenthalts…'],
      answerFiles: false },
];

/* Звʼязки завдань із користувачами */
DEMO_USERS.forEach((u) => {
    const own = DEMO_TASKS.find((t) => t.idStudent === u.id);

    if (own) u.detask = own._id;

    const issued = DEMO_TASKS.filter((t) => t.idTeacher === u.id).map((t) => t._id);

    if (issued.length) u.set_detasks = issued;
});

export type DemoPayment = {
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

function daysAgo(n: number): string {
    const d = new Date();

    d.setDate(d.getDate() - n);

    return d.toISOString();
}

/* Історія оплат учня, під яким входять у демо */
export const DEMO_PAYMENTS: DemoPayment[] = [
    { _id: 'p01', idUser: 701, invoiceId: 'inv-701-3', amount: 9480, lessons: 24, packet: 'Вигідний',
      level: 'Рівень В1-В2', status: 'paid', createdAt: daysAgo(96), paidAt: daysAgo(96) },
    { _id: 'p02', idUser: 701, invoiceId: 'inv-701-2', amount: 5040, lessons: 12, packet: 'Популярний',
      level: 'Рівень А1-А2', status: 'paid', createdAt: daysAgo(48), paidAt: daysAgo(48) },
    { _id: 'p03', idUser: 701, invoiceId: 'inv-701-1', amount: 2700, lessons: 6, packet: 'Мінімальний',
      level: 'Рівень А1-А2', status: 'paid', createdAt: daysAgo(12), paidAt: daysAgo(12) },
    { _id: 'p04', idUser: 705, invoiceId: 'inv-705-1', amount: 3300, lessons: 6, packet: 'Мінімальний',
      level: 'Рівень В1-В2', status: 'paid', createdAt: daysAgo(30), paidAt: daysAgo(30) },
];

/* Каталог пакетів — ті самі числа, що в data/course/packets на бекенді */
export const DEMO_PACKETS = [
    { level: 'Рівень А1-А2', options: [
        { key: 'min', name: 'Мінімальний', lessons: 6, pricePerLesson: 450, total: 2700 },
        { key: 'pop', name: 'Популярний', lessons: 12, pricePerLesson: 420, total: 5040 },
        { key: 'best', name: 'Вигідний', lessons: 24, pricePerLesson: 395, total: 9480 },
    ] },
    { level: 'Рівень В1-В2', options: [
        { key: 'min', name: 'Мінімальний', lessons: 6, pricePerLesson: 550, total: 3300 },
        { key: 'pop', name: 'Популярний', lessons: 12, pricePerLesson: 520, total: 6240 },
        { key: 'best', name: 'Вигідний', lessons: 24, pricePerLesson: 495, total: 11880 },
    ] },
    { level: 'Рівень С1-С2', options: [
        { key: 'min', name: 'Мінімальний', lessons: 6, pricePerLesson: 650, total: 3900 },
        { key: 'pop', name: 'Популярний', lessons: 12, pricePerLesson: 620, total: 7440 },
        { key: 'best', name: 'Вигідний', lessons: 24, pricePerLesson: 595, total: 14280 },
    ] },
];

export type DemoSupport = {
    _id: string;
    idUser: number;
    userName?: string | null;
    topic: string;
    status: 'open' | 'closed';
    createdAt: string;
    messages: Array<{ from: number; text: string; at: string }>;
};

export const DEMO_SUPPORT: DemoSupport[] = [
    { _id: 's01', idUser: 701, topic: 'Оплата й баланс', status: 'open',
      createdAt: new Date(Date.now() - 864e5).toISOString(),
      messages: [
        { from: 701, text: 'Доброго дня! Оплатив пакет учора, але хвилини не зарахувались.', at: new Date(Date.now() - 864e5).toISOString() },
        { from: 102, text: 'Вітаємо! Перевірили — платіж пройшов, хвилини вже на балансі.', at: new Date(Date.now() - 82e6).toISOString() },
      ] },
    { _id: 's02', idUser: 706, topic: 'Питання щодо занять', status: 'open',
      createdAt: new Date(Date.now() - 36e5).toISOString(),
      messages: [
        { from: 706, text: 'Чи можна перенести заняття на наступний тиждень?', at: new Date(Date.now() - 36e5).toISOString() },
      ] },
];

export const DEMO_SUPPORT_CHANNELS = 2;
