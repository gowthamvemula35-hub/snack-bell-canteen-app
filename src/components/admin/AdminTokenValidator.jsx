import { useState, useMemo } from 'react';
import { VegNonVegIcon } from '../common/VegNonVegIcon';
import { AlertTriangleIcon, CheckCircleIcon, TicketIcon, XCircleIcon } from '../icons';
import { formatDateTime, normalizeOrder } from '../../utils/orders';


// ========================================================================
// 7A. ADMIN TOKEN VALIDATION & REDEMPTION SYSTEM
// ========================================================================
export function AdminTokenValidator({ orders, setOrders, showToast }) {
  const [tokenInput, setTokenInput] = useState('');
  const [validationResult, setValidationResult] = useState(null);
  const [statusFilter, setStatusFilter] = useState('ALL');

  const redeemTokenByCode = (rawCode) => {
    const code = String(rawCode).trim();
    if (!/^\d{3}$/.test(code)) {
      showToast('Please enter a valid 3-digit numeric token (100–999).', 'error');
      return;
    }

    const activeMatch = orders.find((o) => String(o.token) === code && o.status === 'ACTIVE');
    if (activeMatch) {
      const redeemedTimestamp = new Date().toISOString();
      const updatedOrder = normalizeOrder({
        ...activeMatch,
        lifecycleStatus: 'Picked Up',
        status: 'REDEEMED',
        redeemedAt: redeemedTimestamp,
      });

      setOrders((prev) => prev.map((o) => (o.id === activeMatch.id ? updatedOrder : o)));

      setValidationResult({
        type: 'success',
        code,
        order: updatedOrder,
      });
      setTokenInput('');
      showToast(`Token #${code} validated & marked Picked Up!`, 'success');
      return;
    }

    const alreadyRedeemedMatch = orders.find(
      (o) => String(o.token) === code && o.status === 'REDEEMED'
    );
    if (alreadyRedeemedMatch) {
      setValidationResult({
        type: 'used',
        code,
        order: alreadyRedeemedMatch,
      });
      showToast(`Warning: Token #${code} was already redeemed!`, 'error');
      return;
    }

    setValidationResult({
      type: 'not_found',
      code,
    });
    showToast(`Token #${code} not found.`, 'error');
  };

  const handleFormSubmit = (e) => {
    e.preventDefault();
    redeemTokenByCode(tokenInput);
  };

  const filteredOrders = useMemo(() => {
    return orders
      .map(normalizeOrder)
      .filter((o) => (statusFilter === 'ALL' ? true : o.status === statusFilter))
      .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
  }, [orders, statusFilter]);

  return (
    <div className="space-y-6">
      <div className="bg-white rounded-3xl border border-orange-100 shadow-md p-6 sm:p-8">
        <div className="max-w-xl">
          <h2 className="text-xl font-extrabold text-slate-900 flex items-center gap-2">
            <TicketIcon className="w-6 h-6 text-orange-600" />
            <span>Validate Order Token</span>
          </h2>
          <p className="text-xs sm:text-sm text-slate-500 mt-1">
            Enter the student&apos;s 3-digit pickup token to verify order details and mark it as{' '}
            <strong>REDEEMED / Picked Up</strong>.
          </p>

          <form onSubmit={handleFormSubmit} className="mt-5 flex flex-col sm:flex-row gap-3">
            <input
              type="text"
              inputMode="numeric"
              maxLength={3}
              value={tokenInput}
              onChange={(e) => setTokenInput(e.target.value.replace(/\D/g, '').slice(0, 3))}
              placeholder="e.g. 427"
              className="w-full sm:w-52 px-5 py-3.5 rounded-2xl bg-slate-50 border-2 border-slate-200 focus:bg-white focus:border-orange-500 outline-none font-brand text-3xl tracking-widest text-center text-slate-900"
            />
            <button
              type="submit"
              className="px-7 py-3.5 rounded-2xl bg-orange-600 hover:bg-orange-700 active:scale-98 text-white font-bold text-sm shadow-lg shadow-orange-200 transition-all cursor-pointer"
            >
              Validate &amp; Redeem
            </button>
          </form>
        </div>

        {validationResult && (
          <div className="mt-6">
            {validationResult.type === 'success' && (
              <div className="p-5 rounded-2xl bg-emerald-50 border-2 border-emerald-400 space-y-3">
                <div className="flex items-center justify-between flex-wrap gap-2">
                  <div className="flex items-center gap-2.5 text-emerald-900">
                    <CheckCircleIcon className="w-6 h-6 text-emerald-600 shrink-0" />
                    <div>
                      <h4 className="font-extrabold text-base">
                        Token #{validationResult.code} Validated — Hand Over Order!
                      </h4>
                      <p className="text-xs text-emerald-700">
                        Status updated to <strong>REDEEMED / Picked Up</strong> at{' '}
                        {formatDateTime(validationResult.order.redeemedAt)}
                      </p>
                    </div>
                  </div>
                  <span className="px-3 py-1 rounded-full bg-emerald-600 text-white text-xs font-bold">
                    Student: {validationResult.order.collegeId}
                  </span>
                </div>

                <div className="bg-white p-4 rounded-xl border border-emerald-200 space-y-1.5">
                  {validationResult.order.items.map((item, idx) => (
                    <div key={idx} className="flex justify-between text-sm font-semibold">
                      <span className="flex items-center gap-2">
                        <VegNonVegIcon isVeg={item.isVeg !== false} />
                        <span>
                          {item.qty}× {item.name}
                        </span>
                      </span>
                      <span>₹{item.price * item.qty}</span>
                    </div>
                  ))}
                  <div className="pt-2 border-t border-slate-100 flex justify-between font-extrabold text-emerald-800">
                    <span>Total Paid</span>
                    <span>₹{validationResult.order.totalAmount}</span>
                  </div>
                </div>
              </div>
            )}

            {validationResult.type === 'used' && (
              <div className="p-5 rounded-2xl bg-red-50 border-2 border-red-400 space-y-2">
                <div className="flex items-start gap-3 text-red-900">
                  <AlertTriangleIcon className="w-6 h-6 text-red-600 shrink-0 mt-0.5" />
                  <div>
                    <h4 className="font-extrabold text-base">
                      Invalid or Already Used Token (#{validationResult.code})
                    </h4>
                    <p className="text-sm font-semibold text-red-700 mt-0.5">
                      This token was already redeemed at{' '}
                      {formatDateTime(validationResult.order.redeemedAt)}.
                    </p>
                    <p className="text-xs text-red-600 mt-1">
                      Original Order by <strong>{validationResult.order.collegeId}</strong> •
                      Items:{' '}
                      {validationResult.order.items
                        .map((i) => `${i.qty}× ${i.name}`)
                        .join(', ')}
                    </p>
                  </div>
                </div>
              </div>
            )}

            {validationResult.type === 'not_found' && (
              <div className="p-4 rounded-2xl bg-amber-50 border-2 border-amber-300 flex items-center gap-3 text-amber-900">
                <XCircleIcon className="w-6 h-6 text-amber-600 shrink-0" />
                <div>
                  <h4 className="font-extrabold text-sm">
                    Token Not Found (#{validationResult.code})
                  </h4>
                  <p className="text-xs text-amber-800">
                    No generated order matches token #{validationResult.code}. Ask the student to
                    check their receipt.
                  </p>
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      <div className="bg-white rounded-3xl border border-orange-100 shadow-sm overflow-hidden">
        <div className="p-5 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <h3 className="text-base font-extrabold text-slate-900">
            Live Orders &amp; Token Queue ({filteredOrders.length})
          </h3>

          <div className="flex items-center gap-1.5">
            {['ALL', 'ACTIVE', 'REDEEMED'].map((st) => (
              <button
                key={st}
                type="button"
                onClick={() => setStatusFilter(st)}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-colors cursor-pointer ${
                  statusFilter === st
                    ? 'bg-slate-900 text-yellow-300'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                {st}
              </button>
            ))}
          </div>
        </div>

        {filteredOrders.length === 0 ? (
          <div className="p-10 text-center text-sm text-slate-500">
            No orders found in this category yet.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                  <th className="py-3.5 px-4">Token</th>
                  <th className="py-3.5 px-4">College ID</th>
                  <th className="py-3.5 px-4">Items Ordered</th>
                  <th className="py-3.5 px-4">Amount</th>
                  <th className="py-3.5 px-4">Status</th>
                  <th className="py-3.5 px-4 text-right">Quick Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs">
                {filteredOrders.map((order) => {
                  const isActive = order.status === 'ACTIVE';
                  return (
                    <tr key={order.id} className="hover:bg-orange-50/30">
                      <td className="py-3.5 px-4">
                        <span className="font-brand text-lg text-orange-600">
                          #{order.token}
                        </span>
                      </td>
                      <td className="py-3.5 px-4 font-bold text-slate-800">
                        {order.collegeId}
                      </td>
                      <td className="py-3.5 px-4 text-slate-600 max-w-xs">
                        {order.items.map((i) => `${i.qty}× ${i.name}`).join(', ')}
                        <span className="block text-[10px] text-slate-400 mt-0.5">
                          {formatDateTime(order.createdAt)}
                        </span>
                      </td>
                      <td className="py-3.5 px-4 font-extrabold text-slate-900">
                        ₹{order.totalAmount}
                      </td>
                      <td className="py-3.5 px-4">
                        {isActive ? (
                          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-emerald-100 text-emerald-800 font-bold text-[11px]">
                            ACTIVE
                          </span>
                        ) : (
                          <div>
                            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-slate-200 text-slate-700 font-bold text-[11px]">
                              REDEEMED
                            </span>
                            <span className="block text-[10px] text-slate-400 mt-0.5">
                              {formatDateTime(order.redeemedAt)}
                            </span>
                          </div>
                        )}
                      </td>
                      <td className="py-3.5 px-4 text-right">
                        {isActive ? (
                          <button
                            type="button"
                            onClick={() => redeemTokenByCode(order.token)}
                            className="px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-[11px] shadow-xs transition-colors cursor-pointer"
                          >
                            Redeem Now
                          </button>
                        ) : (
                          <span className="text-[11px] text-slate-400 font-medium">
                            Completed
                          </span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
