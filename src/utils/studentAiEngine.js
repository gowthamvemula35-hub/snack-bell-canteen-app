import { normalizeMenuItem, normalizeOrder } from './orders';


export const runStudentAiEngine = (query, { menu, orders, cart, session }) => {
  const q = query.trim().toLowerCase();
  const normalizedMenu = menu.map(normalizeMenuItem);
  const inStockMenu = normalizedMenu.filter((m) => m.available && (m.stockCount ?? 0) > 0);
  const outOfStockMenu = normalizedMenu.filter((m) => !m.available || (m.stockCount ?? 0) <= 0);
  const normalizedOrders = orders.map(normalizeOrder);
  const activeQueueCount = normalizedOrders.filter((o) => o.status === 'ACTIVE').length;
  const queueWaitMins = activeQueueCount * 2;

  const formatMacroLine = (m) =>
    `Calories: ${m.nutrition.calories} kcal | Protein: ${m.nutrition.protein}g | Carbs: ${m.nutrition.carbs}g`;

  const findDishByPhrase = (phrase) => {
    const clean = phrase
      .toLowerCase()
      .replace(/[^a-z0-9\s]/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();
    if (!clean) return null;

    // 1. Direct substring match
    const exact = normalizedMenu.find(
      (m) =>
        clean.includes(m.name.toLowerCase().replace(/[^a-z0-9\s]/g, ' ').trim()) ||
        m.name
          .toLowerCase()
          .replace(/\([^)]*\)/g, '')
          .trim()
          .split(/\s+/)
          .filter((w) => w.length > 2)
          .every((w) => clean.includes(w))
    );
    if (exact) return exact;

    // 2. Singularized keyword match (e.g. "samosas" -> "samosa", "dosas" -> "dosa")
    const tokens = clean
      .split(/\s+/)
      .map((w) => (w.endsWith('s') && w.length > 3 ? w.slice(0, -1) : w))
      .filter(
        (w) =>
          w.length > 2 &&
          ![
            'the',
            'and',
            'for',
            'how',
            'much',
            'many',
            'what',
            'are',
            'is',
            'in',
            'of',
            'total',
            'calorie',
            'calories',
            'kcal',
            'protein',
            'carb',
            'carbs',
            'carbohydrate',
            'carbohydrates',
            'macro',
            'macros',
            'nutrition',
            'nutritional',
            'value',
            'values',
            'info',
            'pcs',
            'piece',
            'pieces',
          ].includes(w)
      );

    if (tokens.length === 0) return null;

    let bestMatch = null;
    let bestScore = 0;
    normalizedMenu.forEach((m) => {
      const dishWords = m.name
        .toLowerCase()
        .replace(/[^a-z0-9\s]/g, ' ')
        .split(/\s+/)
        .map((w) => (w.endsWith('s') && w.length > 3 ? w.slice(0, -1) : w));
      let score = 0;
      tokens.forEach((t) => {
        if (dishWords.includes(t)) score += 2;
        else if (dishWords.some((dw) => dw.includes(t) || t.includes(dw))) score += 1;
      });
      if (score > bestScore) {
        bestScore = score;
        bestMatch = m;
      }
    });

    return bestScore >= 2 ? bestMatch : null;
  };

  const hasNutritionKeyword =
    q.includes('calorie') ||
    q.includes('kcal') ||
    q.includes('protein') ||
    q.includes('carb') ||
    q.includes('macro') ||
    q.includes('nutrition') ||
    q.includes('workout') ||
    q.includes('gym') ||
    q.includes('diet') ||
    q.includes('light');

  // ----------------------------------------------------------------------
  // A. MULTI-ITEM NUTRITIONAL TOTALS (e.g., "Total calories and carbs for 2 Samosas and 1 Cold Coffee")
  // ----------------------------------------------------------------------
  const wordToNum = { one: 1, two: 2, three: 3, four: 4, five: 5, six: 6 };
  const isMultiItemQuery =
    hasNutritionKeyword &&
    (q.includes('total') ||
      q.includes('combined') ||
      q.includes('together') ||
      /\b(\d+|one|two|three|four|five)\s+[a-z]+/.test(q));

  if (isMultiItemQuery) {
    const stripped = q
      .replace(
        /^(what is the |what are the |calculate |get |show |give me )?(total|combined)?\s*(calories|kcal|protein|carbs|carbohydrates|macros|nutrition)(\s+(and|&|,)\s*(calories|kcal|protein|carbs|carbohydrates|macros|nutrition))*\s*(for|of|in)?\s*/i,
        ''
      )
      .trim();

    const rawParts = stripped.split(/\s*(?:,|\+|&|\band\b)\s*/i).filter(Boolean);
    const parsedLines = [];

    rawParts.forEach((part) => {
      const qtyMatch = part.match(/^(?:(\d+)|(one|two|three|four|five|six))\s+(.+)$/i);
      const qty = qtyMatch
        ? qtyMatch[1]
          ? Math.max(1, parseInt(qtyMatch[1], 10))
          : wordToNum[qtyMatch[2].toLowerCase()] || 1
        : 1;
      const dishPhrase = qtyMatch ? qtyMatch[3] : part;
      const matchedDish = findDishByPhrase(dishPhrase);
      if (matchedDish) {
        const existing = parsedLines.find((l) => l.dish.id === matchedDish.id);
        if (existing) {
          existing.qty += qty;
        } else {
          parsedLines.push({ dish: matchedDish, qty });
        }
      }
    });

    if (parsedLines.length >= 2 || (parsedLines.length === 1 && parsedLines[0].qty > 1)) {
      let totalCal = 0;
      let totalPro = 0;
      let totalCarb = 0;
      let totalPrice = 0;

      const breakdownLines = parsedLines.map(({ dish, qty }) => {
        const c = dish.nutrition.calories * qty;
        const p = dish.nutrition.protein * qty;
        const cb = dish.nutrition.carbs * qty;
        const pr = dish.price * qty;
        totalCal += c;
        totalPro += p;
        totalCarb += cb;
        totalPrice += pr;
        const stockTag =
          dish.available && (dish.stockCount ?? 0) > 0 ? 'In Stock' : 'Sold Out';
        return `• ${qty}× ${dish.name} (₹${pr} • ${stockTag}): ${c} kcal | ${p}g P | ${cb}g C`;
      });

      const recommendedInStock = parsedLines
        .map((l) => l.dish)
        .filter((d) => d.available && (d.stockCount ?? 0) > 0);

      return {
        text:
          `🧮 Combined Nutritional Breakdown:\n` +
          `${breakdownLines.join('\n')}\n\n` +
          `📊 Combined Total (₹${totalPrice}):\n` +
          `Calories: ${totalCal} kcal | Protein: ${totalPro}g | Carbs: ${totalCarb}g`,
        recommendedItems: recommendedInStock,
      };
    }
  }

  // ----------------------------------------------------------------------
  // B. GOAL-BASED NUTRITIONAL FILTERING (High-Protein, Post-Workout, Low-Calorie, Low-Carb)
  // ----------------------------------------------------------------------
  const priceCapMatch = q.match(/(?:under|below|less than|<|within|max)\s*₹?\s*(\d+)/);
  const maxPriceCap = priceCapMatch ? Number(priceCapMatch[1]) : null;
  const wantsSnackOnly = q.includes('snack');

  if (
    q.includes('high protein') ||
    q.includes('high-protein') ||
    q.includes('protein rich') ||
    q.includes('more protein') ||
    q.includes('post-workout') ||
    q.includes('post workout') ||
    q.includes('workout') ||
    q.includes('gym') ||
    q.includes('muscle')
  ) {
    let pool = inStockMenu;
    if (maxPriceCap !== null) {
      const underBudget = pool.filter((m) => m.price <= maxPriceCap);
      if (underBudget.length > 0) pool = underBudget;
    }
    if (wantsSnackOnly) {
      const snackPool = pool.filter((m) => m.category === 'Snacks');
      if (snackPool.length > 0) pool = snackPool;
    }

    const rankedProtein = [...pool]
      .sort(
        (a, b) =>
          b.nutrition.protein - a.nutrition.protein ||
          a.nutrition.calories - b.nutrition.calories
      )
      .slice(0, 3);

    if (rankedProtein.length === 0) {
      return {
        text: 'All items are currently sold out at the counter. Check back soon!',
        recommendedItems: [],
      };
    }

    const lines = rankedProtein.map(
      (m) => `• ${m.name} — ₹${m.price} (In Stock)\n  ${formatMacroLine(m)}`
    );

    return {
      text:
        `💪 Top High-Protein Picks${maxPriceCap ? ` Under ₹${maxPriceCap}` : ''}:\n` +
        lines.join('\n'),
      recommendedItems: rankedProtein,
    };
  }

  if (
    q.includes('low calorie') ||
    q.includes('low-calorie') ||
    q.includes('low cal') ||
    q.includes('light') ||
    q.includes('diet') ||
    q.includes('weight loss') ||
    q.includes('fewest calories')
  ) {
    let pool = inStockMenu;
    if (maxPriceCap !== null) {
      const underBudget = pool.filter((m) => m.price <= maxPriceCap);
      if (underBudget.length > 0) pool = underBudget;
    }

    const rankedLowCal = [...pool]
      .sort((a, b) => a.nutrition.calories - b.nutrition.calories)
      .slice(0, 3);

    if (rankedLowCal.length === 0) {
      return {
        text: 'No low-calorie items are currently in stock right now.',
        recommendedItems: [],
      };
    }

    const lines = rankedLowCal.map(
      (m) => `• ${m.name} — ₹${m.price} (In Stock)\n  ${formatMacroLine(m)}`
    );

    return {
      text: `🥗 Lightest Low-Calorie Options In Stock:\n${lines.join('\n')}`,
      recommendedItems: rankedLowCal,
    };
  }

  if (q.includes('low carb') || q.includes('low-carb') || q.includes('less carb')) {
    const rankedLowCarb = [...inStockMenu]
      .sort((a, b) => a.nutrition.carbs - b.nutrition.carbs)
      .slice(0, 3);

    const lines = rankedLowCarb.map(
      (m) => `• ${m.name} — ₹${m.price} (In Stock)\n  ${formatMacroLine(m)}`
    );

    return {
      text: `🌿 Lowest-Carb Options Available Now:\n${lines.join('\n')}`,
      recommendedItems: rankedLowCarb,
    };
  }

  // ----------------------------------------------------------------------
  // C. SPECIFIC ITEM MACROS LOOKUP (e.g., "How much protein is in Paneer Tikka Roll?")
  // ----------------------------------------------------------------------
  if (hasNutritionKeyword) {
    const targetDish = findDishByPhrase(q);
    if (targetDish) {
      const isAvail = targetDish.available && (targetDish.stockCount ?? 0) > 0;
      const stockStatus = isAvail
        ? `In Stock (${targetDish.stockCount} left)`
        : 'Currently Sold Out';
      return {
        text:
          `🍽️ ${targetDish.name} — ₹${targetDish.price} (${stockStatus})\n` +
          `${formatMacroLine(targetDish)}\n` +
          `⏱ Est. Prep: ~${targetDish.prepTimeMinutes || 10} mins`,
        recommendedItems: isAvail ? [targetDish] : [],
      };
    }

    // General macros overview across the menu
    const overview = normalizedMenu
      .slice(0, 5)
      .map(
        (m) =>
          `• ${m.name} (₹${m.price} • ${
            m.available && (m.stockCount ?? 0) > 0 ? 'In Stock' : 'Sold Out'
          }): ${m.nutrition.calories} kcal | ${m.nutrition.protein}g P | ${m.nutrition.carbs}g C`
      )
      .join('\n');
    return {
      text: `📊 Canteen Menu Nutrition Overview:\n${overview}`,
      recommendedItems: inStockMenu.slice(0, 3),
    };
  }

  // Canteen Hours / Timings Query
  if (
    q.includes('hour') ||
    q.includes('timing') ||
    (q.includes('time') && (q.includes('open') || q.includes('close') || q.includes('canteen'))) ||
    (q.includes('when') && (q.includes('open') || q.includes('close'))) ||
    q.includes('schedule')
  ) {
    return {
      text:
        '🕒 SNACK BELL Canteen Hours:\n• Working Days (Mon – Sat): 8:00 AM – 6:00 PM\n• Sundays & Public Holidays: Closed\n• Instant UPI & 3-digit token pickup is active all day during working hours!',
      recommendedItems: [],
    };
  }

  // Live Order Token Status Query
  if (
    q.includes('token') ||
    q.includes('order status') ||
    q.includes('my order') ||
    q.includes('where is my') ||
    q.includes('track')
  ) {
    if (!session) {
      return {
        text: '🔐 Log in with your ACEEC Roll Number (e.g., 23AG1A0501) to track your live 3-digit pickup token status!',
        recommendedItems: [],
      };
    }
    if (session.role === 'admin') {
      const activeList = normalizedOrders.filter((o) => o.status === 'ACTIVE');
      return {
        text:
          activeList.length === 0
            ? '✅ Counter queue is currently clear — 0 active student tokens pending.'
            : `🎫 Active Student Tokens (${activeList.length}):\n` +
              activeList
                .slice(0, 5)
                .map((o) => `• #${o.token} (${o.collegeId}) — ${o.lifecycleStatus}`)
                .join('\n'),
        recommendedItems: [],
      };
    }

    const myActiveOrders = normalizedOrders.filter(
      (o) => o.collegeId === session.id && o.status === 'ACTIVE'
    );
    if (myActiveOrders.length === 0) {
      const pastCount = normalizedOrders.filter((o) => o.collegeId === session.id).length;
      return {
        text:
          pastCount > 0
            ? `You have no active tokens right now (${pastCount} completed order${
                pastCount === 1 ? '' : 's'
              } in history). Order from the menu to generate a new 3-digit token!`
            : 'You have no active orders yet. Add any dish to your cart and pay via UPI to get an instant 3-digit pickup token!',
        recommendedItems: inStockMenu.slice(0, 2),
      };
    }

    const statusLines = myActiveOrders.map((o) => {
      const stageNote =
        o.lifecycleStatus === 'Ready'
          ? '🟢 READY AT COUNTER — Show token now!'
          : o.lifecycleStatus === 'Preparing'
          ? `🟠 Preparing in kitchen (Est. ~${o.estimatedPrepMinutes} mins)`
          : `🟡 Accepted in queue (Est. ~${o.estimatedPrepMinutes} mins)`;
      return `• Token #${o.token}: ${stageNote}`;
    });

    return {
      text: `🎫 Live Token Status for ${session.id}:\n${statusLines.join('\n')}`,
      recommendedItems: [],
    };
  }

  // Live Stock / Availability Status Query
  if (
    q.includes('stock') ||
    q.includes('available') ||
    q.includes('availability') ||
    q.includes('sold out')
  ) {
    const soldOutNames =
      outOfStockMenu.length > 0
        ? outOfStockMenu.map((m) => m.name).join(', ')
        : 'None — everything is available!';
    return {
      text: `📦 Live Canteen Availability:\n• In Stock: ${inStockMenu.length} of ${menu.length} dishes\n• Sold Out: ${soldOutNames}`,
      recommendedItems: inStockMenu.slice(0, 3),
    };
  }

  // Menu Prices & Prep Times Overview
  if (q.includes('price') || q.includes('menu') || q.includes('prep')) {
    const summaryLines = menu
      .slice(0, 6)
      .map(
        (m) =>
          `• ${m.name}: ₹${m.price} (~${m.prepTimeMinutes || 10}m) — ${
            m.available && (m.stockCount ?? 0) > 0 ? 'In Stock' : 'Sold Out'
          }`
      )
      .join('\n');
    return {
      text: `📋 Menu Prices & Prep Times:\n${summaryLines}`,
      recommendedItems: inStockMenu.slice(0, 3),
    };
  }

  // Cart Upsell / Complete My Meal
  if (q.includes('complete my meal') || q.includes('upsell') || q.includes('pair with')) {
    const cartIds = new Set(Object.keys(cart || {}));
    const cartDishObjs = menu.filter((m) => cartIds.has(m.id));
    const hasBeverage = cartDishObjs.some((m) => m.category === 'Beverages');
    const hasMain = cartDishObjs.some((m) =>
      ['Biryani', 'South Indian', 'North Indian'].includes(m.category)
    );

    let suggested = [];
    let reason = '';
    if (cartDishObjs.length === 0) {
      suggested = inStockMenu.slice(0, 3);
      reason = 'Your tray is currently empty! Here are our top campus picks to get started:';
    } else if (!hasBeverage) {
      suggested = inStockMenu.filter((m) => m.category === 'Beverages').slice(0, 2);
      if (suggested.length === 0) {
        suggested = inStockMenu.filter((m) => !cartIds.has(m.id)).slice(0, 2);
      }
      reason = `Pair your ${cartDishObjs[0].name} with a refreshing drink from the counter:`;
    } else if (!hasMain) {
      suggested = inStockMenu
        .filter((m) => !cartIds.has(m.id) && m.category !== 'Beverages')
        .slice(0, 2);
      reason = `Round out your ${cartDishObjs[0].name} with a hearty bite:`;
    } else {
      suggested = inStockMenu
        .filter((m) => !cartIds.has(m.id) && m.category === 'Snacks')
        .slice(0, 2);
      if (suggested.length === 0) {
        suggested = inStockMenu.filter((m) => !cartIds.has(m.id)).slice(0, 2);
      }
      reason = 'Add a quick crispy side to complete your combo:';
    }

    return {
      text: `${reason} (Active orders: ${activeQueueCount}).`,
      recommendedItems: suggested,
    };
  }

  // Rush-Hour / Quick Prep Filter (< X mins)
  const timeMatch = q.match(/(?:under|less than|<|within|in)\s*(\d+)\s*min/);
  if (
    timeMatch ||
    q.includes('fast') ||
    q.includes('quick') ||
    q.includes('rush') ||
    q.includes('between classes') ||
    q.includes('ready in')
  ) {
    const maxMins = timeMatch ? Number(timeMatch[1]) : 5;
    const fastItems = inStockMenu
      .filter((m) => (m.prepTimeMinutes || 10) <= maxMins)
      .sort((a, b) => (a.prepTimeMinutes || 10) - (b.prepTimeMinutes || 10));

    if (fastItems.length === 0) {
      const fastest = [...inStockMenu]
        .sort((a, b) => (a.prepTimeMinutes || 10) - (b.prepTimeMinutes || 10))
        .slice(0, 3);
      return {
        text: `Nothing is strictly ≤${maxMins} mins right now, but here are our fastest available items (~+${queueWaitMins}m queue load):`,
        recommendedItems: fastest,
      };
    }

    return {
      text: `⚡ Found ${fastItems.length} item${
        fastItems.length === 1 ? '' : 's'
      } ready in ≤${maxMins} mins! Tap [+ Add] below:`,
      recommendedItems: fastItems.slice(0, 4),
    };
  }

  // Budget Filter
  const priceMatch = q.match(/(?:under|below|less than|<|within|max)\s*₹?\s*(\d+)/);
  if (priceMatch || q.includes('budget') || q.includes('cheap') || q.includes('affordable')) {
    const maxPrice = priceMatch ? Number(priceMatch[1]) : 60;
    const budgetItems = inStockMenu
      .filter((m) => m.price <= maxPrice)
      .sort((a, b) => a.price - b.price);

    if (budgetItems.length === 0) {
      const cheapest = [...inStockMenu].sort((a, b) => a.price - b.price).slice(0, 3);
      return {
        text: `No in-stock dishes are under ₹${maxPrice}, so here are our most budget-friendly options:`,
        recommendedItems: cheapest,
      };
    }

    return {
      text: `💸 Here are ${budgetItems.length} in-stock picks under ₹${maxPrice}:`,
      recommendedItems: budgetItems.slice(0, 4),
    };
  }

  // Today's Best / Bestsellers
  if (
    q.includes('best') ||
    q.includes('popular') ||
    q.includes('top') ||
    q.includes('recommend') ||
    q.includes('special')
  ) {
    const salesMap = {};
    orders.forEach((o) =>
      (o.items || []).forEach((line) => {
        salesMap[line.id] = (salesMap[line.id] || 0) + Number(line.qty || 0);
      })
    );
    const ranked = [...inStockMenu]
      .sort(
        (a, b) =>
          (salesMap[b.id] || 0) - (salesMap[a.id] || 0) ||
          parseFloat(b.rating || '4.5') - parseFloat(a.rating || '4.5')
      )
      .slice(0, 3);

    return {
      text: `🔥 Today's highest-rated & top-ordered campus favorites:`,
      recommendedItems: ranked,
    };
  }

  // Keyword Search
  const keywordMatches = inStockMenu.filter(
    (m) =>
      q.includes(m.name.toLowerCase()) ||
      m.name.toLowerCase().split(/\s+/).some((w) => w.length > 3 && q.includes(w)) ||
      q.includes(m.category.toLowerCase()) ||
      (q.includes('drink') && m.category === 'Beverages') ||
      (q.includes('coffee') && m.name.toLowerCase().includes('coffee')) ||
      (q.includes('tea') && m.name.toLowerCase().includes('chai')) ||
      (q.includes('spicy') && ['Snacks', 'North Indian', 'Biryani'].includes(m.category))
  );

  if (keywordMatches.length > 0) {
    return {
      text: `Here is what's fresh & in stock matching "${query.trim()}":`,
      recommendedItems: keywordMatches.slice(0, 4),
    };
  }

  if (/^(hi|hello|hey|yo|hola|namaste|who are you|snacksy)\b/.test(q)) {
    return {
      text: `👋 Hey! I'm Snacksy, your SNACK BELL campus canteen assistant! Ask me about dish calories & protein, prep times, budget combos, canteen hours, or your pickup token.`,
      recommendedItems: inStockMenu.slice(0, 3),
    };
  }

  return {
    text: `I'm Snacksy! I can help with dish calories & protein ("High-protein under ₹60"), prep speed ("Fast (< 6m)"), budget picks ("Under ₹60"), canteen hours, or your token status! Try one of these:`,
    recommendedItems: inStockMenu.slice(0, 3),
  };
};
