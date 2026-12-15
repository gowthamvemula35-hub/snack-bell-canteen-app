import { FoodImageWithShimmer } from '../common/FoodImageWithShimmer';
import { VegNonVegIcon } from '../common/VegNonVegIcon';
import { MinusIcon, PlusIcon, StarIcon } from '../icons';


export function ZomatoMenuCard({ item, qtyInCart = 0, onUpdateCart, isPreview = false }) {
  const stockCount =
    typeof item.stockCount === 'number' ? item.stockCount : item.available ? 20 : 0;
  const isSoldOut = !item.available || stockCount <= 0;
  const atMaxStock = qtyInCart >= stockCount;
  const prepMins = item.prepTimeMinutes || 10;
  const nutr = item.nutrition || { calories: 0, protein: 0, carbs: 0 };

  return (
    <div
      className={`group bg-white rounded-2xl p-3 border border-slate-100 hover:border-slate-200 hover:shadow-lg transition-all duration-300 flex flex-col justify-between ${
        isSoldOut ? 'opacity-75 bg-slate-50/70' : ''
      }`}
    >
      <div>
        <div className="relative">
          <FoodImageWithShimmer
            src={item.image || item.imageUrl}
            alt={item.name}
            available={!isSoldOut}
          />

          <div className="pointer-events-none absolute inset-x-0 bottom-0 h-16 rounded-b-2xl bg-gradient-to-t from-black/50 via-black/10 to-transparent" />

          {item.promoTag && !isSoldOut && (
            <span className="absolute bottom-3 left-0 bg-blue-600 text-white text-xs font-semibold px-2.5 py-0.5 rounded-r shadow-md tracking-tight">
              {item.promoTag}
            </span>
          )}

          {isSoldOut && (
            <span className="absolute inset-0 flex items-center justify-center bg-slate-900/45 rounded-2xl">
              <span className="bg-red-600 text-white text-xs font-extrabold tracking-wider uppercase px-3.5 py-1.5 rounded-lg shadow-lg border border-red-400">
                SOLD OUT
              </span>
            </span>
          )}
        </div>

        <div className="mt-3 px-0.5 flex items-start justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <VegNonVegIcon isVeg={item.isVeg !== false} />
            <h3 className="text-base font-bold text-slate-900 truncate group-hover:text-orange-600 transition-colors">
              {item.name}
            </h3>
          </div>

          <span className="inline-flex items-center gap-0.5 bg-green-700 text-white text-xs font-bold px-1.5 py-0.5 rounded shrink-0">
            <span>{item.rating || '4.5'}</span>
            <StarIcon className="w-2.5 h-2.5 text-white" />
          </span>
        </div>

        <div className="mt-1 px-0.5 flex items-center justify-between gap-3 text-xs text-gray-500">
          <p className="truncate">{item.description}</p>
          <span className="font-semibold text-slate-700 shrink-0">₹{item.price} for one</span>
        </div>

        <div className="mt-2 px-0.5">
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-slate-100 text-[11px] font-semibold text-slate-600">
            {nutr.calories} kcal • {nutr.protein}g P • {nutr.carbs}g C
          </span>
        </div>
      </div>

      <div className="pt-3 mt-2.5 px-0.5 border-t border-slate-100 flex items-center justify-between gap-2">
        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-amber-50 border border-amber-200/80 text-[11px] font-semibold text-amber-900">
          <span>⏱ ~{prepMins} mins</span>
        </span>

        {isSoldOut ? (
          <button
            type="button"
            disabled
            className="px-3 py-1.5 rounded-lg bg-slate-200 text-slate-500 text-xs font-bold cursor-not-allowed"
          >
            Sold Out
          </button>
        ) : qtyInCart === 0 ? (
          <button
            type="button"
            onClick={() => !isPreview && onUpdateCart && onUpdateCart(item.id, 1)}
            className="inline-flex items-center gap-1 px-3.5 py-1.5 rounded-lg bg-rose-50 hover:bg-rose-600 text-rose-600 hover:text-white border border-rose-300 hover:border-rose-600 text-xs font-bold transition-all cursor-pointer shadow-2xs"
          >
            <PlusIcon className="w-3.5 h-3.5" />
            <span>Add</span>
          </button>
        ) : (
          <div className="inline-flex items-center gap-2 bg-rose-600 text-white rounded-lg px-2 py-1 shadow-xs">
            <button
              type="button"
              onClick={() => !isPreview && onUpdateCart && onUpdateCart(item.id, -1)}
              className="w-6 h-6 rounded hover:bg-rose-700 flex items-center justify-center transition-colors cursor-pointer"
              aria-label="Decrease quantity"
            >
              <MinusIcon className="w-3.5 h-3.5" />
            </button>
            <span className="min-w-[18px] text-center text-xs font-extrabold">{qtyInCart}</span>
            <button
              type="button"
              disabled={atMaxStock}
              onClick={() => !isPreview && onUpdateCart && onUpdateCart(item.id, 1)}
              title={atMaxStock ? `Max stock (${stockCount}) reached` : 'Increase quantity'}
              className={`w-6 h-6 rounded flex items-center justify-center transition-colors ${
                atMaxStock ? 'opacity-40 cursor-not-allowed' : 'hover:bg-rose-700 cursor-pointer'
              }`}
              aria-label="Increase quantity"
            >
              <PlusIcon className="w-3.5 h-3.5" />
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
