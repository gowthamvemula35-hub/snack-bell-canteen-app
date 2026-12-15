import { VegNonVegIcon } from '../common/VegNonVegIcon';
import { CheckCircleIcon, XIcon } from '../icons';
import { LiveOrderTrackerCard } from './LiveOrderTrackerCard';
import { formatDateTime, normalizeOrder } from '../../utils/orders';


// ========================================================================
// 6. DIGITAL TOKEN RECEIPT MODAL (BOUNDED VIEWPORT + LIVE ORDER TRACKER)
// ========================================================================
export function DigitalReceiptModal({ order, nowTs = Date.now(), onClose }) {
  const normalized = normalizeOrder(order);
  const isReady = normalized.lifecycleStatus === 'Ready';
  const isPickedUp = normalized.lifecycleStatus === 'Picked Up';

  return (
    <div
      onClick={onClose}
      className="fixed inset-0 z-50 overflow-y-auto bg-slate-950/65 backdrop-blur-xs flex items-center justify-center p-4 sm:p-6"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="bg-white rounded-3xl max-w-md w-full max-h-[88vh] flex flex-col overflow-hidden shadow-2xl border-2 border-orange-200 my-auto"
      >
        <div
          className={`relative px-5 py-4 sm:py-5 text-center text-white shrink-0 ${
            isReady
              ? 'bg-gradient-to-r from-emerald-600 to-teal-500'
              : 'bg-gradient-to-r from-orange-600 to-amber-500'
          }`}
        >
          <button
            type="button"
            onClick={onClose}
            aria-label="Close receipt"
            className="absolute top-3.5 right-3.5 p-1.5 rounded-xl bg-black/15 hover:bg-black/25 text-white transition-colors cursor-pointer"
          >
            <XIcon className="w-4 h-4" />
          </button>

          <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-white/20 text-[10px] font-bold uppercase tracking-wider mb-1.5">
            <CheckCircleIcon className="w-3.5 h-3.5" />
            <span>{isReady ? 'Ready at Counter!' : 'Payment Confirmed'}</span>
          </div>
          <p className="text-[11px] text-orange-100">Your Unique Pickup Token</p>
          <div className="mt-1.5 inline-block px-6 py-1.5 rounded-2xl bg-white text-slate-900 shadow-lg">
            <span
              className={`font-brand text-4xl sm:text-5xl tracking-widest leading-none ${
                isReady ? 'text-emerald-600' : 'text-orange-600'
              }`}
            >
              #{normalized.token}
            </span>
          </div>
          <p className="text-[11px] font-bold mt-2 text-yellow-100">
            {isPickedUp
              ? 'STATUS: PICKED UP'
              : isReady
              ? `Ready at Counter — Show Token #${normalized.token}`
              : `Est. Ready in ~${normalized.estimatedPrepMinutes} mins • Stage: ${normalized.lifecycleStatus}`}
          </p>
        </div>

        <div className="p-5 sm:p-6 overflow-y-auto flex-1 space-y-4">
          <LiveOrderTrackerCard order={normalized} nowTs={nowTs} compact={true} />

          <div className="flex justify-between gap-2 text-xs text-slate-500 border-b border-dashed border-slate-200 pb-3">
            <div>
              <p className="font-bold text-slate-800">College ID: {normalized.collegeId}</p>
              {normalized.studentDept && (
                <p className="text-[10px] font-semibold text-orange-700">
                  {normalized.studentDept} • {normalized.studentBatch}
                </p>
              )}
              <p className="text-[11px] mt-0.5">{normalized.paymentMethod}</p>
            </div>
            <div className="text-right">
              <p className="font-mono text-[11px] text-slate-600">{normalized.id}</p>
              <p className="text-[10px] mt-0.5">{formatDateTime(normalized.createdAt)}</p>
            </div>
          </div>

          <div className="space-y-2.5">
            {normalized.items.map((item, idx) => (
              <div
                key={idx}
                className="flex justify-between items-center gap-3 text-xs font-semibold text-slate-800"
              >
                <span className="flex items-center gap-2 min-w-0">
                  <VegNonVegIcon isVeg={item.isVeg !== false} />
                  <span className="truncate">
                    {item.qty}× {item.name}
                  </span>
                </span>
                <span className="shrink-0">₹{item.price * item.qty}</span>
              </div>
            ))}
          </div>
        </div>

        <div className="p-4 sm:p-5 bg-slate-50 border-t border-dashed border-slate-200 shrink-0 space-y-3">
          <div className="space-y-1 text-xs">
            <div className="flex justify-between text-slate-500">
              <span>Subtotal</span>
              <span>₹{normalized.subtotal}</span>
            </div>
            <div className="flex justify-between text-slate-500">
              <span>GST</span>
              <span>₹{normalized.gst}</span>
            </div>
            <div className="flex justify-between text-base font-extrabold text-slate-900 pt-1">
              <span>Amount Paid</span>
              <span className="text-emerald-600">₹{normalized.totalAmount}</span>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="w-full py-3 rounded-2xl bg-slate-900 hover:bg-orange-600 text-white font-bold text-sm transition-colors cursor-pointer"
          >
            Done &amp; View My Active Tokens
          </button>
        </div>
      </div>
    </div>
  );
}
