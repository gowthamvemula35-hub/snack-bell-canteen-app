import { useMemo } from 'react';
import { AdminMenuManager } from './AdminMenuManager';
import { AdminSalesAnalytics } from './AdminSalesAnalytics';
import { AdminTokenValidator } from './AdminTokenValidator';
import { BarChart3Icon, PackageIcon, TicketIcon } from '../icons';
import { normalizeOrder } from '../../utils/orders';


// ========================================================================
// 7. ADMIN DASHBOARD CONTAINER (TOKEN REDEMPTION + MENU & STOCK + ANALYTICS)
// ========================================================================
export function AdminDashboard({
  menu,
  setMenu,
  orders,
  setOrders,
  adminTab,
  setAdminTab,
  showToast,
}) {
  const activeTab = ['tokens', 'menu', 'analytics'].includes(adminTab) ? adminTab : 'tokens';

  const stats = useMemo(() => {
    const normalizedOrders = orders.map(normalizeOrder);
    const activeCount = normalizedOrders.filter((o) => o.status === 'ACTIVE').length;
    const redeemedCount = normalizedOrders.filter((o) => o.status === 'REDEEMED').length;
    const revenue = normalizedOrders.reduce((sum, o) => sum + o.totalAmount, 0);
    return {
      total: normalizedOrders.length,
      active: activeCount,
      redeemed: redeemedCount,
      revenue,
    };
  }, [orders]);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6">
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white p-4 rounded-2xl border border-orange-100 shadow-xs">
          <p className="text-xs font-semibold text-slate-500">Total Orders</p>
          <p className="text-2xl font-extrabold text-slate-900 mt-1">{stats.total}</p>
        </div>
        <div className="bg-white p-4 rounded-2xl border border-emerald-200 shadow-xs">
          <p className="text-xs font-semibold text-emerald-700">Active Tokens</p>
          <p className="text-2xl font-extrabold text-emerald-600 mt-1">{stats.active}</p>
        </div>
        <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs">
          <p className="text-xs font-semibold text-slate-500">Completed Pickups</p>
          <p className="text-2xl font-extrabold text-slate-800 mt-1">{stats.redeemed}</p>
        </div>
        <div className="bg-white p-4 rounded-2xl border border-amber-200 shadow-xs">
          <p className="text-xs font-semibold text-amber-800">Total Revenue</p>
          <p className="text-2xl font-extrabold text-orange-600 mt-1">₹{stats.revenue}</p>
        </div>
      </div>

      <div className="inline-flex flex-wrap p-1.5 bg-white rounded-2xl border border-orange-100 shadow-sm gap-1">
        <button
          type="button"
          onClick={() => setAdminTab('tokens')}
          className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-bold transition-all cursor-pointer ${
            activeTab === 'tokens'
              ? 'bg-slate-900 text-yellow-300 shadow-md'
              : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          <TicketIcon className="w-4 h-4" />
          <span>Token Redemption</span>
          {stats.active > 0 && (
            <span className="px-2 py-0.5 text-xs rounded-full bg-orange-600 text-white">
              {stats.active}
            </span>
          )}
        </button>
        <button
          type="button"
          onClick={() => setAdminTab('menu')}
          className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-bold transition-all cursor-pointer ${
            activeTab === 'menu'
              ? 'bg-slate-900 text-yellow-300 shadow-md'
              : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          <PackageIcon className="w-4 h-4" />
          <span>Menu &amp; Stock ({menu.length})</span>
        </button>
        <button
          type="button"
          onClick={() => setAdminTab('analytics')}
          className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-bold transition-all cursor-pointer ${
            activeTab === 'analytics'
              ? 'bg-slate-900 text-yellow-300 shadow-md'
              : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          <BarChart3Icon className="w-4 h-4" />
          <span>Sales Analytics</span>
        </button>
      </div>

      {activeTab === 'tokens' ? (
        <AdminTokenValidator orders={orders} setOrders={setOrders} showToast={showToast} />
      ) : activeTab === 'menu' ? (
        <AdminMenuManager menu={menu} setMenu={setMenu} showToast={showToast} />
      ) : (
        <AdminSalesAnalytics
          menu={menu}
          orders={orders}
          setOrders={setOrders}
          showToast={showToast}
        />
      )}
    </div>
  );
}
