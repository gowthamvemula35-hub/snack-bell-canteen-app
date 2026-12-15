import { VegNonVegIcon } from '../common/VegNonVegIcon';
import { TicketIcon } from '../icons';
import { LiveOrderTrackerCard } from './LiveOrderTrackerCard';
import { formatDateTime, normalizeOrder } from '../../utils/orders';


// ========================================================================
// 4. STUDENT ORDERS / ACTIVE TOKENS MODULE
// ========================================================================
export function StudentOrdersView({ orders, nowTs = Date.now(), onViewReceipt, onSwitchToMenu }) {
  if (orders.length === 0) {
    return (
      <div className="bg-slate-50 border border-slate-200 rounded-3xl p-12 text-center max-w-lg mx-auto my-8">
        <TicketIcon className="w-12 h-12 text-orange-400 mx-auto mb-3" />
        <h3 className="text-lg font-extrabold text-slate-900">No Orders Yet</h3>
        <p className="text-xs text-slate-500 mt-1">
          Order delicious snacks from the canteen menu to generate your instant 3-digit pickup
          token!
        </p>
        <button
          type="button"
          onClick={onSwitchToMenu}
          className="mt-5 px-5 py-2.5 rounded-xl bg-orange-600 hover:bg-orange-700 text-white text-xs font-bold shadow-sm cursor-pointer"
        >
          Explore Canteen Menu
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-xl font-extrabold text-slate-900">
            My Orders &amp; Live Tracking
          </h2>
          <p className="text-xs text-slate-500">
            Show your 3-digit pickup token at the counter when your order is ready.
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {orders.map((rawOrder) => {
          const order = normalizeOrder(rawOrder);
          const isActive = order.status === 'ACTIVE';
          return (
            <div
              key={order.id}
              className={`rounded-3xl p-5 border-2 transition-all flex flex-col justify-between gap-4 ${
                order.lifecycleStatus === 'Ready'
                  ? 'bg-emerald-50/80 border-emerald-400 shadow-lg'
                  : isActive
                  ? 'bg-gradient-to-br from-amber-50/70 via-white to-orange-50/60 border-orange-300 shadow-md'
                  : 'bg-slate-50/80 border-slate-200 opacity-85'
              }`}
            >
              <div className="space-y-3">
                <LiveOrderTrackerCard
                  order={order}
                  nowTs={nowTs}
                  compact={true}
                  showStepper={false}
                />

                <div className="pt-2 border-t border-slate-200/80 space-y-1.5">
                  {order.items.map((item, idx) => (
                    <div
                      key={idx}
                      className="flex justify-between text-xs font-semibold text-slate-700"
                    >
                      <span className="flex items-center gap-1.5">
                        <VegNonVegIcon isVeg={item.isVeg !== false} />
                        <span>
                          {item.qty}× {item.name}
                        </span>
                      </span>
                      <span>₹{item.price * item.qty}</span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="pt-3 border-t border-dashed border-slate-300 flex items-center justify-between gap-2 text-xs">
                <div>
                  <p className="font-extrabold text-slate-900">
                    Paid: ₹{order.totalAmount} •{' '}
                    <span className="text-orange-600">
                      Est. ~{order.estimatedPrepMinutes} mins
                    </span>
                  </p>
                  <p className="text-[11px] text-slate-500">{formatDateTime(order.createdAt)}</p>
                </div>
                <button
                  type="button"
                  onClick={() => onViewReceipt(order)}
                  className="px-3.5 py-2 rounded-xl bg-slate-900 hover:bg-orange-600 text-white font-bold text-xs transition-colors cursor-pointer"
                >
                  Digital Receipt
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
