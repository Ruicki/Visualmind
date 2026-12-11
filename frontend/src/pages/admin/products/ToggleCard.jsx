/**
 * @component ToggleCard
 * @description Interruptor grande con icono, título y explicación (pestaña Marketing).
 * Es un botón con role="switch", así funciona con teclado y lector de pantalla.
 * `icon` es un elemento ya creado, p. ej. <Home size={22} />.
 */
export default function ToggleCard({ icon, title, description, checked, onChange }) {
    return (
        <button
            type="button"
            role="switch"
            aria-checked={checked}
            onClick={() => onChange(!checked)}
            className={`toggle-card${checked ? ' active' : ''}`}
        >
            <span className="toggle-card-top">
                {icon}
                <span className={`toggle-switch${checked ? ' on' : ''}`} aria-hidden="true" />
            </span>
            <span className="toggle-card-title">{title}</span>
            <span className="toggle-card-desc">{description}</span>
        </button>
    );
}
