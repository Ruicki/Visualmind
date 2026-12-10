import React from 'react';

/**
 * @component AdminPageHeader
 * @description Cabecera común de las páginas del panel: título, subtítulo y acciones.
 * En pantallas estrechas las acciones bajan debajo del título (ver .admin-page-header).
 * @param {{ title: React.ReactNode, subtitle?: React.ReactNode, icon?: React.ReactNode, children?: React.ReactNode }} props
 */
export default function AdminPageHeader({ title, subtitle, icon, children }) {
    return (
        <div className="admin-page-header">
            <div style={{ minWidth: 0 }}>
                <h2 className="admin-page-title" style={icon ? { display: 'flex', alignItems: 'center', gap: '0.6rem' } : undefined}>
                    {icon}{title}
                </h2>
                {subtitle && <p className="admin-page-subtitle">{subtitle}</p>}
            </div>
            {children && <div className="admin-page-actions">{children}</div>}
        </div>
    );
}
