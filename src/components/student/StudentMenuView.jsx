import { useState, useMemo } from 'react';
import { VegNonVegIcon } from '../common/VegNonVegIcon';
import { SearchIcon, XIcon } from '../icons';
import { ZomatoMenuCard } from './ZomatoMenuCard';


// ========================================================================
// 3. STUDENT MENU MODULE (ZOMATO-STYLE 3-COLUMN GRID + DISMISSIBLE CHIPS)
// ========================================================================
export function StudentMenuView({
  menu,
  cart,
  onUpdateCart,
  totalCartCount,
  grandTotal,
  onOpenCart,
}) {
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [searchQuery, setSearchQuery] = useState('');

  const filterChips = useMemo(() => {
    const dynamicCats = Array.from(new Set(menu.map((item) => item.category)));
    const ordered = ['All'];
    ['Biryani', 'Snacks', 'South Indian', 'North Indian', 'Beverages'].forEach((cat) => {
      if (dynamicCats.includes(cat) && !ordered.includes(cat)) {
        ordered.push(cat);
      }
    });
    dynamicCats.forEach((cat) => {
      if (!ordered.includes(cat)) ordered.push(cat);
    });
    ordered.push('Pure Veg');
    return ordered;
  }, [menu]);

  const filteredMenu = useMemo(() => {
    return menu.filter((item) => {
      let matchesCat = true;
      if (selectedCategory === 'Pure Veg') {
        matchesCat = item.isVeg !== false;
      } else if (selectedCategory !== 'All') {
        matchesCat = item.category === selectedCategory;
      }

      const q = searchQuery.trim().toLowerCase();
      const matchesSearch =
        !q ||
        item.name.toLowerCase().includes(q) ||
        item.category.toLowerCase().includes(q) ||
        (item.description && item.description.toLowerCase().includes(q));
      return matchesCat && matchesSearch;
    });
  }, [menu, selectedCategory, searchQuery]);

  return (
    <div className="space-y-6 pb-20 sm:pb-6">
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-2 border-b border-slate-100">
        <div className="flex items-center gap-2.5 overflow-x-auto pb-1 no-scrollbar">
          {filterChips.map((chip) => {
            const isActive = selectedCategory === chip;
            return (
              <button
                key={chip}
                type="button"
                onClick={() => setSelectedCategory(isActive && chip !== 'All' ? 'All' : chip)}
                className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs sm:text-sm font-medium whitespace-nowrap border transition-all cursor-pointer ${
                  isActive
                    ? 'bg-rose-500 text-white border-rose-500 shadow-xs font-semibold'
                    : 'bg-white text-gray-600 border-gray-300 hover:bg-gray-50 hover:border-gray-400'
                }`}
              >
                {chip === 'Pure Veg' && <VegNonVegIcon isVeg={true} />}
                <span>{chip}</span>
                {isActive && chip !== 'All' && (
                  <XIcon className="w-3.5 h-3.5 ml-0.5 text-white/90" />
                )}
              </button>
            );
          })}
        </div>

        <div className="relative w-full lg:w-80 shrink-0">
          <SearchIcon className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search biryani, dosa, samosa, chai..."
            className="w-full pl-10 pr-9 py-2.5 rounded-xl bg-white border border-gray-300 focus:border-rose-500 focus:ring-2 focus:ring-rose-100 outline-none text-xs sm:text-sm transition-all"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 cursor-pointer"
            >
              <XIcon className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>

      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl sm:text-2xl font-extrabold text-slate-900 tracking-tight">
            {selectedCategory === 'All'
              ? 'Fresh Canteen Specials'
              : `${selectedCategory} Menu`}
          </h1>
          <p className="text-xs text-gray-500 mt-0.5">
            {filteredMenu.length} {filteredMenu.length === 1 ? 'dish' : 'dishes'} available for
            instant token pickup
          </p>
        </div>
      </div>

      {filteredMenu.length === 0 ? (
        <div className="bg-slate-50 rounded-3xl p-12 text-center border border-slate-200">
          <p className="text-base font-bold text-slate-800">No dishes match your filter</p>
          <p className="text-xs text-slate-500 mt-1">
            Try clearing the search query or switching back to &quot;All&quot;.
          </p>
          <button
            type="button"
            onClick={() => {
              setSelectedCategory('All');
              setSearchQuery('');
            }}
            className="mt-4 px-4 py-2 rounded-xl bg-rose-500 text-white text-xs font-bold cursor-pointer"
          >
            Reset Filters
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredMenu.map((item) => (
            <ZomatoMenuCard
              key={item.id}
              item={item}
              qtyInCart={cart[item.id] || 0}
              onUpdateCart={onUpdateCart}
            />
          ))}
        </div>
      )}

      {totalCartCount > 0 && (
        <div className="fixed bottom-4 inset-x-4 sm:inset-x-auto sm:right-6 sm:bottom-6 z-30">
          <button
            type="button"
            onClick={onOpenCart}
            className="w-full sm:w-auto flex items-center justify-between gap-6 px-5 py-3.5 rounded-2xl bg-slate-900 hover:bg-orange-600 text-white shadow-2xl border border-slate-700 transition-all cursor-pointer"
          >
            <div className="flex items-center gap-3">
              <span className="px-2.5 py-1 rounded-xl bg-yellow-300 text-slate-900 font-extrabold text-xs">
                {totalCartCount} {totalCartCount === 1 ? 'Item' : 'Items'}
              </span>
              <div className="text-left">
                <p className="text-[11px] text-slate-300">Estimated Total</p>
                <p className="text-sm font-extrabold">₹{grandTotal}</p>
              </div>
            </div>
            <span className="text-xs font-bold text-yellow-300 flex items-center gap-1">
              View Cart &amp; Pay →
            </span>
          </button>
        </div>
      )}
    </div>
  );
}
