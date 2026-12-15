import { useMemo } from 'react';
import { VegNonVegIcon } from '../common/VegNonVegIcon';
import { ClockIcon, CreditCardIcon, MinusIcon, PlusIcon, ShoppingCartIcon, TrashIcon, XIcon } from '../icons';
import { FALLBACK_FOOD_IMAGE } from '../../config/constants';


// ========================================================================
// 5. CART & BILLING DRAWER + INDIAN UPI PAYMENT MODAL
// ========================================================================
export function CartDrawer({
  cartItems,
  subtotal,
  gst,
  applyGst,
  setApplyGst,
  grandTotal,
  estimatedPrepMinutes = 10,
  onUpdateQty,
  onClearCart,
  onClose,
  onProceedToPayment,
}) {
  const trayNutrition = useMemo(() => {
    return cartItems.reduce(
      (acc, item) => {
        const n = item.nutrition || { calories: 0, protein: 0, carbs: 0 };
        acc.calories += (n.calories || 0) * item.qty;
        acc.protein += (n.protein || 0) * item.qty;
        acc.carbs += (n.carbs || 0) * item.qty;
        return acc;
      },
      { calories: 0, protein: 0, carbs: 0 }
    );
  }, [cartItems]);

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/55 backdrop-blur-xs flex justify-end">
      <div className="w-full max-w-md bg-white h-full shadow-2xl flex flex-col justify-between">
        <div className="p-5 border-b border-slate-100 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-orange-100 text-orange-600">
              <ShoppingCartIcon className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-extrabold text-slate-900">Your Canteen Tray</h3>
              <p className="text-[11px] text-slate-500">
                Review items &amp; prep time before checkout
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {cartItems.length > 0 && (
              <button
                type="button"
                onClick={onClearCart}
                className="text-xs font-semibold text-red-600 hover:underline px-2 py-1 cursor-pointer"
              >
                Clear
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              className="p-1.5 rounded-xl text-slate-400 hover:text-slate-700 hover:bg-slate-100 cursor-pointer"
            >
              <XIcon className="w-5 h-5" />
            </button>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-5 space-y-3">
          {cartItems.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-center py-12">
              <ShoppingCartIcon className="w-12 h-12 text-slate-300 mb-3" />
              <p className="text-sm font-bold text-slate-700">Your cart is empty</p>
              <p className="text-xs text-slate-400 mt-1">
                Add crispy samosas, masala dosa, or cold coffee from the menu!
              </p>
            </div>
          ) : (
            <>
              <div className="p-3 rounded-2xl bg-amber-50 border border-amber-200 flex items-center justify-between text-xs">
                <span className="font-bold text-amber-900 flex items-center gap-1.5">
                  <ClockIcon className="w-4 h-4 text-orange-600" />
                  <span>Kitchen Prep Estimate</span>
                </span>
                <span className="px-2.5 py-1 rounded-full bg-orange-600 text-white font-extrabold">
                  Est. Ready in ~{estimatedPrepMinutes} mins
                </span>
              </div>

              {/* Tray Nutrition Totals Pill */}
              <div className="px-3.5 py-2.5 rounded-2xl bg-emerald-50/80 border border-emerald-200 flex items-center justify-between text-xs">
                <span className="font-bold text-emerald-900">Tray Nutrition</span>
                <span className="font-extrabold text-emerald-800">
                  {trayNutrition.calories} kcal • {trayNutrition.protein}g P •{' '}
                  {trayNutrition.carbs}g C
                </span>
              </div>

              {cartItems.map((item) => {
                const maxStock = item.stockCount ?? 20;
                const atMax = item.qty >= maxStock;
                return (
                  <div
                    key={item.id}
                    className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200/80 flex items-center justify-between gap-3"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <img
                        src={item.image || item.imageUrl || FALLBACK_FOOD_IMAGE}
                        alt={item.name}
                        onError={(e) => {
                          e.currentTarget.src = FALLBACK_FOOD_IMAGE;
                        }}
                        className="w-12 h-12 rounded-xl object-cover shrink-0 border border-slate-200"
                      />
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5">
                          <VegNonVegIcon isVeg={item.isVeg !== false} />
                          <p className="text-xs sm:text-sm font-bold text-slate-900 truncate">
                            {item.name}
                          </p>
                        </div>
                        <p className="text-xs text-slate-500 mt-0.5">
                          ₹{item.price} × {item.qty} ={' '}
                          <span className="font-bold text-slate-800">₹{item.lineTotal}</span>
                        </p>
                        <p className="text-[10px] text-amber-800 font-semibold mt-0.5">
                          ⏱ ~{item.prepTimeMinutes || 10} mins •{' '}
                          {(item.nutrition?.calories ?? 0) * item.qty} kcal
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => onUpdateQty(item.id, -1)}
                        className="w-7 h-7 rounded-lg bg-white border border-slate-200 hover:bg-orange-50 flex items-center justify-center text-slate-700 cursor-pointer"
                      >
                        <MinusIcon className="w-3.5 h-3.5" />
                      </button>
                      <span className="w-6 text-center text-xs font-extrabold">{item.qty}</span>
                      <button
                        type="button"
                        disabled={atMax}
                        onClick={() => onUpdateQty(item.id, 1)}
                        className={`w-7 h-7 rounded-lg flex items-center justify-center ${
                          atMax
                            ? 'bg-slate-200 text-slate-400 cursor-not-allowed'
                            : 'bg-orange-600 hover:bg-orange-700 text-white cursor-pointer'
                        }`}
                      >
                        <PlusIcon className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => onUpdateQty(item.id, -item.qty)}
                        title="Remove item"
                        className="ml-1 p-1.5 rounded-lg text-slate-400 hover:text-red-600 hover:bg-red-50 cursor-pointer"
                      >
                        <TrashIcon className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </>
          )}
        </div>

        <div className="p-5 bg-amber-50/70 border-t border-orange-100 space-y-3">
          <div className="space-y-1.5 text-xs">
            <div className="flex justify-between text-slate-600">
              <span>Item Subtotal</span>
              <span className="font-semibold">₹{subtotal}</span>
            </div>

            <div className="flex items-center justify-between text-slate-600">
              <label className="flex items-center gap-2 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={applyGst}
                  onChange={(e) => setApplyGst(e.target.checked)}
                  className="rounded text-orange-600 focus:ring-orange-500"
                />
                <span>Applicable GST (5%)</span>
              </label>
              <span className="font-semibold">₹{gst}</span>
            </div>

            <div className="pt-2 border-t border-orange-200/80 flex justify-between items-center text-base font-extrabold text-slate-900">
              <span>Grand Total</span>
              <span className="text-orange-600 text-lg">₹{grandTotal}</span>
            </div>
          </div>

          <button
            type="button"
            disabled={cartItems.length === 0}
            onClick={onProceedToPayment}
            className="w-full py-3.5 rounded-2xl bg-gradient-to-r from-orange-600 to-amber-500 hover:from-orange-700 hover:to-amber-600 disabled:from-slate-300 disabled:to-slate-300 disabled:cursor-not-allowed text-white font-bold text-sm shadow-lg shadow-orange-200 transition-all flex items-center justify-center gap-2 cursor-pointer"
          >
            <CreditCardIcon className="w-4 h-4" />
            <span>Proceed to UPI Payment (₹{grandTotal})</span>
          </button>
        </div>
      </div>
    </div>
  );
}
