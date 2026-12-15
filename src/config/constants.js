
// ========================================================================
// CONSTANTS & INITIAL SEED DATA
// ========================================================================
export const STORAGE_KEYS = {
  MENU: 'snackbell_menu_v2',
  USERS: 'snackbell_users',
  ADMINS: 'snackbell_admins',
  ORDERS: 'snackbell_orders',
  SESSION: 'snackbell_session',
  LOCKOUTS: 'snackbell_student_lockouts',
  BOT_POS: 'snackbell_bot_pos',
};


// Single Authorized Canteen Administrator Account (No multi-admin registration allowed)
export const SINGLE_ADMIN_USER_ID = 'ADMIN01';

export const SINGLE_ADMIN_PASSWORD = '12345678';


export const UPI_APPS = [
  { id: 'gpay', name: 'GPay', fullName: 'Google Pay', accent: 'bg-blue-600 text-white' },
  { id: 'phonepe', name: 'PhonePe', fullName: 'PhonePe', accent: 'bg-purple-700 text-white' },
  { id: 'paytm', name: 'Paytm', fullName: 'Paytm UPI', accent: 'bg-sky-500 text-white' },
  { id: 'bhim', name: 'BHIM', fullName: 'BHIM UPI', accent: 'bg-orange-600 text-white' },
];


export const PHOTO_PRESETS = [
  {
    label: 'Biryani',
    url: 'https://images.unsplash.com/photo-1563379091339-03b21ab4a4f8?auto=format&fit=crop&w=800&q=80',
  },
  {
    label: 'Dosa',
    url: 'https://images.unsplash.com/photo-1668236543090-82eba5ee5976?auto=format&fit=crop&w=800&q=80',
  },
  {
    label: 'Samosa',
    url: 'https://images.unsplash.com/photo-1601050690597-df0568f70950?auto=format&fit=crop&w=800&q=80',
  },
  {
    label: 'Paneer Roll',
    url: 'https://images.unsplash.com/photo-1626700051175-6818013e1d4f?auto=format&fit=crop&w=800&q=80',
  },
  {
    label: 'Cold Coffee',
    url: 'https://images.unsplash.com/photo-1461023058943-07fcbe16d735?auto=format&fit=crop&w=800&q=80',
  },
];


export const FALLBACK_FOOD_IMAGE =
  'https://images.unsplash.com/photo-1585937421612-70a008356fbe?auto=format&fit=crop&w=800&q=80';
