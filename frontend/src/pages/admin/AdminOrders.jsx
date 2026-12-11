import React, { useState, useEffect } from 'react';
import api from '../../api/axiosConfig';
import { Eye, Loader, MessageCircle } from 'lucide-react';
import { useLanguage } from '../../context/LanguageContext';
import { ORDER_STATUSES, ORDER_TRANSITIONS, getPaymentMethod } from '../../config/storeConfig';
import { formatMoney } from '../../utils/pricing';
import { downloadFromApi } from '../../api/download';
import { getProductImage, assetUrl } from '../../utils/imageUtils';
import AdminPageHeader from './AdminPageHeader';

/** Los pedidos antiguos pueden traer items/shipping como string JSON. */
const parseJson = (value, fallback) => {
    if (value == null) return fallback;
    if (typeof value !== 'string') return value;
    try { return JSON.parse(value); } catch { return fallback; }
};

const money = formatMoney;

/**
 * @component AdminOrders
 * @description Gestor de pedidos y cumplimiento (fulfillment).
 * Flujo con pago manual: Pendiente de pago → Pagado → Enviado → Entregado (o Cancelado).
 * Al cancelar, el servidor devuelve el stock automáticamente.
 */
export default function AdminOrders() {
    const { t } = useLanguage();
    const [orders, setOrders] = useState([]);
    const [loading, setLoading] = useState(true);
    const [selectedOrder, setSelectedOrder] = useState(null);
    const [filter, setFilter] = useState('all');
    const [error, setError] = useState(null);
    const [events, setEvents] = useState([]);
    const today = new Date().toISOString().slice(0, 10);
    const [range, setRange] = useState({ from: `${today.slice(0, 7)}-01`, to: today });
    const [exporting, setExporting] = useState(false);

    // Historial del pedido abierto (se recarga al cambiar de estado)
    useEffect(() => {
        if (!selectedOrder?.id) return;
        let cancelled = false;
        api.get(`/orders/${selectedOrder.id}/events`)
            .then(({ data }) => { if (!cancelled) setEvents(data); })
            .catch(() => { if (!cancelled) setEvents([]); });
        return () => { cancelled = true; };
    }, [selectedOrder?.id, selectedOrder?.status]);

    const exportSales = async () => {
        setExporting(true);
        setError(null);
        try {
            await downloadFromApi('/admin/reports/sales.csv', `ventas-${range.from}-a-${range.to}.csv`, range);
        } catch {
            setError('No se pudo exportar. Revisa las fechas e inténtalo de nuevo.');
        } finally {
            setExporting(false);
        }
    };

    useEffect(() => {
        fetchOrders();
    }, []);

    /**
     * @function fetchOrders
     * @description Obtiene la lista completa de pedidos desde la API.
     */
    const fetchOrders = async () => {
        try {
            setLoading(true);
            const response = await api.get('/orders/all');
            setOrders(response.data);
        } catch (err) {
            console.error("Error al obtener órdenes:", err);
            setError('No se pudieron cargar los pedidos.');
        } finally {
            setLoading(false);
        }
    };

    /**
     * Actualiza el estado de un pedido en la base de datos.
     * Pide confirmación al cancelar porque la acción no se puede deshacer.
     */
    const updateStatus = async (orderId, newStatus) => {
        if (newStatus === 'cancelled' && !window.confirm('¿Cancelar este pedido? El stock se devolverá y no se podrá reabrir.')) {
            return;
        }
        setError(null);
        try {
            const { data } = await api.put(`/orders/${orderId}/status`, { status: newStatus });
            setOrders(prev => prev.map(o => o.id === orderId ? { ...o, status: data.status } : o));
            setSelectedOrder(prev => prev && prev.id === orderId ? { ...prev, status: data.status } : prev);
        } catch (err) {
            console.error("Error al actualizar estado:", err);
            setError(err.response?.data?.message || 'No se pudo actualizar el estado.');
        }
    };

    const visibleOrders = filter === 'all' ? orders : orders.filter(o => o.status === filter);
    const countBy = (status) => orders.filter(o => o.status === status).length;

    const renderStatusSelect = (order) => {
        const status = ORDER_STATUSES[order.status] || { color: 'var(--text-primary)' };
        const next = ORDER_TRANSITIONS[order.status] || [];
        const options = [order.status, ...next];
        const locked = next.length === 0;
        return (
            <select
                value={order.status}
                disabled={locked}
                title={locked ? 'Este pedido ya está cerrado' : 'Cambiar estado'}
                onChange={(e) => updateStatus(order.id, e.target.value)}
                aria-label="Estado del pedido"
                className="order-status-select"
                style={{ color: status.color, borderColor: status.color }}
            >
                {options.map((value) => (
                    <option key={value} value={value}>{ORDER_STATUSES[value]?.label || value}</option>
                ))}
            </select>
        );
    };

    const detail = selectedOrder && {
        items: parseJson(selectedOrder.items, []),
        shipping: parseJson(selectedOrder.shipping_details, {}),
        payment: getPaymentMethod(selectedOrder.payment_method),
    };
    const phoneDigits = detail?.shipping?.phone ? String(detail.shipping.phone).replace(/[^\d]/g, '') : '';
    // Números locales de Panamá (8 dígitos) → prefijo 507 para WhatsApp
    const waPhone = phoneDigits.length === 8 ? `507${phoneDigits}` : phoneDigits;

    const orderCode = (order) => `#${order.id.slice(0, 8).toUpperCase()}`;
    const orderDate = (order) => new Date(order.created_at).toLocaleDateString();
    const filters = [['all', `Todos (${orders.length})`], ...Object.entries(ORDER_STATUSES).map(([k, v]) => [k, `${v.label} (${countBy(k)})`])];

    return (
        <div>
            <AdminPageHeader
                title={t('admin.orders', 'Pedidos')}
                subtitle="Cobro manual: pendiente → pagado → enviado → entregado."
            >
                {/* Exportar ventas cobradas para llevar la contabilidad */}
                <div className="admin-export">
                    <label>Desde
                        <input type="date" value={range.from} max={range.to} onChange={e => setRange(r => ({ ...r, from: e.target.value }))} />
                    </label>
                    <label>Hasta
                        <input type="date" value={range.to} min={range.from} onChange={e => setRange(r => ({ ...r, to: e.target.value }))} />
                    </label>
                    <button type="button" onClick={exportSales} disabled={exporting} className="btn-primary">
                        {exporting ? 'Exportando…' : 'Exportar ventas (CSV)'}
                    </button>
                </div>
            </AdminPageHeader>

            {/* Filtros por estado */}
            <div className="admin-chips" role="group" aria-label="Filtrar por estado">
                {filters.map(([value, label]) => (
                    <button
                        key={value}
                        type="button"
                        aria-pressed={filter === value}
                        onClick={() => setFilter(value)}
                        className={`admin-chip${filter === value ? ' active' : ''}`}
                    >
                        {label}
                    </button>
                ))}
            </div>

            {error && <p role="alert" className="admin-form-error admin-form-error-box">{error}</p>}

            <div className="admin-card admin-card-flush">
                {loading ? (
                    <div className="admin-empty"><Loader className="spin" /></div>
                ) : visibleOrders.length === 0 ? (
                    <div className="admin-empty">
                        No hay pedidos {filter !== 'all' ? 'con este estado' : 'registrados'}.
                    </div>
                ) : (
                    <>
                        <div className="admin-table-wrap admin-desktop-only">
                            <table className="admin-table">
                                <thead>
                                    <tr>
                                        <th>{t('admin.table_id', 'ID')}</th>
                                        <th>{t('admin.table_customer', 'Cliente')}</th>
                                        <th>{t('admin.table_date', 'Fecha')}</th>
                                        <th>Pago</th>
                                        <th>{t('admin.table_total', 'Total')}</th>
                                        <th>{t('admin.table_status', 'Estado')}</th>
                                        <th className="admin-th-right">{t('admin.table_action', 'Acción')}</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {visibleOrders.map(order => {
                                        const shipping = parseJson(order.shipping_details, {});
                                        return (
                                            <tr key={order.id} className="table-row-hover">
                                                <td className="order-code">{orderCode(order)}</td>
                                                <td>
                                                    <div>{shipping.name || order.user_email}</div>
                                                    <div className="admin-muted admin-small">{shipping.phone || order.user_email}</div>
                                                </td>
                                                <td className="admin-muted admin-nowrap">{orderDate(order)}</td>
                                                <td className="admin-small">{getPaymentMethod(order.payment_method)?.label || '—'}</td>
                                                <td className="admin-nowrap"><strong>{money(order.total)}</strong></td>
                                                <td>{renderStatusSelect(order)}</td>
                                                <td className="admin-th-right">
                                                    <button type="button" onClick={() => setSelectedOrder(order)} aria-label={`Ver pedido ${orderCode(order)}`} className="order-view-btn">
                                                        <Eye size={16} />
                                                    </button>
                                                </td>
                                            </tr>
                                        );
                                    })}
                                </tbody>
                            </table>
                        </div>

                        <ul className="admin-mobile-cards">
                            {visibleOrders.map(order => {
                                const shipping = parseJson(order.shipping_details, {});
                                return (
                                    <li key={order.id} className="admin-mobile-card">
                                        <div className="admin-mobile-card-body">
                                            <span className="admin-mobile-card-row">
                                                <span className="order-code">{orderCode(order)}</span>
                                                <span className="admin-muted">{orderDate(order)}</span>
                                            </span>
                                            <strong className="admin-mobile-card-title">{shipping.name || order.user_email}</strong>
                                            <span className="admin-muted">{shipping.phone || order.user_email}</span>
                                            <span className="admin-mobile-card-row">
                                                <strong>{money(order.total)}</strong>
                                                <span className="admin-muted">{getPaymentMethod(order.payment_method)?.label || '—'}</span>
                                            </span>
                                            <span className="admin-mobile-card-row">{renderStatusSelect(order)}</span>
                                        </div>
                                        <button type="button" onClick={() => setSelectedOrder(order)} aria-label={`Ver pedido ${orderCode(order)}`} className="order-view-btn">
                                            <Eye size={16} />
                                        </button>
                                    </li>
                                );
                            })}
                        </ul>
                    </>
                )}
            </div>

            {selectedOrder && (
                <div style={{
                    position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.7)',
                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                    zIndex: 1000, padding: '1rem'
                }} onClick={() => setSelectedOrder(null)}>
                    <div style={{
                        background: 'var(--bg-secondary)', borderRadius: '24px',
                        padding: '2rem', maxWidth: '560px', width: '100%', maxHeight: '90vh', overflowY: 'auto',
                        border: '1px solid var(--border-light)'
                    }} onClick={(e) => e.stopPropagation()}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem' }}>
                            <h3 style={{ fontSize: '1.4rem', fontWeight: '800' }}>
                                Pedido #{selectedOrder.id.slice(0, 8).toUpperCase()}
                            </h3>
                            <button onClick={() => setSelectedOrder(null)} aria-label="Cerrar" style={{ background: 'none', border: 'none', color: 'var(--text-secondary)', cursor: 'pointer', fontSize: '1.5rem' }}>✕</button>
                        </div>

                        <div style={{ display: 'flex', flexDirection: 'column', gap: '1.2rem', fontSize: '0.95rem' }}>
                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '1rem' }}>
                                <span style={{ color: 'var(--text-secondary)' }}>{new Date(selectedOrder.created_at).toLocaleString()}</span>
                                {renderStatusSelect(selectedOrder)}
                            </div>

                            <section>
                                <h4 style={{ fontSize: '0.75rem', textTransform: 'uppercase', color: 'var(--text-secondary)', marginBottom: '0.4rem' }}>Cliente y envío</h4>
                                <div style={{ fontWeight: 600 }}>{detail.shipping.name || '—'}</div>
                                <div>
                                    {detail.shipping.email || selectedOrder.user_email}
                                    {!selectedOrder.user_id && (
                                        <span style={{ marginLeft: '0.5rem', fontSize: '0.7rem', padding: '0.1rem 0.5rem', borderRadius: '999px', border: '1px solid var(--border-light)', color: 'var(--text-secondary)' }}>Invitado</span>
                                    )}
                                </div>
                                {detail.shipping.phone && (
                                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                                        {detail.shipping.phone}
                                        {waPhone && (
                                            <a href={`https://wa.me/${waPhone}`} target="_blank" rel="noopener noreferrer" style={{ display: 'inline-flex', alignItems: 'center', gap: '0.25rem', color: '#25d366', fontSize: '0.85rem' }}>
                                                <MessageCircle size={14} /> WhatsApp
                                            </a>
                                        )}
                                    </div>
                                )}
                                <div>{[detail.shipping.address, detail.shipping.city, detail.shipping.zip].filter(Boolean).join(', ') || '—'}</div>
                                {detail.shipping.notes && <div style={{ color: 'var(--text-secondary)' }}>Nota: {detail.shipping.notes}</div>}
                            </section>

                            <section>
                                <h4 style={{ fontSize: '0.75rem', textTransform: 'uppercase', color: 'var(--text-secondary)', marginBottom: '0.4rem' }}>Productos</h4>
                                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.7rem' }}>
                                    {detail.items.map((item, idx) => (
                                        <div key={idx} style={{ display: 'flex', gap: '0.8rem', alignItems: 'center' }}>
                                            <img
                                                src={getProductImage(item.product_id, item.image_url)}
                                                onError={(e) => { e.target.onerror = null; e.target.src = assetUrl('placeholder-product.png'); }}
                                                alt=""
                                                style={{ width: '44px', height: '44px', objectFit: 'cover', borderRadius: '8px', flexShrink: 0 }}
                                            />
                                            <div style={{ flex: 1, minWidth: 0 }}>
                                                <div style={{ fontWeight: 600 }}>{item.title}</div>
                                                <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
                                                    {[item.size && `Talla ${item.size}`, (item.color?.name || item.color)].filter(Boolean).join(' · ')} × {item.quantity}
                                                </div>
                                            </div>
                                            <div style={{ fontWeight: 600 }}>{money((parseFloat(item.price) || 0) * (item.quantity || 0))}</div>
                                        </div>
                                    ))}
                                </div>
                            </section>

                            <section style={{ borderTop: '1px solid var(--border-light)', paddingTop: '0.8rem', display: 'flex', flexDirection: 'column', gap: '0.3rem' }}>
                                {selectedOrder.subtotal != null && (
                                    <>
                                        <div style={{ display: 'flex', justifyContent: 'space-between' }}><span>Subtotal</span><span>{money(selectedOrder.subtotal)}</span></div>
                                        <div style={{ display: 'flex', justifyContent: 'space-between' }}><span>Envío</span><span>{money(selectedOrder.shipping_cost)}</span></div>
                                    </>
                                )}
                                <div style={{ display: 'flex', justifyContent: 'space-between', fontWeight: 800, fontSize: '1.1rem' }}><span>Total</span><span>{money(selectedOrder.total)}</span></div>
                                <div style={{ display: 'flex', justifyContent: 'space-between', color: 'var(--text-secondary)' }}><span>Método de pago</span><span>{detail.payment?.label || '—'}</span></div>
                                {events.length > 0 && (
                                    <div style={{ marginTop: '1rem', paddingTop: '1rem', borderTop: '1px solid var(--border-light)' }}>
                                        <div style={{ fontSize: '0.75rem', textTransform: 'uppercase', color: 'var(--text-secondary)', marginBottom: '0.5rem' }}>Historial</div>
                                        {events.map((ev, i) => (
                                            <div key={i} style={{ display: 'flex', justifyContent: 'space-between', gap: '1rem', fontSize: '0.8rem', color: 'var(--text-secondary)', padding: '0.15rem 0' }}>
                                                <span>{ORDER_STATUSES[ev.to_status]?.label || ev.to_status}{ev.note ? ` · ${ev.note}` : ''}{ev.changed_by_email ? ` · ${ev.changed_by_email}` : ''}</span>
                                                <span style={{ whiteSpace: 'nowrap' }}>{new Date(ev.created_at).toLocaleString()}</span>
                                            </div>
                                        ))}
                                    </div>
                                )}
                            </section>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}
