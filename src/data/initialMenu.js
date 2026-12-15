
export const INITIAL_MENU = [
  {
    id: 'item-1',
    name: 'Hyderabadi Veg Biryani',
    category: 'Biryani',
    price: 85,
    available: true,
    stockCount: 24,
    lowStockThreshold: 5,
    isVeg: true,
    rating: '4.6',
    prepTimeMinutes: 12,
    prepTime: '~12 mins',
    promoTag: 'Combo ₹10 OFF',
    nutrition: { calories: 420, protein: 11, carbs: 64 },
    image:
      'https://images.unsplash.com/photo-1563379091339-03b21ab4a4f8?auto=format&fit=crop&w=800&q=80',
    imageUrl:
      'https://images.unsplash.com/photo-1563379091339-03b21ab4a4f8?auto=format&fit=crop&w=800&q=80',
    description:
      'Aromatic basmati rice dum-cooked with spiced paneer, vegetables, mint & served with raita.',
  },
  {
    id: 'item-2',
    name: 'Crispy Masala Dosa',
    category: 'South Indian',
    price: 65,
    available: true,
    stockCount: 18,
    lowStockThreshold: 5,
    isVeg: true,
    rating: '4.7',
    prepTimeMinutes: 10,
    prepTime: '~10 mins',
    promoTag: 'Bestseller',
    nutrition: { calories: 340, protein: 7, carbs: 52 },
    image:
      'https://images.unsplash.com/photo-1668236543090-82eba5ee5976?auto=format&fit=crop&w=800&q=80',
    imageUrl:
      'https://images.unsplash.com/photo-1668236543090-82eba5ee5976?auto=format&fit=crop&w=800&q=80',
    description:
      'Golden roasted rice crepe stuffed with spiced potato masala, coconut chutney & hot sambar.',
  },
  {
    id: 'item-3',
    name: 'Punjabi Samosa (2 pcs)',
    category: 'Snacks',
    price: 25,
    available: true,
    stockCount: 30,
    lowStockThreshold: 8,
    isVeg: true,
    rating: '4.5',
    prepTimeMinutes: 5,
    prepTime: '~5 mins',
    promoTag: 'Fresh Batch',
    nutrition: { calories: 280, protein: 5, carbs: 34 },
    image:
      'https://images.unsplash.com/photo-1601050690597-df0568f70950?auto=format&fit=crop&w=800&q=80',
    imageUrl:
      'https://images.unsplash.com/photo-1601050690597-df0568f70950?auto=format&fit=crop&w=800&q=80',
    description:
      'Crispy golden pastry stuffed with spiced potatoes & green peas, paired with tamarind chutney.',
  },
  {
    id: 'item-4',
    name: 'Mumbai Vada Pav',
    category: 'Snacks',
    price: 30,
    available: true,
    stockCount: 4,
    lowStockThreshold: 5,
    isVeg: true,
    rating: '4.4',
    prepTimeMinutes: 6,
    prepTime: '~6 mins',
    promoTag: 'Campus Fav',
    nutrition: { calories: 295, protein: 6, carbs: 44 },
    image:
      'https://images.unsplash.com/photo-1606491956689-2ea866880c84?auto=format&fit=crop&w=800&q=80',
    imageUrl:
      'https://images.unsplash.com/photo-1606491956689-2ea866880c84?auto=format&fit=crop&w=800&q=80',
    description:
      'Spicy batata vada tucked inside butter-toasted pav with dry garlic chutney & fried chilli.',
  },
  {
    id: 'item-5',
    name: 'Paneer Tikka Roll',
    category: 'Snacks',
    price: 80,
    available: true,
    stockCount: 14,
    lowStockThreshold: 5,
    isVeg: true,
    rating: '4.6',
    prepTimeMinutes: 11,
    prepTime: '~11 mins',
    promoTag: 'Bestseller',
    nutrition: { calories: 390, protein: 18, carbs: 38 },
    image:
      'https://images.unsplash.com/photo-1626700051175-6818013e1d4f?auto=format&fit=crop&w=800&q=80',
    imageUrl:
      'https://images.unsplash.com/photo-1626700051175-6818013e1d4f?auto=format&fit=crop&w=800&q=80',
    description:
      'Char-grilled smoky cottage cheese cubes wrapped in flaky paratha with mint chutney & onions.',
  },
  {
    id: 'item-6',
    name: 'Classic Cold Coffee',
    category: 'Beverages',
    price: 55,
    available: true,
    stockCount: 20,
    lowStockThreshold: 5,
    isVeg: true,
    rating: '4.8',
    prepTimeMinutes: 4,
    prepTime: '~4 mins',
    promoTag: 'Chilled Pick',
    nutrition: { calories: 210, protein: 6, carbs: 31 },
    image:
      'https://images.unsplash.com/photo-1461023058943-07fcbe16d735?auto=format&fit=crop&w=800&q=80',
    imageUrl:
      'https://images.unsplash.com/photo-1461023058943-07fcbe16d735?auto=format&fit=crop&w=800&q=80',
    description:
      'Thick, frothy blended iced coffee topped with rich cocoa drizzle.',
  },
  {
    id: 'item-7',
    name: 'Kulhad Masala Chai',
    category: 'Beverages',
    price: 20,
    available: true,
    stockCount: 35,
    lowStockThreshold: 10,
    isVeg: true,
    rating: '4.7',
    prepTimeMinutes: 3,
    prepTime: '~3 mins',
    promoTag: 'Fresh Brew',
    nutrition: { calories: 110, protein: 3, carbs: 16 },
    image:
      'https://images.unsplash.com/photo-1561336313-0bd5e0b27ec8?auto=format&fit=crop&w=800&q=80',
    imageUrl:
      'https://images.unsplash.com/photo-1561336313-0bd5e0b27ec8?auto=format&fit=crop&w=800&q=80',
    description:
      'Kadak ginger-cardamom tea brewed with farm milk and served piping hot in earthen kulhad.',
  },
  {
    id: 'item-8',
    name: 'Chole Bhature Platter',
    category: 'North Indian',
    price: 75,
    available: true,
    stockCount: 12,
    lowStockThreshold: 5,
    isVeg: true,
    rating: '4.5',
    prepTimeMinutes: 14,
    prepTime: '~14 mins',
    promoTag: 'Combo ₹10 OFF',
    nutrition: { calories: 510, protein: 14, carbs: 68 },
    image:
      'https://images.unsplash.com/photo-1626132647523-66f5bf380027?auto=format&fit=crop&w=800&q=80',
    imageUrl:
      'https://images.unsplash.com/photo-1626132647523-66f5bf380027?auto=format&fit=crop&w=800&q=80',
    description:
      'Fluffy golden bhature served with spicy Amritsari pindi chole, pickled onions & green chutney.',
  },
];
