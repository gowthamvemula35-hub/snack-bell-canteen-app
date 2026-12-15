import { SINGLE_ADMIN_USER_ID, STORAGE_KEYS } from '../config/constants';


export const sanitizeAdminStorage = () => {
  const canonicalAdminRecord = {
    [SINGLE_ADMIN_USER_ID]: {
      userId: SINGLE_ADMIN_USER_ID,
      role: 'admin',
    },
  };
  writeStorage(STORAGE_KEYS.ADMINS, canonicalAdminRecord);
  return canonicalAdminRecord;
};


export const readStorage = (key, fallback) => {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
};


export const writeStorage = (key, value) => {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore storage quota errors
  }
};
