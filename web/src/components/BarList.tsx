import '../styles/barlist.css';

export type BarDatum = {
    name: string;
    value: number;
};

type BarListProps = {
    title: string;
    data: BarDatum[];
    emptyMessage: string;
    /** Підпис одиниці для скрінрідера, напр. «занять» */
    unit?: string;
};

/**
 * Горизонтальний бар-лист.
 *
 * Пиріг тут був би гіршим вибором навіть з кольором: три-пʼять величин
 * порівнюються довжиною набагато точніше, ніж кутами. А в монохромі пиріг
 * взагалі непридатний — сегменти довелося б розрізняти відтінками сірого.
 * Ідентичність несе підпис поруч зі смугою, тож колір не потрібен зовсім.
 *
 * Розмітка — справжня <table>, тому дані доступні скрінрідеру без окремого
 * «table view»: смуга це лише оформлення комірки.
 */
export default function BarList({ title, data, emptyMessage, unit }: BarListProps) {
    const total = data.reduce((sum, item) => sum + item.value, 0);
    const max = Math.max(...data.map((item) => item.value), 1);

    if (total === 0) {
        return (
            <section className="zone barlist">
                <h2 className="zone__title">{title}</h2>
                <div className="empty">
                    <p className="empty__text">{emptyMessage}</p>
                </div>
            </section>
        );
    }

    return (
        <section className="zone barlist">
            <div className="barlist__head">
                <h2 className="zone__title">{title}</h2>
                <p className="barlist__total num">
                    <span className="visually-hidden">Усього: </span>
                    {total}
                </p>
            </div>

            <table className="barlist__table">
                <caption className="visually-hidden">
                    {title}. Усього {total} {unit ?? ''}
                </caption>
                <thead>
                    <tr>
                        <th scope="col">Категорія</th>
                        <th scope="col">Кількість</th>
                    </tr>
                </thead>
                <tbody>
                    {data.map((item) => {
                        const share = total > 0 ? Math.round((item.value / total) * 100) : 0;

                        return (
                            <tr key={item.name} className="barlist__row">
                                <th scope="row" className="barlist__label">
                                    <span className="truncate">{item.name}</span>
                                </th>
                                <td className="barlist__cell">
                                    <span className="barlist__track" aria-hidden="true">
                                        <span
                                            className="barlist__bar"
                                            style={{ width: `${(item.value / max) * 100}%` }}
                                        />
                                    </span>
                                    <span className="barlist__value num">
                                        {item.value}
                                        <span className="barlist__share">{share}%</span>
                                    </span>
                                </td>
                            </tr>
                        );
                    })}
                </tbody>
            </table>
        </section>
    );
}
