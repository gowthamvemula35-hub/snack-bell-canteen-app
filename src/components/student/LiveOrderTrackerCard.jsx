import { normalizeOrder } from '../../utils/orders';


export function LiveOrderTrackerCard({
  order,
  nowTs = Date.now(),
  onOpenReceipt,
  compact = false,
  showStepper = true,
}) {
  const normalized = normalizeOrder(order);
  const stage = normalized.lifecycleStatus;
  const isReady = stage === 'Ready';
  const isPickedUp = stage === 'Picked Up';
  const isCancelled = stage === 'Cancelled';

  const stepIndex =
    stage === 'Accepted' ? 0 : stage === 'Preparing' ? 1 : stage === 'Ready' || isPickedUp ? 2 : 0;

  const createdMs = new Date(normalized.createdAt).getTime();
  const elapsedMins = Math.max(0, Math.floor((nowTs - createdMs) / 60000));
  const estTotalMins = normalized.estimatedPrepMinutes || 10;
  const remainingMins = Math.max(1, estTotalMins - elapsedMins);

  const steps = [
    { num: 1, label: 'Accepted' },
    { num: 2, label: 'Preparing' },
    { num: 3, label: 'Ready for Pickup' },
  ];

  const statusMicroCopy = isCancelled
    ? 'This order was cancelled.'
    : isPickedUp
    ? 'Order collected at the counter. Enjoy your meal!'
    : isReady
    ? `Ready at Counter — Show Token #${normalized.token}`
    : stage === 'Preparing'
    ? `Chef is freshly preparing your order • Est. ~${remainingMins} min${
        remainingMins === 1 ? '' : 's'
      } left`
    : `Order received in kitchen queue • Est. Ready in ~${estTotalMins} mins`;

  return (
    <div
      className={`rounded-2xl border-2 transition-all ${
        isReady
          ? 'bg-emerald-50 border-emerald-500 shadow-lg shadow-emerald-100 ring-2 ring-emerald-400/50'
          : isPickedUp
          ? 'bg-slate-50 border-slate-200'
          : 'bg-gradient-to-r from-amber-50 via-white to-orange-50 border-orange-300 shadow-sm'
      } ${compact ? 'p-3.5' : 'p-4 sm:p-5'}`}
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2.5">
          <span
            className={`font-brand text-2xl sm:text-3xl tracking-wider px-3 py-0.5 rounded-xl ${
              isReady ? 'bg-emerald-600 text-white animate-pulse' : 'bg-orange-600 text-white'
            }`}
          >
            #{normalized.token}
          </span>
          <div>
            <div className="flex items-center gap-2">
              <span className="text-xs sm:text-sm font-extrabold text-slate-900">
                {isReady
                  ? 'READY AT COUNTER!'
                  : isPickedUp
                  ? 'Order Picked Up'
                  : 'Live Order Status'}
              </span>
              {!isPickedUp && !isCancelled && (
                <span
                  className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-extrabold uppercase ${
                    isReady
                      ? 'bg-emerald-600 text-white animate-bounce'
                      : 'bg-orange-100 text-orange-800'
                  }`}
                >
                  <span className="w-1.5 h-1.5 rounded-full bg-current" />
                  {stage}
                </span>
              )}
            </div>
            <p
              className={`text-xs font-semibold mt-0.5 ${
                isReady ? 'text-emerald-800 font-extrabold' : 'text-slate-600'
              }`}
            >
              {statusMicroCopy}
            </p>
          </div>
        </div>

        {onOpenReceipt && !compact && (
          <button
            type="button"
            onClick={() => onOpenReceipt(normalized)}
            className={`px-3.5 py-2 rounded-xl text-xs font-bold transition-colors cursor-pointer ${
              isReady
                ? 'bg-emerald-700 hover:bg-emerald-800 text-white shadow-xs'
                : 'bg-slate-900 hover:bg-orange-600 text-white'
            }`}
          >
            Show Token Ticket
          </button>
        )}
      </div>

      {showStepper && !isCancelled && (
        <div className="mt-4">
          <div className="grid grid-cols-3 gap-2">
            {steps.map((s, idx) => {
              const completed = idx < stepIndex || isPickedUp;
              const active = idx === stepIndex && !isPickedUp;
              return (
                <div key={s.num} className="space-y-1.5">
                  <div
                    className={`h-2 rounded-full transition-all duration-500 ${
                      isReady && idx <= 2
                        ? 'bg-emerald-500'
                        : completed
                        ? 'bg-emerald-500'
                        : active
                        ? 'bg-orange-500 animate-pulse'
                        : 'bg-slate-200'
                    }`}
                  />
                  <div className="flex items-center gap-1 text-[11px] font-bold">
                    <span
                      className={`w-4 h-4 rounded-full inline-flex items-center justify-center text-[10px] shrink-0 ${
                        completed || (isReady && idx === 2)
                          ? 'bg-emerald-600 text-white'
                          : active
                          ? 'bg-orange-600 text-white'
                          : 'bg-slate-200 text-slate-500'
                      }`}
                    >
                      {completed || (isReady && idx === 2) ? '✓' : s.num}
                    </span>
                    <span
                      className={`truncate ${
                        completed || (isReady && idx === 2)
                          ? 'text-emerald-800'
                          : active
                          ? 'text-orange-700'
                          : 'text-slate-400'
                      }`}
                    >
                      {s.label}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
