import '../styles/logo.css';

type LogoProps = {
    /** sm — для шапки, md — типовий, lg — для екрана входу */
    size?: 'sm' | 'md' | 'lg';
    /** Показувати дескриптор «школа німецької мови» поруч з вордмарком */
    withDescriptor?: boolean;
    /** Світіння навколо вордмарку — прийом з логотипу */
    glow?: boolean;
};

/**
 * Лого-локап dehto: важкий вордмарк у нижньому регістрі плюс дрібний
 * дескриптор у два рядки праворуч.
 *
 * Неймспейс навмисно `brand`, а не `logo`: у легасі-стилях адмінки вже є
 * клас `.logo` (кругла аватарка), і через єдиний CSS-бандл CRA він перекривав
 * вордмарк.
 *
 * Це набірна реконструкція логотипу, а не оригінальний файл: у репозиторії
 * лежать лише дефолтні іконки Create React App. Коли буде вихідний SVG,
 * його достатньо підставити замість <span class="brand__wordmark">.
 */
export default function Logo({ size = 'md', withDescriptor = true, glow = false }: LogoProps) {
    return (
        <span
            className={`brand brand--${size}${glow ? ' brand--glow' : ''}`}
            translate="no"
            role="img"
            aria-label="dehto — школа німецької мови"
        >
            <span className="brand__wordmark" aria-hidden="true">
                dehto
            </span>

            {withDescriptor && (
                <span className="brand__descriptor" aria-hidden="true">
                    <span>школа</span>
                    <span>німецької мови</span>
                </span>
            )}
        </span>
    );
}
