import { useState, useMemo } from 'react';
import { VegNonVegIcon } from '../common/VegNonVegIcon';
import { AlertTriangleIcon, AwardIcon, DownloadIcon, FlameIcon, RotateCcwIcon, TrendingUpIcon } from '../icons';
import { FALLBACK_FOOD_IMAGE } from '../../config/constants';
import { generateUniqueToken, normalizeOrder } from '../../utils/orders';


// ========================================================================
// 7C. ADMIN SALES & ITEM ANALYTICS MODULE
// ========================================================================
export function AdminSalesAnalytics({ menu, orders, setOrders, showToast }) {
  const [timeFilter, setTimeFilter] = useState('ALL_TIME');
  const [categoryFilter, setCategoryFilter] = useState('All');
  const [sortBy, setSortBy] = useState('HIGHEST_REVENUE');
  const [confirmAction, setConfirmAction] = useState(null);

  const filteredOrders = useMemo(() => {
    if (timeFilter === 'ALL_TIME') return orders;
    const now = new Date();
    return orders.filter((order) => {
      if (!order.createdAt) return false;
      const d = new Date(order.createdAt);
      return (
        d.getFullYear() === now.getFullYear() &&
        d.getMonth() === now.getMonth() &&
        d.getDate() === now.getDate()
      );
    });
  }, [orders, timeFilter]);

  const analyticsData = useMemo(() => {
    const itemStatsMap = new Map();

    menu.forEach((m) => {
      itemStatsMap.set(m.id, {
        id: m.id,
        name: m.name,
        category: m.category,
        unitPrice: m.price,
        imageUrl: m.image || m.imageUrl || FALLBACK_FOOD_IMAGE,
        isVeg: m.isVeg !== false,
        available: m.available,
        unitsSold: 0,
        grossRevenue: 0,
      });
    });

    filteredOrders.forEach((order) => {
      (order.items || []).forEach((line) => {
        const lineRevenue = Number(line.price || 0) * Number(line.qty || 0);
        if (itemStatsMap.has(line.id)) {
          const existing = itemStatsMap.get(line.id);
          existing.unitsSold += Number(line.qty || 0);
          existing.grossRevenue += lineRevenue;
        } else {
          itemStatsMap.set(line.id, {
            id: line.id,
            name: line.name,
            category: 'Archived',
            unitPrice: Number(line.price || 0),
            imageUrl: line.image || line.imageUrl || FALLBACK_FOOD_IMAGE,
            isVeg: line.isVeg !== false,
            available: false,
            unitsSold: Number(line.qty || 0),
            grossRevenue: lineRevenue,
          });
        }
      });
    });

    const allItemsList = Array.from(itemStatsMap.values());
    const totalGrossItemRevenue = allItemsList.reduce((sum, i) => sum + i.grossRevenue, 0);
    const totalOrderCollected = filteredOrders.reduce(
      (sum, o) => sum + Number(o.totalAmount || 0),
      0
    );
    const totalUnitsSold = allItemsList.reduce((sum, i) => sum + i.unitsSold, 0);
    const avgOrderValue =
      filteredOrders.length > 0 ? Math.round(totalOrderCollected / filteredOrders.length) : 0;

    const enrichedItems = allItemsList.map((item) => ({
      ...item,
      revenueShare:
        totalGrossItemRevenue > 0
          ? Number(((item.grossRevenue / totalGrossItemRevenue) * 100).toFixed(1))
          : 0,
    }));

    const sortedByUnitsDesc = [...enrichedItems].sort(
      (a, b) => b.unitsSold - a.unitsSold || b.grossRevenue - a.grossRevenue
    );
    const topSeller =
      sortedByUnitsDesc.length > 0 && sortedByUnitsDesc[0].unitsSold > 0
        ? sortedByUnitsDesc[0]
        : null;

    const minUnits =
      enrichedItems.length > 0 ? Math.min(...enrichedItems.map((i) => i.unitsSold)) : 0;

    return {
      items: enrichedItems,
      sortedByUnitsDesc,
      totalGrossItemRevenue,
      totalOrderCollected,
      totalUnitsSold,
      avgOrderValue,
      topSeller,
      minUnits,
      orderCount: filteredOrders.length,
    };
  }, [menu, filteredOrders]);

  const categories = useMemo(() => {
    const unique = Array.from(new Set(analyticsData.items.map((i) => i.category)));
    return ['All', ...unique];
  }, [analyticsData.items]);

  const tableRows = useMemo(() => {
    const filtered = analyticsData.items.filter((item) =>
      categoryFilter === 'All' ? true : item.category === categoryFilter
    );

    return [...filtered].sort((a, b) => {
      if (sortBy === 'HIGHEST_REVENUE') {
        return b.grossRevenue - a.grossRevenue || b.unitsSold - a.unitsSold;
      }
      if (sortBy === 'MOST_UNITS') {
        return b.unitsSold - a.unitsSold || b.grossRevenue - a.grossRevenue;
      }
      return a.unitsSold - b.unitsSold || a.grossRevenue - b.grossRevenue;
    });
  }, [analyticsData.items, categoryFilter, sortBy]);

  const handleExportCsv = () => {
    const headers = [
      'Item Name',
      'Category',
      'Unit Price (INR)',
      'Units Sold',
      'Gross Revenue Excl GST (INR)',
      'Revenue Share (%)',
      'Status',
    ];

    const csvRows = [
      headers.join(','),
      ...tableRows.map((row) =>
        [
          `"${row.name.replace(/"/g, '""')}"`,
          `"${row.category}"`,
          row.unitPrice,
          row.unitsSold,
          row.grossRevenue,
          `${row.revenueShare}%`,
          row.available ? 'In Stock' : 'Sold Out',
        ].join(',')
      ),
    ];

    const blob = new Blob([csvRows.join('\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    const tag = timeFilter === 'TODAY' ? 'today' : 'all-time';
    link.setAttribute('download', `snack-bell-sales-analytics-${tag}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    showToast('Sales analytics CSV downloaded!', 'success');
  };

  const handleSeedDemoSales = () => {
    if (menu.length === 0) {
      showToast('Add menu items first before seeding demo sales.', 'error');
      setConfirmAction(null);
      return;
    }

    const sampleStudents = [
      '23AG1A0501',
      '23AG1A0408',
      '22AG1A0314',
      '24AG1A6642',
      '23AG1A1209',
      '22AG1A0588',
    ];
    const now = Date.now();
    const workingOrders = [...orders];
    const generatedDemoOrders = [];

    const orderBlueprints = [
      { indices: [0, 5], qtys: [2, 2], minsAgo: 15, status: 'ACTIVE' },
      { indices: [1, 6], qtys: [3, 3], minsAgo: 42, status: 'REDEEMED' },
      { indices: [2, 3, 6], qtys: [4, 2, 2], minsAgo: 85, status: 'REDEEMED' },
      { indices: [4, 5], qtys: [2, 1], minsAgo: 140, status: 'REDEEMED' },
      { indices: [0, 1], qtys: [1, 2], minsAgo: 210, status: 'REDEEMED' },
      { indices: [2, 5], qtys: [3, 2], minsAgo: 280, status: 'REDEEMED' },
    ];

    orderBlueprints.forEach((bp, idx) => {
      const token = generateUniqueToken(workingOrders);
      if (!token) return;

      const lineItems = bp.indices
        .map((menuIdx, pos) => {
          const m = menu[menuIdx % menu.length];
          if (!m) return null;
          return {
            id: m.id,
            name: m.name,
            price: m.price,
            qty: bp.qtys[pos] || 1,
            imageUrl: m.image || m.imageUrl || FALLBACK_FOOD_IMAGE,
            isVeg: m.isVeg !== false,
          };
        })
        .filter(Boolean);

      if (lineItems.length === 0) return;

      const subtotal = lineItems.reduce((s, l) => s + l.price * l.qty, 0);
      const gst = Math.round(subtotal * 0.05);
      const createdAt = new Date(now - bp.minsAgo * 60 * 1000).toISOString();
      const redeemedAt =
        bp.status === 'REDEEMED'
          ? new Date(now - (bp.minsAgo - 8) * 60 * 1000).toISOString()
          : null;

      const demoOrder = normalizeOrder({
        id: `DEMO-${now}-${idx}`,
        token,
        collegeId: sampleStudents[idx % sampleStudents.length],
        items: lineItems,
        subtotal,
        gst,
        totalAmount: subtotal + gst,
        paymentMethod: 'GPay (demo@okaxis)',
        status: bp.status,
        createdAt,
        redeemedAt,
      });

      workingOrders.unshift(demoOrder);
      generatedDemoOrders.push(demoOrder);
    });

    setOrders(workingOrders);
    setConfirmAction(null);
    showToast(`Seeded ${generatedDemoOrders.length} realistic campus orders!`, 'success');
  };

  const handleResetAnalytics = () => {
    setOrders([]);
    setConfirmAction(null);
    showToast('All order & sales analytics data has been reset.', 'info');
  };

  const maxUnitsForChart = Math.max(
    1,
    ...analyticsData.sortedByUnitsDesc.map((i) => i.unitsSold)
  );

  return (
    <div className="space-y-6">
      <div className="bg-white rounded-3xl border border-orange-100 shadow-sm p-5 sm:p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-extrabold text-slate-900 flex items-center gap-2">
            <TrendingUpIcon className="w-5 h-5 text-orange-600" />
            <span>Sales &amp; Item Performance Analytics</span>
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Real-time item-wise units sold, gross item revenue (excl. optional 5% GST), and
            demand trends.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex p-1 rounded-xl bg-slate-100 border border-slate-200/70">
            <button
              type="button"
              onClick={() => setTimeFilter('TODAY')}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                timeFilter === 'TODAY'
                  ? 'bg-orange-600 text-white shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Today
            </button>
            <button
              type="button"
              onClick={() => setTimeFilter('ALL_TIME')}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                timeFilter === 'ALL_TIME'
                  ? 'bg-orange-600 text-white shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              All Time
            </button>
          </div>

          <button
            type="button"
            onClick={handleExportCsv}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold shadow-xs transition-colors cursor-pointer"
          >
            <DownloadIcon className="w-3.5 h-3.5 text-yellow-300" />
            <span>Export CSV</span>
          </button>

          <button
            type="button"
            onClick={() => setConfirmAction('SEED')}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-amber-100 hover:bg-amber-200 text-amber-900 border border-amber-300 text-xs font-bold transition-colors cursor-pointer"
          >
            <FlameIcon className="w-3.5 h-3.5 text-orange-600" />
            <span>Seed Demo Sales</span>
          </button>

          <button
            type="button"
            onClick={() => setConfirmAction('RESET')}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-red-50 hover:bg-red-100 text-red-700 border border-red-200 text-xs font-bold transition-colors cursor-pointer"
          >
            <RotateCcwIcon className="w-3.5 h-3.5" />
            <span>Reset Analytics</span>
          </button>
        </div>
      </div>

      {confirmAction && (
        <div className="p-4 rounded-2xl bg-amber-50 border-2 border-amber-300 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-start sm:items-center gap-2.5 text-xs sm:text-sm text-amber-950 font-semibold">
            <AlertTriangleIcon className="w-5 h-5 text-orange-600 shrink-0" />
            <span>
              {confirmAction === 'SEED'
                ? 'Generate 6 sample student orders across today to preview item rankings and charts?'
                : 'Are you sure you want to clear all stored order history and reset sales metrics to ₹0?'}
            </span>
          </div>
          <div className="flex items-center gap-2 self-end sm:self-center">
            <button
              type="button"
              onClick={() => setConfirmAction(null)}
              className="px-3.5 py-1.5 rounded-xl bg-white border border-slate-200 text-slate-700 text-xs font-bold hover:bg-slate-50 cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={confirmAction === 'SEED' ? handleSeedDemoSales : handleResetAnalytics}
              className={`px-4 py-1.5 rounded-xl text-white text-xs font-bold shadow-xs cursor-pointer ${
                confirmAction === 'SEED'
                  ? 'bg-orange-600 hover:bg-orange-700'
                  : 'bg-red-600 hover:bg-red-700'
              }`}
            >
              {confirmAction === 'SEED' ? 'Yes, Seed Demo Orders' : 'Yes, Reset All Sales'}
            </button>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-gradient-to-br from-orange-600 to-amber-500 text-white p-5 rounded-2xl shadow-md shadow-orange-100">
          <p className="text-xs font-bold uppercase tracking-wider text-orange-100">
            Total Revenue ({timeFilter === 'TODAY' ? 'Today' : 'All Time'})
          </p>
          <p className="font-brand text-3xl mt-1">₹{analyticsData.totalOrderCollected}</p>
          <p className="text-[11px] text-orange-100 mt-1">
            Gross item sales: ₹{analyticsData.totalGrossItemRevenue} (excl. GST)
          </p>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-orange-100 shadow-xs">
          <p className="text-xs font-bold uppercase tracking-wider text-slate-400">
            Total Items Sold
          </p>
          <p className="font-brand text-3xl text-slate-900 mt-1">
            {analyticsData.totalUnitsSold}{' '}
            <span className="text-sm font-sans font-semibold text-slate-500">units</span>
          </p>
          <p className="text-[11px] text-slate-500 mt-1">
            Across {analyticsData.orderCount} completed{' '}
            {analyticsData.orderCount === 1 ? 'order' : 'orders'}
          </p>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-emerald-200 shadow-xs">
          <p className="text-xs font-bold uppercase tracking-wider text-emerald-700 flex items-center gap-1">
            <AwardIcon className="w-3.5 h-3.5" />
            <span>Best-Selling Item</span>
          </p>
          {analyticsData.topSeller ? (
            <>
              <p className="text-base font-extrabold text-slate-900 mt-1.5 truncate">
                {analyticsData.topSeller.name}
              </p>
              <p className="text-xs font-bold text-emerald-600 mt-0.5">
                {analyticsData.topSeller.unitsSold} units sold • ₹
                {analyticsData.topSeller.grossRevenue}
              </p>
            </>
          ) : (
            <>
              <p className="text-base font-extrabold text-slate-400 mt-1.5">No Sales Yet</p>
              <p className="text-[11px] text-slate-400 mt-0.5">Place or seed orders to rank</p>
            </>
          )}
        </div>

        <div className="bg-white p-5 rounded-2xl border border-amber-200 shadow-xs">
          <p className="text-xs font-bold uppercase tracking-wider text-amber-800">
            Average Order Value
          </p>
          <p className="font-brand text-3xl text-orange-600 mt-1">
            ₹{analyticsData.avgOrderValue}
          </p>
          <p className="text-[11px] text-slate-500 mt-1">Per student checkout ticket</p>
        </div>
      </div>

      <div className="bg-white rounded-3xl border border-orange-100 shadow-sm p-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-5">
          <div>
            <h3 className="text-base font-extrabold text-slate-900">
              Item Demand Ranking (Units Sold)
            </h3>
            <p className="text-xs text-slate-500">
              Ranked from highest-demand bestseller down to slow-moving menu dishes
            </p>
          </div>
          <div className="flex items-center gap-3 text-[11px] font-bold">
            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-orange-100 text-orange-800">
              🔥 Top Seller
            </span>
            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-amber-100 text-amber-900">
              ⚠️ Low Demand
            </span>
          </div>
        </div>

        <div className="space-y-4">
          {analyticsData.sortedByUnitsDesc.map((item, idx) => {
            const widthPct =
              item.unitsSold > 0
                ? Math.max(6, Math.round((item.unitsSold / maxUnitsForChart) * 100))
                : 0;
            const isTopSeller =
              analyticsData.topSeller && item.id === analyticsData.topSeller.id;
            const isLowDemand =
              !isTopSeller &&
              analyticsData.sortedByUnitsDesc.length > 1 &&
              item.unitsSold === analyticsData.minUnits;

            return (
              <div key={item.id} className="space-y-1.5">
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                  <div className="flex items-center gap-2 min-w-0">
                    <span className="w-5 text-[11px] font-extrabold text-slate-400">
                      #{idx + 1}
                    </span>
                    <VegNonVegIcon isVeg={item.isVeg} />
                    <span className="font-bold text-slate-900 truncate">{item.name}</span>

                    {isTopSeller && (
                      <span className="px-2 py-0.5 rounded-full bg-orange-100 text-orange-800 border border-orange-300 text-[10px] font-extrabold">
                        🔥 Top Seller
                      </span>
                    )}
                    {isLowDemand && (
                      <span className="px-2 py-0.5 rounded-full bg-amber-50 text-amber-800 border border-amber-300 text-[10px] font-bold">
                        ⚠️ Low Demand
                      </span>
                    )}
                  </div>

                  <div className="flex items-center gap-3 text-xs font-bold shrink-0">
                    <span className="text-slate-700">{item.unitsSold} units</span>
                    <span className="text-orange-600">₹{item.grossRevenue}</span>
                    <span className="text-slate-400 w-12 text-right">
                      ({item.revenueShare}%)
                    </span>
                  </div>
                </div>

                <div className="w-full h-3 bg-slate-100 rounded-full overflow-hidden">
                  <div
                    style={{ width: `${widthPct}%` }}
                    className={`h-full rounded-full transition-all duration-500 ${
                      isTopSeller
                        ? 'bg-gradient-to-r from-orange-600 to-amber-500'
                        : isLowDemand
                        ? 'bg-amber-300'
                        : 'bg-orange-400'
                    }`}
                  />
                </div>
              </div>
            );
          })}
        </div>
      </div>

      <div className="bg-white rounded-3xl border border-orange-100 shadow-sm overflow-hidden">
        <div className="p-5 border-b border-slate-100 flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div>
            <h3 className="text-base font-extrabold text-slate-900">
              Item-Wise Sales Breakdown ({tableRows.length} Items)
            </h3>
            <p className="text-xs text-slate-500">
              Includes slow-moving dishes with 0 units sold to help optimize canteen menu
              inventory.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <select
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              aria-label="Filter by category"
              className="px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 focus:border-orange-500 outline-none text-xs font-bold text-slate-700 cursor-pointer"
            >
              {categories.map((cat) => (
                <option key={cat} value={cat}>
                  Category: {cat}
                </option>
              ))}
            </select>

            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
              aria-label="Sort analytics table"
              className="px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 focus:border-orange-500 outline-none text-xs font-bold text-slate-700 cursor-pointer"
            >
              <option value="HIGHEST_REVENUE">Sort: Highest Revenue</option>
              <option value="MOST_UNITS">Sort: Most Units Sold</option>
              <option value="LOWEST_PERFORMING">Sort: Lowest Performing</option>
            </select>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                <th className="py-3.5 px-4">Item Photo &amp; Name</th>
                <th className="py-3.5 px-4">Category</th>
                <th className="py-3.5 px-4">Unit Price (₹)</th>
                <th className="py-3.5 px-4">Units Sold</th>
                <th className="py-3.5 px-4">Total Revenue (₹)</th>
                <th className="py-3.5 px-4">Revenue Share (%)</th>
                <th className="py-3.5 px-4 text-right">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-xs">
              {tableRows.map((row) => {
                const isTop =
                  analyticsData.topSeller && row.id === analyticsData.topSeller.id;
                const isZero = row.unitsSold === 0;
                return (
                  <tr
                    key={row.id}
                    className={`hover:bg-orange-50/30 ${isZero ? 'bg-slate-50/40' : ''}`}
                  >
                    <td className="py-3.5 px-4">
                      <div className="flex items-center gap-3">
                        <img
                          src={row.imageUrl}
                          alt={row.name}
                          onError={(e) => {
                            e.currentTarget.src = FALLBACK_FOOD_IMAGE;
                          }}
                          className="w-10 h-10 rounded-xl object-cover border border-slate-200 shrink-0"
                        />
                        <div>
                          <div className="flex items-center gap-1.5">
                            <VegNonVegIcon isVeg={row.isVeg} />
                            <span className="font-bold text-slate-900">{row.name}</span>
                          </div>
                          {isTop && (
                            <span className="inline-block mt-0.5 text-[10px] font-extrabold text-orange-600">
                              🔥 #1 Best Seller
                            </span>
                          )}
                          {isZero && (
                            <span className="inline-block mt-0.5 text-[10px] font-semibold text-amber-700">
                              ⚠️ 0 orders recorded
                            </span>
                          )}
                        </div>
                      </div>
                    </td>

                    <td className="py-3.5 px-4 font-semibold text-slate-600">{row.category}</td>

                    <td className="py-3.5 px-4 font-bold text-slate-800">₹{row.unitPrice}</td>

                    <td className="py-3.5 px-4">
                      <span
                        className={`px-2.5 py-1 rounded-lg font-extrabold ${
                          row.unitsSold > 0
                            ? 'bg-orange-50 text-orange-700'
                            : 'bg-slate-100 text-slate-500'
                        }`}
                      >
                        {row.unitsSold}
                      </span>
                    </td>

                    <td className="py-3.5 px-4 font-extrabold text-slate-900">
                      ₹{row.grossRevenue}
                    </td>

                    <td className="py-3.5 px-4">
                      <div className="flex items-center gap-2">
                        <div className="w-16 h-2 bg-slate-100 rounded-full overflow-hidden">
                          <div
                            style={{ width: `${Math.min(100, row.revenueShare)}%` }}
                            className="h-full bg-orange-500 rounded-full"
                          />
                        </div>
                        <span className="font-bold text-slate-700">{row.revenueShare}%</span>
                      </div>
                    </td>

                    <td className="py-3.5 px-4 text-right">
                      <span
                        className={`px-2.5 py-1 rounded-full text-[11px] font-bold ${
                          row.available
                            ? 'bg-emerald-100 text-emerald-800'
                            : 'bg-red-100 text-red-700'
                        }`}
                      >
                        {row.available ? 'In Stock' : 'Sold Out'}
                      </span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
