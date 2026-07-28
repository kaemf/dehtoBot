import { useEffect, useState } from 'react';
import { Me, PacketLevel, Payment, paymentsApi } from '../../api/client';
import { formatMinutes } from '../../helpers/formatDate';
import '../../styles/billing.css';

type BillingProps = {
    me: Me;
    notify: (message: string) => void;
    onBalanceChanged: () => void;
};

const LOCALE = 'uk-UA';

const MONEY = new Intl.NumberFormat(LOCALE, {
    style: 'currency', currency: 'UAH', maximumFractionDigits: 0,
});

const money = (uah: number) => MONEY.format(uah);

/*
 * Велика ціна набирається дисплейним шрифтом із від'ємним трекінгом, і той
 * стискає нерозривний пробіл перед «грн» до ~2px — виходило «2 700грн».
 * Тому суму й валюту розводимо на два елементи: число лишається великим,
 * а одиниця стає окремою міткою з керованим відступом.
 */
const moneyParts = (uah: number) => {
    const parts = MONEY.formatToParts(uah);
    const isUnit = (t: string) => t === 'currency' || t === 'literal';

    return {
        value: parts.filter((p) => !isUnit(p.type)).map((p) => p.value).join('').trim(),
        unit: parts.filter((p) => p.type === 'currency').map((p) => p.value).join(''),
    };
};

/* Рік показуємо тільки якщо платіж не цьогорічний — інакше він з'їдає ширину */
const when = (iso: string) => {
    const d = new Date(iso);
    const sameYear = d.getFullYear() === new Date().getFullYear();

    return new Intl.DateTimeFormat(LOCALE, {
        day: 'numeric', month: 'short', ...(sameYear ? {} : { year: 'numeric' }),
    }).format(d);
};

/**
 * Оплати учня: залишок, купівля пакета, історія.
 *
 * Ціни приходять з бекенда, а не зашиті на клієнті: вони мають збігатися
 * з тим, що бачить той самий учень у боті. Рахунок теж створює сервер —
 * інакше суму можна було б підмінити в запиті.
 */
export default function BillingSection({ me, notify, onBalanceChanged }: BillingProps) {
    const [levels, setLevels] = useState<PacketLevel[] | null>(null);
    const [payments, setPayments] = useState<Payment[] | null>(null);
    const [level, setLevel] = useState<string>('');
    const [buying, setBuying] = useState<string | null>(null);

    const reload = async () => {
        const list = await paymentsApi.mine().catch(() => []);

        setPayments(list);
    };

    useEffect(() => {
        const load = async () => {
            const [lv, pay] = await Promise.all([
                paymentsApi.packets().catch(() => []),
                paymentsApi.mine().catch(() => []),
            ]);

            setLevels(lv);
            setPayments(pay);
            setLevel(lv[0]?.level ?? '');
        };

        load();
    }, []);

    /*
     * Після повернення зі сторінки оплати статус треба перепитати: Monobank
     * не повідомляє нас напряму, а вкладка могла провисіти скільки завгодно.
     */
    useEffect(() => {
        const pending = (payments ?? []).filter((p) => p.status === 'pending');

        if (pending.length === 0) return;

        const onFocus = async () => {
            let changed = false;

            for (const p of pending) {
                const res = await paymentsApi.check(p.invoiceId).catch(() => null);

                if (res?.paid) changed = true;
            }

            if (changed) {
                notify('Оплату зараховано.');
                await reload();
                onBalanceChanged();
            }
        };

        window.addEventListener('focus', onFocus);

        return () => window.removeEventListener('focus', onFocus);
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [payments]);

    const buy = async (packetKey: string) => {
        setBuying(packetKey);

        try {
            const invoice = await paymentsApi.invoice(level, packetKey);

            await reload();
            // Сторінка оплати відкривається в новій вкладці, щоб кабінет лишався
            window.open(invoice.payUrl, '_blank', 'noopener');
            notify('Рахунок створено. Після оплати поверніться сюди.');
        }
        catch (err) {
            notify(err instanceof Error ? `Не вдалося створити рахунок: ${err.message}` : 'Помилка');
        }
        finally {
            setBuying(null);
        }
    };

    const options = levels?.find((l) => l.level === level)?.options ?? [];

    return (
        <div className="billing">
            <div className="metrics">
                <div className="metric">
                    <span className="metric__label">Залишок хвилин</span>
                    <span className="metric__value num">{me.balance}</span>
                    <span className="metric__note">{formatMinutes(me.balance)}</span>
                </div>
                <div className="metric">
                    <span className="metric__label">Оплат усього</span>
                    <span className="metric__value num">
                        {(payments ?? []).filter((p) => p.status === 'paid').length}
                    </span>
                </div>
                <div className="metric">
                    <span className="metric__label">Витрачено</span>
                    <span className="metric__value num">
                        {money((payments ?? []).filter((p) => p.status === 'paid')
                            .reduce((s, p) => s + p.amount, 0))}
                    </span>
                </div>
            </div>

            <div className="billing__cols">
                <section className="zone">
                    <header className="zone__head">
                        <h2 className="zone__title">Придбати пакет</h2>
                    </header>

                    {levels === null ? (
                        <div className="zone__body"><span className="skeleton billing__skeleton" /></div>
                    ) : levels.length === 0 ? (
                        <p className="zone__empty">Пакети недоступні.</p>
                    ) : (
                        <div className="zone__body billing__buy">
                            <label className="field">
                                <span className="field__label">Рівень</span>
                                <select className="input" value={level}
                                    onChange={(e) => setLevel(e.target.value)}>
                                    {levels.map((l) => (
                                        <option key={l.level} value={l.level}>{l.level}</option>
                                    ))}
                                </select>
                            </label>

                            <ul className="packets">
                                {options.map((o) => (
                                    <li className="packet" key={o.key}>
                                        <div className="packet__info">
                                            <span className="packet__name">{o.name}</span>
                                            <span className="packet__meta">
                                                {o.lessons} занять · {money(o.pricePerLesson)} за заняття
                                            </span>
                                        </div>
                                        <span className="packet__total num">
                                            {moneyParts(o.total).value}
                                            <span className="packet__unit">{moneyParts(o.total).unit}</span>
                                        </span>
                                        <button
                                            className="btn btn--primary btn--sm"
                                            type="button"
                                            disabled={buying !== null}
                                            onClick={() => buy(o.key)}
                                        >
                                            {buying === o.key && <span className="btn__spinner" aria-hidden="true" />}
                                            Оплатити
                                        </button>
                                    </li>
                                ))}
                            </ul>

                            <p className="field__hint">
                                Оплата відкриється в новій вкладці. Заняття нараховуються
                                автоматично, щойно банк підтвердить платіж.
                            </p>
                        </div>
                    )}
                </section>

                <section className="zone">
                    <header className="zone__head">
                        <h2 className="zone__title">Історія платежів</h2>
                        <span className="zone__meta num">{payments?.length ?? 0}</span>
                    </header>

                    {payments === null ? (
                        <div className="zone__body"><span className="skeleton billing__skeleton" /></div>
                    ) : payments.length === 0 ? (
                        <p className="zone__empty">Платежів ще не було.</p>
                    ) : (
                        <ul className="history">
                            {payments.map((p) => (
                                <li className="history__row" key={p._id}>
                                    <span className="history__when">{when(p.createdAt)}</span>
                                    <span className="history__what truncate">
                                        {p.packet} · {p.lessons} занять
                                    </span>
                                    <span className="history__sum num">{money(p.amount)}</span>
                                    <span className={`tag${p.status === 'paid' ? ' tag--solid' : ''}`}>
                                        {p.status === 'paid' ? 'Оплачено' : 'Очікує'}
                                    </span>
                                </li>
                            ))}
                        </ul>
                    )}
                </section>
            </div>
        </div>
    );
}
