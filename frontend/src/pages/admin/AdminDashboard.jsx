import React, { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { DollarSign, ShoppingBag, Users, Loader, ArrowUpRight, ArrowDownRight, AlertTriangle, Clock, PackageCheck } from 'lucide-react';
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import { motion } from 'framer-motion';
import { useLanguage } from '../../context/LanguageContext';
import api from '../../api/axiosConfig';
import { getProductImage, assetUrl } from '../../utils/imageUtils';
import { ORDER_STATUSES } from '../../config/storeConfig';
import { formatMoney } from '../../utils/pricing';

const money = formatMoney;
const plural = (n, one, many) => `${n} ${Number(n) === 1 ? one : many}`;

/**
 * @component AdminDashboard
 * @description Resumen del negocio: ventas cobradas, pendiente de cobro, pedidos, clientes,
 * gráfico de ventas (7 o 30 días), lo más vendido, últimos pedidos y alertas de stock.
 * Las reglas (qué cuenta como venta, umbral de stock) viven en el backend (`/admin/stats`).
 */
export default function AdminDashboard() {
    const { t } = useLanguage();
    const navigate = useNavigate();
    const [data, setData] = useState(null);
    const [loading, setLoading] = useState(true);
    const [days, setDays] = useState(7);

    useEffect(() => {
        let active = true;
        setLoading(true);
        api.get('/admin/stats', { params: { days } })
            .then(({ data: res }) => { if (active) setData(res); })
            .catch(error => console.error('Error fetching dashboard stats:', error))
            .finally(() => { if (active) setLoading(false); });
        return () => { active = false; };
    }, [days]);

    if (loading && !data) {
        return (
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '60vh' }}>
                <Loader className="spin" size={40} style={{ color: 'var(--primary)' }} />
            </div>
        );
    }

    if (!data) {
        return <p className="admin-muted">{t('admin.stats_error', 'No se pudieron cargar las estadísticas. Revisa que el servidor esté encendido.')}</p>;
    }

    const { stats = {}, weeklySales = [], topSellers = [], recentOrders = [], lowStock = [] } = data;
    const growth = stats.growth;
    const pending = stats.pendingPayment || {};
    const periodTotal = weeklySales.reduce((sum, d) => sum + (Number(d.amount) || 0), 0);
    const periodOrders = weeklySales.reduce((sum, d) => sum + (Number(d.orders) || 0), 0);
    const topMax = Math.max(1, ...topSellers.map(p => Number(p.items_sold) || 0));
    const threshold = data.lowStockThreshold ?? 3;

    const cards = [
        {
            label: t('admin.stats_sales', 'Ventas cobradas'),
            value: money(stats.totalSales),
            // Crecimiento real (mes actual vs anterior); sin mes anterior no se inventa un porcentaje
            change: growth == null ? null : `${growth > 0 ? '+' : ''}${growth}%`,
            detail: growth == null
                ? `${money(stats.salesThisMonth)} ${t('admin.this_month', 'este mes')}`
                : t('admin.vs_previous', 'vs mes anterior'),
            trend: growth != null && growth < 0 ? 'down' : 'up',
            icon: <DollarSign size={22} />,
            color: '#10b981',
        },
        {
            label: t('admin.stats_pending', 'Pendiente de cobro'),
            value: money(pending.amount),
            detail: plural(pending.count || 0, t('admin.order_awaiting_payment', 'pedido esperando pago'), t('admin.orders_awaiting_payment', 'pedidos esperando pago')),
            icon: <Clock size={22} />,
            color: '#f59e0b',
            to: '/admin/orders',
        },
        {
            label: t('admin.stats_orders', 'Pedidos'),
            value: stats.totalOrders || 0,
            detail: t('admin.excluding_cancelled', 'sin contar cancelados'),
            icon: <ShoppingBag size={22} />,
            color: 'var(--primary)',
            to: '/admin/orders',
        },
        {
            label: t('admin.stats_customers', 'Clientes'),
            value: stats.totalCustomers || 0,
            detail: `${stats.registeredCustomers || 0} ${t('admin.with_account', 'con cuenta')} · ${Math.max(0, (stats.totalCustomers || 0) - (stats.registeredCustomers || 0))} ${t('admin.guests', 'invitados')}`,
            icon: <Users size={22} />,
            color: '#a78bfa',
        },
    ];

    return (
        <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.35 }}>
            {/* Tarjetas de resumen */}
            <div className="admin-stats-grid">
                {cards.map(card => {
                    const content = (
                        <>
                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '0.75rem' }}>
                                <div style={{ minWidth: 0 }}>
                                    <p className="admin-muted" style={{ fontSize: '0.85rem', margin: '0 0 0.4rem' }}>{card.label}</p>
                                    <h3 style={{ fontSize: 'clamp(1.5rem, 3vw, 1.85rem)', fontWeight: 800, margin: 0 }}>{card.value}</h3>
                                </div>
                                <div style={{ padding: '0.7rem', borderRadius: '14px', background: 'rgba(var(--tint), 0.05)', color: card.color, flexShrink: 0 }}>
                                    {card.icon}
                                </div>
                            </div>
                            <div style={{ display: 'flex', alignItems: 'center', flexWrap: 'wrap', gap: '0.4rem', marginTop: '0.9rem', fontSize: '0.82rem' }}>
                                {card.change && (
                                    <span style={{ display: 'inline-flex', alignItems: 'center', color: card.trend === 'up' ? '#10b981' : '#ef4444', fontWeight: 600 }}>
                                        {card.trend === 'up' ? <ArrowUpRight size={16} /> : <ArrowDownRight size={16} />}
                                        {card.change}
                                    </span>
                                )}
                                <span className="admin-muted">{card.detail}</span>
                            </div>
                        </>
                    );
                    return card.to ? (
                        <Link key={card.label} to={card.to} className="admin-card admin-card-link">{content}</Link>
                    ) : (
                        <div key={card.label} className="admin-card">{content}</div>
                    );
                })}
            </div>

            <div className="admin-grid-main">
                {/* Gráfico de ventas */}
                <section className="admin-card">
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '1rem', flexWrap: 'wrap', marginBottom: '1.25rem' }}>
                        <div>
                            <h3 className="admin-card-title">{t('admin.sales_analysis', 'Ventas cobradas')}</h3>
                            <p className="admin-muted" style={{ margin: '0.3rem 0 0', fontSize: '0.85rem' }}>
                                {money(periodTotal)} · {plural(periodOrders, t('admin.order_one', 'pedido'), t('admin.order_many', 'pedidos'))}
                                {loading && <Loader className="spin" size={14} style={{ marginLeft: '0.5rem', verticalAlign: 'middle' }} />}
                            </p>
                        </div>
                        <select value={days} onChange={e => setDays(Number(e.target.value))} className="premium-input" style={{ width: 'auto', padding: '0.45rem 0.9rem', fontSize: '0.85rem' }} aria-label={t('admin.period', 'Periodo')}>
                            <option value={7}>{t('admin.last_7_days', 'Últimos 7 días')}</option>
                            <option value={30}>{t('admin.last_30_days', 'Últimos 30 días')}</option>
                        </select>
                    </div>
                    <div style={{ width: '100%', height: 280 }}>
                        <ResponsiveContainer width="100%" height="100%">
                            <AreaChart data={weeklySales} margin={{ top: 5, right: 5, left: -10, bottom: 0 }}>
                                <defs>
                                    <linearGradient id="colorSales" x1="0" y1="0" x2="0" y2="1">
                                        <stop offset="5%" stopColor="#ffc820" stopOpacity={0.35} />
                                        <stop offset="95%" stopColor="#ffc820" stopOpacity={0} />
                                    </linearGradient>
                                </defs>
                                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="rgba(255,255,255,0.06)" />
                                <XAxis dataKey="date" axisLine={false} tickLine={false} tick={{ fill: '#9ca3af', fontSize: 12 }} minTickGap={16} />
                                <YAxis axisLine={false} tickLine={false} tick={{ fill: '#9ca3af', fontSize: 12 }} tickFormatter={(value) => `$${value}`} allowDecimals={false} width={56} />
                                <Tooltip
                                    contentStyle={{ background: '#1a1a1a', border: '1px solid #333', borderRadius: '12px', color: '#fff' }}
                                    formatter={(value) => [money(value), t('admin.stats_sales', 'Ventas')]}
                                    labelStyle={{ color: '#9ca3af' }}
                                />
                                <Area type="monotone" dataKey="amount" stroke="#ffc820" strokeWidth={3} fillOpacity={1} fill="url(#colorSales)" />
                            </AreaChart>
                        </ResponsiveContainer>
                    </div>
                </section>

                {/* Lo más vendido */}
                <section className="admin-card">
                    <h3 className="admin-card-title" style={{ marginBottom: '1.25rem' }}>{t('admin.top_sellers', 'Lo más vendido')}</h3>
                    {topSellers.length > 0 ? (
                        <ol style={{ listStyle: 'none', padding: 0, margin: 0, display: 'flex', flexDirection: 'column', gap: '1.1rem' }}>
                            {topSellers.map((product, i) => (
                                <li key={product.title} style={{ display: 'flex', alignItems: 'center', gap: '0.9rem' }}>
                                    <span style={{ width: '32px', height: '32px', borderRadius: '10px', background: i === 0 ? 'var(--primary)' : 'rgba(var(--tint), 0.06)', color: i === 0 ? 'var(--on-primary)' : 'var(--text-primary)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '0.85rem', fontWeight: 800, flexShrink: 0 }}>
                                        {i + 1}
                                    </span>
                                    <div style={{ flex: 1, minWidth: 0 }}>
                                        <p style={{ margin: 0, fontWeight: 600, fontSize: '0.92rem', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{product.title}</p>
                                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', marginTop: '0.35rem' }}>
                                            <div style={{ flex: 1, height: '6px', borderRadius: '99px', background: 'rgba(var(--tint), 0.08)', overflow: 'hidden' }}>
                                                <div style={{ width: `${Math.round((Number(product.items_sold) / topMax) * 100)}%`, height: '100%', background: 'var(--primary)' }} />
                                            </div>
                                            <span className="admin-muted" style={{ fontSize: '0.78rem', whiteSpace: 'nowrap' }}>
                                                {plural(product.items_sold, t('admin.unit_sold', 'vendida'), t('admin.units_sold', 'vendidas'))}
                                            </span>
                                        </div>
                                    </div>
                                </li>
                            ))}
                        </ol>
                    ) : (
                        <p className="admin-muted" style={{ textAlign: 'center', padding: '2rem 0' }}>{t('admin.no_sales', 'Sin ventas cobradas todavía.')}</p>
                    )}
                </section>
            </div>

            <div className="admin-grid-main">
                {/* Últimos pedidos */}
                <section className="admin-card">
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '1rem', marginBottom: '1rem' }}>
                        <h3 className="admin-card-title">{t('admin.recent_orders', 'Últimos pedidos')}</h3>
                        <button type="button" onClick={() => navigate('/admin/orders')} className="btn-secondary" style={{ padding: '0.45rem 0.9rem', fontSize: '0.8rem' }}>
                            {t('admin.view_all', 'Ver todos')}
                        </button>
                    </div>
                    {recentOrders.length === 0 ? (
                        <p className="admin-muted" style={{ textAlign: 'center', padding: '2rem 0' }}>{t('admin.no_orders', 'Aún no hay pedidos.')}</p>
                    ) : (
                        <div className="admin-table-wrap">
                            <table className="admin-table" style={{ fontSize: '0.88rem' }}>
                                <thead>
                                    <tr>
                                        <th style={{ paddingLeft: 0 }}>{t('admin.table_id', 'Pedido')}</th>
                                        <th>{t('admin.table_customer', 'Cliente')}</th>
                                        <th>{t('admin.table_date', 'Fecha')}</th>
                                        <th>{t('admin.table_status', 'Estado')}</th>
                                        <th style={{ textAlign: 'right', paddingRight: 0 }}>{t('admin.table_total', 'Total')}</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {recentOrders.map(order => {
                                        const status = ORDER_STATUSES[order.status];
                                        return (
                                            <tr key={order.id}>
                                                <td style={{ paddingLeft: 0, color: 'var(--primary)', fontWeight: 700, whiteSpace: 'nowrap' }}>#{order.id.substring(0, 8).toUpperCase()}</td>
                                                <td style={{ minWidth: '140px' }}>
                                                    <div style={{ fontWeight: 600 }}>{order.customer_name || t('admin.guest', 'Invitado')}</div>
                                                    {order.customer_email && <div className="admin-muted" style={{ fontSize: '0.78rem' }}>{order.customer_email}</div>}
                                                </td>
                                                <td className="admin-muted" style={{ whiteSpace: 'nowrap' }}>{new Date(order.created_at).toLocaleDateString('es-PA', { day: 'numeric', month: 'short', timeZone: 'America/Panama' })}</td>
                                                <td>
                                                    <span className="admin-pill" style={{ border: `1px solid ${status?.color || '#6b7280'}`, color: status?.color || '#6b7280' }}>
                                                        {status?.label || order.status}
                                                    </span>
                                                </td>
                                                <td style={{ textAlign: 'right', paddingRight: 0, fontWeight: 700, whiteSpace: 'nowrap' }}>{money(order.total)}</td>
                                            </tr>
                                        );
                                    })}
                                </tbody>
                            </table>
                        </div>
                    )}
                </section>

                {/* Stock bajo */}
                <section className="admin-card">
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.4rem' }}>
                        <AlertTriangle size={18} color="#f59e0b" />
                        <h3 className="admin-card-title">{t('admin.low_stock', 'Stock bajo')}</h3>
                    </div>
                    <p className="admin-muted" style={{ fontSize: '0.8rem', margin: '0 0 1.25rem' }}>
                        {t('admin.low_stock_hint', 'Tallas con')} {threshold} {t('admin.units_or_less', 'unidades o menos')}
                    </p>
                    {lowStock.length === 0 ? (
                        <div style={{ textAlign: 'center', padding: '1.5rem 0' }}>
                            <PackageCheck size={32} color="#10b981" />
                            <p className="admin-muted" style={{ margin: '0.6rem 0 0' }}>{t('admin.stock_ok', 'Todo el inventario está bien surtido.')}</p>
                        </div>
                    ) : (
                        <ul style={{ listStyle: 'none', padding: 0, margin: 0, display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                            {lowStock.map(item => {
                                const color = item.stock === 0 ? '#ef4444' : '#f59e0b';
                                return (
                                    <li key={`${item.id}-${item.variant || 'all'}`} style={{ display: 'flex', alignItems: 'center', gap: '0.9rem' }}>
                                        <div style={{ width: '44px', height: '44px', borderRadius: '12px', overflow: 'hidden', border: '1px solid var(--border-light)', flexShrink: 0 }}>
                                            <img src={getProductImage(null, item.image_url)} alt="" loading="lazy" style={{ width: '100%', height: '100%', objectFit: 'cover' }} onError={(e) => { e.target.onerror = null; e.target.src = assetUrl('placeholder-product.png'); }} />
                                        </div>
                                        <div style={{ flex: 1, minWidth: 0 }}>
                                            <div style={{ fontWeight: 600, fontSize: '0.88rem', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{item.title}</div>
                                            <div style={{ display: 'flex', justifyContent: 'space-between', gap: '0.5rem', marginTop: '0.25rem', fontSize: '0.78rem' }}>
                                                <span className="admin-muted">{item.variant ? `${t('admin.size', 'Talla')} ${item.variant}` : t('admin.no_sizes', 'Sin tallas')}</span>
                                                <span style={{ color, fontWeight: 700, whiteSpace: 'nowrap' }}>
                                                    {item.stock === 0 ? t('admin.out_of_stock', 'Agotado') : `${t('admin.left', 'Quedan')} ${item.stock}`}
                                                </span>
                                            </div>
                                        </div>
                                    </li>
                                );
                            })}
                        </ul>
                    )}
                    <Link to="/admin/products" className="admin-muted" style={{ display: 'inline-block', marginTop: '1.25rem', fontSize: '0.82rem', color: 'var(--primary)' }}>
                        {t('admin.manage_stock', 'Ajustar stock en el catálogo →')}
                    </Link>
                </section>
            </div>
        </motion.div>
    );
}
