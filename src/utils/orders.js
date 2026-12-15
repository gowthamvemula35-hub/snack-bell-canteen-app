import { FALLBACK_FOOD_IMAGE } from '../config/constants';


export const normalizeMenuItem = (item) => {
  const parsedPrep =
    typeof item.prepTimeMinutes === 'number' && item.prepTimeMinutes > 0
      ? Math.round(item.prepTimeMinutes)
      : parseInt(String(item.prepTime || '10').replace(/\D/g, ''), 10) || 10;

  const stockCount =
    typeof item.stockCount === 'number' && item.stockCount >= 0
      ? Math.floor(item.stockCount)
      : item.available === false
      ? 0
      : 20;

  const lowStockThreshold =
    typeof item.lowStockThreshold === 'number' && item.lowStockThreshold >= 0
      ? Math.floor(item.lowStockThreshold)
      : 5;

  const isAvailable = stockCount > 0 && item.available !== false;
  const resolvedImage = item.image || item.imageUrl || FALLBACK_FOOD_IMAGE;

  const rawNutr = item.nutrition || {};
  const calories =
    typeof rawNutr.calories === 'number' && !Number.isNaN(rawNutr.calories)
      ? Math.max(0, Math.round(rawNutr.calories))
      : 0;
  const protein =
    typeof rawNutr.protein === 'number' && !Number.isNaN(rawNutr.protein)
      ? Math.max(0, Math.round(rawNutr.protein))
      : 0;
  const carbs =
    typeof rawNutr.carbs === 'number' && !Number.isNaN(rawNutr.carbs)
      ? Math.max(0, Math.round(rawNutr.carbs))
      : 0;

  return {
    ...item,
    image: resolvedImage,
    imageUrl: resolvedImage,
    nutrition: { calories, protein, carbs },
    isVeg: typeof item.isVeg === 'boolean' ? item.isVeg : true,
    rating: item.rating || '4.5',
    prepTimeMinutes: parsedPrep,
    prepTime: `~${parsedPrep} mins`,
    stockCount,
    lowStockThreshold,
    available: isAvailable,
    promoTag: item.promoTag || '',
  };
};


export const normalizeOrder = (order) => {
  let lifecycleStatus = order.lifecycleStatus;
  if (!lifecycleStatus) {
    if (order.status === 'REDEEMED' || order.status === 'Picked Up') {
      lifecycleStatus = 'Picked Up';
    } else if (
      order.status === 'Preparing' ||
      order.status === 'Ready' ||
      order.status === 'Cancelled'
    ) {
      lifecycleStatus = order.status;
    } else {
      lifecycleStatus = 'Accepted';
    }
  }
  const isCompleted = lifecycleStatus === 'Picked Up' || lifecycleStatus === 'Cancelled';
  return {
    ...order,
    lifecycleStatus,
    status: isCompleted ? 'REDEEMED' : 'ACTIVE',
    estimatedPrepMinutes:
      typeof order.estimatedPrepMinutes === 'number' && order.estimatedPrepMinutes > 0
        ? order.estimatedPrepMinutes
        : 10,
  };
};


export const calculateOrderEstimatedPrep = (items = []) => {
  if (!items || items.length === 0) return 5;
  const maxItemPrep = Math.max(...items.map((i) => Number(i.prepTimeMinutes) || 8));
  const totalQty = items.reduce((sum, i) => sum + Number(i.qty || 1), 0);
  const multiItemBuffer = Math.min(
    5,
    Math.max(0, Math.floor((totalQty - 1) / 2) + (items.length > 1 ? 1 : 0))
  );
  return maxItemPrep + multiItemBuffer;
};


export const generateUniqueToken = (allOrders) => {
  const activeTokens = new Set(
    allOrders
      .map(normalizeOrder)
      .filter((order) => order.status === 'ACTIVE')
      .map((order) => String(order.token))
  );

  if (activeTokens.size >= 900) {
    return null;
  }

  let candidate;
  let attempts = 0;
  do {
    candidate = String(Math.floor(100 + Math.random() * 900));
    attempts++;
  } while (activeTokens.has(candidate) && attempts < 2000);

  if (activeTokens.has(candidate)) {
    for (let i = 100; i <= 999; i++) {
      if (!activeTokens.has(String(i))) return String(i);
    }
    return null;
  }

  return candidate;
};


export const formatDateTime = (isoString) => {
  if (!isoString) return '—';
  const d = new Date(isoString);
  return d.toLocaleString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  });
};
