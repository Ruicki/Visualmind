import { useParams, Link } from 'react-router-dom';
import { useLanguage } from '../context/LanguageContext';
import { ArrowLeft } from 'lucide-react';

/**
 * @component InfoPage
 * @description Página versátil para contenido legal e informativo.
 * Se utiliza para renderizar Términos de Servicio, Políticas de Privacidad, 
 * Guías de Tallas y Preguntas Frecuentes.
 */
export default function InfoPage() {
    const { page } = useParams();
    const { t } = useLanguage();

    const getPageData = () => {
        switch (page) {
            case 'shipping':
                return {
                    title: t('info.shipping_title'),
                    body: t('info.shipping_body')
                };
            case 'returns':
                return {
                    title: t('info.returns_title'),
                    body: t('info.returns_body')
                };
            case 'privacy':
                return {
                    title: t('info.privacy_title'),
                    body: t('info.privacy_body')
                };
            case 'terms':
                return {
                    title: t('info.terms_title'),
                    body: t('info.terms_body')
                };
            case 'faq':
                return {
                    title: t('info.faq_title'),
                    body: t('info.faq_body')
                };
            default:
                return {
                    title: t('info.not_found'),
                    body: `<p>${t('info.not_found_body')}</p>`
                };
        }
    };

    const data = getPageData();

    return (
        <div style={{ paddingTop: 'var(--page-top)', paddingBottom: '100px', minHeight: '100vh', background: 'var(--bg-primary)', color: 'var(--text-primary)' }}>
            <div className="container" style={{ maxWidth: '800px' }}>
                <Link to="/" style={{ display: 'inline-flex', alignItems: 'center', gap: '0.5rem', color: 'var(--text-secondary)', marginBottom: '3rem', textDecoration: 'none' }}>
                    <ArrowLeft size={20} /> {t('info.back')}
                </Link>

                <h1 style={{ fontSize: '3rem', fontWeight: '900', marginBottom: '3rem' }}>{data.title}</h1>

                <div
                    dangerouslySetInnerHTML={{ __html: data.body }}
                    style={{ lineHeight: '1.8', fontSize: '1.1rem', color: 'var(--text-secondary)' }}
                />
            </div>
        </div>
    );
}
