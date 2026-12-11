import { useRef, useState } from 'react';
import { Upload, Check, AlertTriangle } from 'lucide-react';
import { getProductImage } from '../../../utils/imageUtils';
import { ACCEPTED_IMAGE_TYPES } from './productForm';

/**
 * @component ImageField
 * @description Foto del producto: clic o arrastrar para elegir, vista previa y aviso si
 * la imagen actual no carga. El archivo elegido se entrega con onFile(file).
 */
export default function ImageField({ label, hint, url, file, onFile }) {
    const inputRef = useRef(null);
    const [dragging, setDragging] = useState(false);
    // Se guarda qué URL falló: al cambiar la foto el aviso desaparece solo
    const [brokenUrl, setBrokenUrl] = useState(null);
    const src = url ? (url.startsWith('data:') ? url : getProductImage(null, url)) : '';

    const pick = (f) => { if (f) onFile(f); };

    return (
        <div className="form-group">
            <span className="label-text">{label}</span>
            <div className="image-field">
                <button
                    type="button"
                    className={`image-drop${dragging ? ' dragging' : ''}`}
                    onClick={() => inputRef.current?.click()}
                    onDragOver={(e) => { e.preventDefault(); setDragging(true); }}
                    onDragLeave={(e) => { e.preventDefault(); setDragging(false); }}
                    onDrop={(e) => { e.preventDefault(); setDragging(false); pick(e.dataTransfer.files?.[0]); }}
                    aria-label={`${label}: elegir archivo`}
                >
                    {src
                        ? <img src={src} alt="" onError={() => setBrokenUrl(url)} />
                        : <span className="image-drop-empty"><Upload size={22} aria-hidden="true" />Arrastra o toca</span>}
                    {dragging && <span className="image-drop-overlay"><Upload size={20} aria-hidden="true" />Suelta aquí</span>}
                </button>
                <input
                    ref={inputRef}
                    type="file"
                    hidden
                    accept={ACCEPTED_IMAGE_TYPES.join(',')}
                    onChange={(e) => { pick(e.target.files?.[0]); e.target.value = ''; }}
                />
                <div className="image-field-info">
                    <span className="image-field-status">
                        {file
                            ? <><Check size={14} aria-hidden="true" /> {file.name}</>
                            : url ? 'Foto actual del producto' : 'Sin foto todavía'}
                    </span>
                    {brokenUrl === url && url && (
                        <span className="admin-form-error"><AlertTriangle size={14} aria-hidden="true" /> Esta imagen no carga; sube otra.</span>
                    )}
                    {hint && <span className="admin-hint">{hint}</span>}
                </div>
            </div>
        </div>
    );
}
