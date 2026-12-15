import { useState } from 'react';
import { VegNonVegIcon } from '../common/VegNonVegIcon';
import { Edit3Icon, EyeIcon, PlusIcon, TrashIcon, UploadIcon, XIcon } from '../icons';
import { ZomatoMenuCard } from '../student/ZomatoMenuCard';
import { FALLBACK_FOOD_IMAGE, PHOTO_PRESETS } from '../../config/constants';
import { compressImageFileToDataUrl } from '../../utils/image';
import { normalizeMenuItem } from '../../utils/orders';


// ========================================================================
// 7B. ADMIN MENU & NUTRITION MANAGEMENT (LOCAL PHOTO UPLOAD + CRUD)
// ========================================================================
export function AdminMenuManager({ menu, setMenu, showToast }) {
  const [name, setName] = useState('');
  const [price, setPrice] = useState('');
  const [category, setCategory] = useState('Snacks');
  const [imageUrl, setImageUrl] = useState(PHOTO_PRESETS[0].url);
  const [promoTag, setPromoTag] = useState('Fresh Batch');
  const [prepTimeMinutes, setPrepTimeMinutes] = useState('10');
  const [calories, setCalories] = useState('280');
  const [protein, setProtein] = useState('8');
  const [carbs, setCarbs] = useState('35');
  const [description, setDescription] = useState('');
  const [isVeg, setIsVeg] = useState(true);
  const [available, setAvailable] = useState(true);

  // Edit Modal State
  const [editingDish, setEditingDish] = useState(null);

  const handleLocalPhotoPick = async (e, isEditMode = false) => {
    const file = e.target.files && e.target.files[0];
    if (!file) return;
    try {
      const dataUrl = await compressImageFileToDataUrl(file, 600, 0.8);
      if (isEditMode && editingDish) {
        setEditingDish((prev) => ({ ...prev, image: dataUrl, imageUrl: dataUrl }));
      } else {
        setImageUrl(dataUrl);
      }
      showToast('Local food photo loaded & compressed!', 'success');
    } catch (err) {
      showToast(err.message || 'Could not load selected image.', 'error');
    }
    e.target.value = '';
  };

  const handleAddItem = (e) => {
    e.preventDefault();
    const cleanName = name.trim();
    const numericPrice = Number(price);
    const numericPrep = Math.max(1, Math.round(Number(prepTimeMinutes) || 10));

    if (!cleanName) {
      showToast('Please enter a dish name.', 'error');
      return;
    }
    if (!numericPrice || numericPrice <= 0) {
      showToast('Please enter a valid price in ₹.', 'error');
      return;
    }

    const resolvedImg = imageUrl.trim() || FALLBACK_FOOD_IMAGE;
    const newDish = normalizeMenuItem({
      id: `item-${Date.now()}`,
      name: cleanName,
      price: Math.round(numericPrice),
      category: category.trim() || 'Snacks',
      image: resolvedImg,
      imageUrl: resolvedImg,
      promoTag: promoTag.trim(),
      prepTimeMinutes: numericPrep,
      prepTime: `~${numericPrep} mins`,
      stockCount: available ? 20 : 0,
      lowStockThreshold: 5,
      nutrition: {
        calories: Math.max(0, Math.round(Number(calories) || 0)),
        protein: Math.max(0, Math.round(Number(protein) || 0)),
        carbs: Math.max(0, Math.round(Number(carbs) || 0)),
      },
      description: description.trim() || 'Freshly prepared at Snack Bell campus kitchen.',
      isVeg,
      rating: '4.6',
      available,
    });

    setMenu((prev) => [newDish, ...prev]);
    setName('');
    setPrice('');
    setDescription('');
    showToast(`"${cleanName}" added to canteen menu!`, 'success');
  };

  const handleToggleAvailability = (id) => {
    setMenu((prev) =>
      prev.map((item) => {
        if (item.id !== id) return item;
        const nextAvail = !item.available;
        const nextStock = nextAvail && (item.stockCount ?? 0) === 0 ? 20 : item.stockCount;
        return { ...item, available: nextAvail, stockCount: nextStock };
      })
    );
    showToast('Item availability updated.', 'info');
  };

  const handleSaveEditDish = (e) => {
    e.preventDefault();
    if (!editingDish) return;
    const cleanName = editingDish.name.trim();
    const valPrice = Number(editingDish.price);
    const valPrep = Math.max(1, Math.round(Number(editingDish.prepTimeMinutes) || 10));
    if (!cleanName || !valPrice || valPrice <= 0) {
      showToast('Enter a valid dish name and positive price.', 'error');
      return;
    }
    const resolvedImg = (editingDish.image || editingDish.imageUrl || '').trim() || FALLBACK_FOOD_IMAGE;
    setMenu((prev) =>
      prev.map((item) =>
        item.id === editingDish.id
          ? normalizeMenuItem({
              ...item,
              name: cleanName,
              category: editingDish.category,
              price: Math.round(valPrice),
              prepTimeMinutes: valPrep,
              prepTime: `~${valPrep} mins`,
              image: resolvedImg,
              imageUrl: resolvedImg,
              promoTag: editingDish.promoTag || '',
              description: editingDish.description || item.description,
              isVeg: editingDish.isVeg,
              available: editingDish.available,
              stockCount: editingDish.available
                ? Math.max(1, item.stockCount || 20)
                : 0,
              nutrition: {
                calories: Math.max(0, Math.round(Number(editingDish.nutrition?.calories) || 0)),
                protein: Math.max(0, Math.round(Number(editingDish.nutrition?.protein) || 0)),
                carbs: Math.max(0, Math.round(Number(editingDish.nutrition?.carbs) || 0)),
              },
            })
          : item
      )
    );
    setEditingDish(null);
    showToast(`Updated "${cleanName}"!`, 'success');
  };

  const handleDeleteItem = (id, itemName) => {
    setMenu((prev) => prev.filter((item) => item.id !== id));
    showToast(`Removed "${itemName}" from menu.`, 'info');
  };

  const parsedPreviewPrep = Math.max(1, Math.round(Number(prepTimeMinutes) || 10));
  const previewItem = {
    id: 'preview',
    name: name.trim() || 'New Canteen Dish',
    price: Number(price) || 60,
    category: category || 'Snacks',
    image: imageUrl.trim() || FALLBACK_FOOD_IMAGE,
    imageUrl: imageUrl.trim() || FALLBACK_FOOD_IMAGE,
    promoTag: promoTag.trim(),
    prepTimeMinutes: parsedPreviewPrep,
    prepTime: `~${parsedPreviewPrep} mins`,
    stockCount: available ? 20 : 0,
    nutrition: {
      calories: Math.max(0, Math.round(Number(calories) || 0)),
      protein: Math.max(0, Math.round(Number(protein) || 0)),
      carbs: Math.max(0, Math.round(Number(carbs) || 0)),
    },
    description: description.trim() || 'Delicious freshly prepared dish served hot at counter.',
    isVeg,
    rating: '4.7',
    available,
  };

  return (
    <div className="space-y-8">
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 bg-white rounded-3xl border border-orange-100 shadow-sm p-6">
        <form onSubmit={handleAddItem} className="lg:col-span-2 space-y-4">
          <h3 className="text-lg font-extrabold text-slate-900 flex items-center gap-2">
            <PlusIcon className="w-5 h-5 text-orange-600" />
            <span>Add New Canteen Dish</span>
          </h3>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Dish Name *</label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Schezwan Paneer Wrap"
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-200 focus:bg-white focus:border-orange-500 outline-none text-xs font-semibold"
              />
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Price (₹) *</label>
                <input
                  type="number"
                  min="1"
                  value={price}
                  onChange={(e) => setPrice(e.target.value)}
                  placeholder="75"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-200 focus:bg-white focus:border-orange-500 outline-none text-xs font-semibold"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Category</label>
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  className="w-full px-3 py-2.5 rounded-xl bg-slate-50 border border-slate-200 focus:bg-white focus:border-orange-500 outline-none text-xs font-semibold"
                >
                  <option value="Snacks">Snacks</option>
                  <option value="Biryani">Biryani</option>
                  <option value="South Indian">South Indian</option>
                  <option value="North Indian">North Indian</option>
                  <option value="Beverages">Beverages</option>
                </select>
              </div>
            </div>
          </div>

          {/* 3-Column Nutritional Inputs */}
          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Calories (kcal)
              </label>
              <input
                type="number"
                min="0"
                value={calories}
                onChange={(e) => setCalories(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-200 focus:bg-white focus:border-orange-500 outline-none text-xs font-bold"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Protein (g)</label>
              <input
                type="number"
                min="0"
                value={protein}
                onChange={(e) => setProtein(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-200 focus:bg-white focus:border-orange-500 outline-none text-xs font-bold"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Carbohydrates (g)
              </label>
              <input
                type="number"
                min="0"
                value={carbs}
                onChange={(e) => setCarbs(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-200 focus:bg-white focus:border-orange-500 outline-none text-xs font-bold"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Prep Time (mins)
              </label>
              <input
                type="number"
                min="1"
                value={prepTimeMinutes}
                onChange={(e) => setPrepTimeMinutes(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-200 focus:bg-white focus:border-orange-500 outline-none text-xs font-bold"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Promo Tag</label>
              <input
                type="text"
                value={promoTag}
                onChange={(e) => setPromoTag(e.target.value)}
                placeholder="Bestseller"
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-200 focus:bg-white focus:border-orange-500 outline-none text-xs"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Upload Device Photo
              </label>
              <label className="w-full px-3.5 py-2.5 rounded-xl bg-orange-50 hover:bg-orange-100 border border-orange-300 text-orange-800 font-bold text-xs flex items-center justify-center gap-1.5 cursor-pointer transition-colors">
                <UploadIcon className="w-3.5 h-3.5" />
                <span>Choose Photo</span>
                <input
                  type="file"
                  accept="image/*"
                  onChange={(e) => handleLocalPhotoPick(e, false)}
                  className="hidden"
                />
              </label>
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">
              Or Image URL / Data URL
            </label>
            <input
              type="text"
              value={imageUrl}
              onChange={(e) => setImageUrl(e.target.value)}
              placeholder="https://images.unsplash.com/... or pick a local file above"
              className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-200 focus:bg-white focus:border-orange-500 outline-none text-xs"
            />
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-[11px] font-bold text-slate-500 mr-1">Quick Photo Presets:</span>
            {PHOTO_PRESETS.map((preset) => (
              <button
                key={preset.label}
                type="button"
                onClick={() => setImageUrl(preset.url)}
                className="px-2.5 py-1 rounded-lg bg-orange-50 hover:bg-orange-100 text-orange-800 text-[11px] font-semibold cursor-pointer"
              >
                {preset.label}
              </button>
            ))}
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">
              Short Description
            </label>
            <input
              type="text"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Crispy, spicy, served with mint chutney..."
              className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-200 focus:bg-white focus:border-orange-500 outline-none text-xs"
            />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-4 pt-1">
            <div className="flex items-center gap-4 text-xs font-bold">
              <label className="inline-flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={isVeg}
                  onChange={(e) => setIsVeg(e.target.checked)}
                  className="rounded text-emerald-600"
                />
                <span>Pure Veg</span>
              </label>

              <label className="inline-flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={available}
                  onChange={(e) => setAvailable(e.target.checked)}
                  className="rounded text-orange-600"
                />
                <span>In Stock</span>
              </label>
            </div>

            <button
              type="submit"
              className="px-6 py-2.5 rounded-2xl bg-orange-600 hover:bg-orange-700 text-white font-bold text-xs shadow-md shadow-orange-200 cursor-pointer"
            >
              + Add to Canteen Menu
            </button>
          </div>
        </form>

        <div className="space-y-2">
          <div className="flex items-center gap-1.5 text-xs font-bold text-slate-500">
            <EyeIcon className="w-4 h-4 text-orange-600" />
            <span>Live Student Card Preview</span>
          </div>
          <ZomatoMenuCard item={previewItem} qtyInCart={0} isPreview={true} />
        </div>
      </div>

      {/* Menu Management Table (Clean columns: Dish, Prep Time, Nutrition, Price, Status, Actions) */}
      <div className="bg-white rounded-3xl border border-orange-100 shadow-sm overflow-hidden">
        <div className="p-5 border-b border-slate-100">
          <h3 className="text-base font-extrabold text-slate-900">
            Menu &amp; Nutrition Catalog ({menu.length} Items)
          </h3>
          <p className="text-xs text-slate-500">
            Click Edit to update photo, macros, prep time, or pricing.
          </p>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                <th className="py-3.5 px-4">Dish</th>
                <th className="py-3.5 px-4">Prep Time</th>
                <th className="py-3.5 px-4">Nutrition</th>
                <th className="py-3.5 px-4">Price (₹)</th>
                <th className="py-3.5 px-4">Status</th>
                <th className="py-3.5 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-xs">
              {menu.map((item) => {
                const isOutOfStock = (item.stockCount ?? 0) === 0 || !item.available;
                const nutr = item.nutrition || { calories: 0, protein: 0, carbs: 0 };
                return (
                  <tr key={item.id} className="hover:bg-orange-50/30 transition-colors">
                    <td className="py-3.5 px-4">
                      <div className="flex items-center gap-3">
                        <img
                          src={item.image || item.imageUrl || FALLBACK_FOOD_IMAGE}
                          alt={item.name}
                          onError={(e) => {
                            e.currentTarget.src = FALLBACK_FOOD_IMAGE;
                          }}
                          className="w-11 h-11 rounded-xl object-cover border border-slate-200 shrink-0"
                        />
                        <div>
                          <div className="flex items-center gap-1.5">
                            <VegNonVegIcon isVeg={item.isVeg !== false} />
                            <span className="font-bold text-slate-900">{item.name}</span>
                          </div>
                          <span className="text-[11px] text-slate-500">{item.category}</span>
                        </div>
                      </div>
                    </td>

                    <td className="py-3.5 px-4 font-semibold text-slate-700">
                      ⏱ ~{item.prepTimeMinutes || 10} mins
                    </td>

                    <td className="py-3.5 px-4 font-semibold text-slate-600">
                      {nutr.calories} kcal • {nutr.protein}g P • {nutr.carbs}g C
                    </td>

                    <td className="py-3.5 px-4 font-extrabold text-slate-900">₹{item.price}</td>

                    <td className="py-3.5 px-4">
                      <button
                        type="button"
                        onClick={() => handleToggleAvailability(item.id)}
                        className={`px-3 py-1 rounded-full text-[11px] font-bold transition-colors cursor-pointer ${
                          !isOutOfStock
                            ? 'bg-emerald-100 text-emerald-800 hover:bg-emerald-200'
                            : 'bg-red-100 text-red-700 hover:bg-red-200'
                        }`}
                      >
                        {!isOutOfStock ? 'In Stock' : 'Sold Out'}
                      </button>
                    </td>

                    <td className="py-3.5 px-4 text-right">
                      <div className="inline-flex items-center justify-end gap-1.5">
                        <button
                          type="button"
                          onClick={() =>
                            setEditingDish({
                              ...item,
                              nutrition: { ...nutr },
                            })
                          }
                          title="Edit Dish"
                          className="p-1.5 rounded-xl text-slate-500 hover:text-orange-600 hover:bg-orange-50 cursor-pointer"
                        >
                          <Edit3Icon className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteItem(item.id, item.name)}
                          title="Delete Dish"
                          className="p-1.5 rounded-xl text-slate-400 hover:text-red-600 hover:bg-red-50 cursor-pointer"
                        >
                          <TrashIcon className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Edit Dish Modal */}
      {editingDish && (
        <div
          onClick={() => setEditingDish(null)}
          className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-white rounded-3xl max-w-lg w-full p-6 shadow-2xl border border-orange-100 space-y-4 my-auto max-h-[90vh] overflow-y-auto"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-extrabold text-slate-900">Edit Menu Dish</h3>
              <button
                type="button"
                onClick={() => setEditingDish(null)}
                className="p-1.5 rounded-xl text-slate-400 hover:text-slate-700 cursor-pointer"
              >
                <XIcon className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveEditDish} className="space-y-4 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Dish Name</label>
                  <input
                    type="text"
                    value={editingDish.name}
                    onChange={(e) =>
                      setEditingDish((prev) => ({ ...prev, name: e.target.value }))
                    }
                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-200 font-semibold"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Price (₹)</label>
                  <input
                    type="number"
                    min="1"
                    value={editingDish.price}
                    onChange={(e) =>
                      setEditingDish((prev) => ({ ...prev, price: e.target.value }))
                    }
                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-200 font-semibold"
                  />
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Calories (kcal)</label>
                  <input
                    type="number"
                    min="0"
                    value={editingDish.nutrition?.calories ?? 0}
                    onChange={(e) =>
                      setEditingDish((prev) => ({
                        ...prev,
                        nutrition: { ...prev.nutrition, calories: e.target.value },
                      }))
                    }
                    className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 font-bold"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Protein (g)</label>
                  <input
                    type="number"
                    min="0"
                    value={editingDish.nutrition?.protein ?? 0}
                    onChange={(e) =>
                      setEditingDish((prev) => ({
                        ...prev,
                        nutrition: { ...prev.nutrition, protein: e.target.value },
                      }))
                    }
                    className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 font-bold"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Carbs (g)</label>
                  <input
                    type="number"
                    min="0"
                    value={editingDish.nutrition?.carbs ?? 0}
                    onChange={(e) =>
                      setEditingDish((prev) => ({
                        ...prev,
                        nutrition: { ...prev.nutrition, carbs: e.target.value },
                      }))
                    }
                    className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 font-bold"
                  />
                </div>
              </div>

              <div className="flex items-center gap-3">
                <img
                  src={editingDish.image || editingDish.imageUrl || FALLBACK_FOOD_IMAGE}
                  alt={editingDish.name}
                  className="w-16 h-16 rounded-2xl object-cover border border-slate-200 shrink-0"
                />
                <div className="flex-1 space-y-1.5">
                  <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-orange-50 hover:bg-orange-100 border border-orange-300 text-orange-800 font-bold cursor-pointer">
                    <UploadIcon className="w-3.5 h-3.5" />
                    <span>Replace Local Photo</span>
                    <input
                      type="file"
                      accept="image/*"
                      onChange={(e) => handleLocalPhotoPick(e, true)}
                      className="hidden"
                    />
                  </label>
                  <input
                    type="text"
                    value={editingDish.image || editingDish.imageUrl || ''}
                    onChange={(e) =>
                      setEditingDish((prev) => ({
                        ...prev,
                        image: e.target.value,
                        imageUrl: e.target.value,
                      }))
                    }
                    placeholder="Image URL"
                    className="w-full px-3 py-1.5 rounded-xl bg-slate-50 border border-slate-200"
                  />
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setEditingDish(null)}
                  className="px-4 py-2 rounded-xl text-slate-600 hover:bg-slate-100 font-bold cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-orange-600 hover:bg-orange-700 text-white font-bold cursor-pointer"
                >
                  Save Dish Changes
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
