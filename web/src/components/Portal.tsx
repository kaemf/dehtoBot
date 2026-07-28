import { ReactNode, useEffect, useState } from 'react';
import { createPortal } from 'react-dom';

/**
 * Виносить вміст у кінець <body>.
 *
 * Навіщо: position: fixed рахується від в'юпорта лише доти, доки жоден предок
 * не має transform, filter або backdrop-filter. Будь-який з них створює новий
 * containing block, і «фіксований» оверлей раптом прив'язується до нього.
 *
 * Саме це й сталося: анімація появи розділу має transform у кейфреймах, тому
 * діалог усередині неї обрізався по висоті контейнера замість екрана.
 * Портал прибирає цю залежність назавжди — де б не лежав виклик у дереві.
 */
export default function Portal({ children }: { children: ReactNode }) {
    const [host, setHost] = useState<HTMLElement | null>(null);

    useEffect(() => {
        const el = document.createElement('div');

        el.dataset.portal = '';
        document.body.appendChild(el);
        setHost(el);

        return () => {
            document.body.removeChild(el);
        };
    }, []);

    if (!host) return null;

    return createPortal(children, host);
}
