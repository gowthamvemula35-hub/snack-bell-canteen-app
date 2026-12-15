import { useState } from 'react';
import { App } from '../../App';
import { WrenchIcon, XIcon } from '../icons';
import { FALLBACK_FOOD_IMAGE, SINGLE_ADMIN_USER_ID, STORAGE_KEYS } from '../../config/constants';
import { INITIAL_MENU } from '../../data/initialMenu';
import { parseAceecRollMetadata } from '../../utils/aceec';
import { calculateOrderEstimatedPrep, generateUniqueToken, normalizeMenuItem, normalizeOrder } from '../../utils/orders';
import { sanitizeAdminStorage, writeStorage } from '../../utils/storage';


// ========================================================================
// 7F. ISOLATED DEVELOPER OPTIONS MODAL ("DEV TOOLS")
// ========================================================================
export function DevToolsModal({
  menu,
  setMenu,
  orders,
  setOrders,
  setUsers,
  setSession,
  setCart,
  onClose,
  showToast,
}) {
  const [confirmReset, setConfirmReset] = useState(false);

  const handleSeedDemoData = () => {
    const baseMenu = (menu.length > 0 ? menu : INITIAL_MENU).map(normalizeMenuItem);
    const now = Date.now();
    const workingOrders = [...orders];

    const blueprints = [
      {
        roll: '23AG1A0501',
        indices: [0, 5],
        qtys: [2, 1],
        minsAgo: 4,
        lifecycleStatus: 'Accepted',
        status: 'ACTIVE',
      },
      {
        roll: '24AG1A6612',
        indices: [1, 6],
        qtys: [2, 2],
        minsAgo: 9,
        lifecycleStatus: 'Preparing',
        status: 'ACTIVE',
      },
      {
        roll: '22AG1A0418',
        indices: [4, 2],
        qtys: [1, 2],
        minsAgo: 13,
        lifecycleStatus: 'Ready',
        status: 'ACTIVE',
      },
      {
        roll: '25AG5A1204',
        indices: [0, 1],
        qtys: [2, 2],
        minsAgo: 55,
        lifecycleStatus: 'Picked Up',
        status: 'REDEEMED',
      },
      {
        roll: '23AG1A6719',
        indices: [2, 3, 6],
        qtys: [3, 2, 2],
        minsAgo: 110,
        lifecycleStatus: 'Picked Up',
        status: 'REDEEMED',
      },
    ];

    const seeded = [];
    blueprints.forEach((bp, idx) => {
      const token = generateUniqueToken(workingOrders);
      if (!token) return;
      const items = bp.indices
        .map((mIdx, p) => {
          const dish = baseMenu[mIdx % baseMenu.length];
          if (!dish) return null;
          return {
            id: dish.id,
            name: dish.name,
            price: dish.price,
            qty: bp.qtys[p] || 1,
            prepTimeMinutes: dish.prepTimeMinutes || 10,
            imageUrl: dish.imageUrl || FALLBACK_FOOD_IMAGE,
            isVeg: dish.isVeg !== false,
          };
        })
        .filter(Boolean);

      const subtotal = items.reduce((s, l) => s + l.price * l.qty, 0);
      const gst = Math.round(subtotal * 0.05);
      const meta = parseAceecRollMetadata(bp.roll);
      const createdAt = new Date(now - bp.minsAgo * 60000).toISOString();
      const redeemedAt =
        bp.status === 'REDEEMED'
          ? new Date(now - Math.max(1, bp.minsAgo - 7) * 60000).toISOString()
          : null;

      const orderObj = normalizeOrder({
        id: `DEV-${now}-${idx}`,
        token,
        collegeId: bp.roll,
        studentDept: meta?.deptShort,
        studentBatch: meta?.batchLabel,
        items,
        subtotal,
        gst,
        totalAmount: subtotal + gst,
        estimatedPrepMinutes: calculateOrderEstimatedPrep(items),
        paymentMethod: 'GPay (devtest@okicici)',
        lifecycleStatus: bp.lifecycleStatus,
        status: bp.status,
        createdAt,
        redeemedAt,
      });

      workingOrders.unshift(orderObj);
      seeded.push(orderObj);
    });

    setMenu(baseMenu);
    setOrders(workingOrders);
    showToast(
      `Seeded ${seeded.length} demo orders for Token Redemption & Sales Analytics!`,
      'success'
    );
    onClose();
  };

  const handleQuickSwitchRole = (targetRole, sampleRoll = '23AG1A0501') => {
    setCart({});
    if (targetRole === 'student') {
      const normalizedRoll = sampleRoll.toUpperCase();
      const meta = parseAceecRollMetadata(normalizedRoll);
      setUsers((prev) => ({
        ...prev,
        [normalizedRoll]: prev[normalizedRoll] || {
          password: normalizedRoll,
          metadata: meta,
          createdAt: new Date().toISOString(),
        },
      }));
      setSession({
        id: normalizedRoll,
        userId: normalizedRoll,
        role: 'student',
        isDefaultPassword: false,
        metadata: meta,
      });
      showToast(
        `Switched to ACEEC Student: ${normalizedRoll} (${meta?.deptShort || 'CSE'})`,
        'success'
      );
    } else {
      sanitizeAdminStorage();
      setSession({
        id: SINGLE_ADMIN_USER_ID,
        userId: SINGLE_ADMIN_USER_ID,
        role: 'admin',
        isDefaultPassword: false,
      });
      showToast(`Switched to Authorized Admin (${SINGLE_ADMIN_USER_ID})`, 'success');
    }
    onClose();
  };

  const handleResetAllLocalStorage = () => {
    try {
      Object.keys(localStorage).forEach((k) => {
        if (k.startsWith('snackbell_')) {
          localStorage.removeItem(k);
        }
      });
    } catch {
      // Ignore storage errors
    }
    writeStorage(STORAGE_KEYS.MENU, INITIAL_MENU);
    sanitizeAdminStorage();
    setMenu(INITIAL_MENU);
    setUsers({});
    setOrders([]);
    setCart({});
    setSession(null);
    setConfirmReset(false);
    showToast('All snackbell_* localStorage data reset to clean initial state.', 'info');
    onClose();
  };

  return (
    <div
      onClick={onClose}
      className="fixed inset-0 z-50 bg-slate-950/65 backdrop-blur-xs flex items-center justify-center p-4"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="bg-white rounded-3xl max-w-md w-full overflow-hidden shadow-2xl border-2 border-slate-800"
      >
        <div className="bg-slate-900 text-white px-5 py-4 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <WrenchIcon className="w-5 h-5 text-yellow-300" />
            <div>
              <h3 className="font-brand text-lg tracking-wide text-yellow-300">
                SNACK BELL • DEV TOOLS
              </h3>
              <p className="text-[11px] text-slate-400">
                Isolated QA &amp; Presentation Utilities
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-xl text-slate-400 hover:text-white hover:bg-slate-800 cursor-pointer"
          >
            <XIcon className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 space-y-4 text-xs">
          <div className="p-3.5 rounded-2xl bg-amber-50/80 border border-amber-200 space-y-2">
            <p className="font-extrabold text-slate-900">1. Seed Demo Data</p>
            <p className="text-slate-600">
              Populate sample active tokens and completed sales for testing Token Redemption
              &amp; Sales Analytics.
            </p>
            <button
              type="button"
              onClick={handleSeedDemoData}
              className="w-full py-2.5 rounded-xl bg-orange-600 hover:bg-orange-700 text-white font-bold shadow-xs transition-colors cursor-pointer"
            >
              ⚡ Seed Sample Menu &amp; Demo Orders
            </button>
          </div>

          <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200 space-y-2">
            <p className="font-extrabold text-slate-900">2. Quick Role Switcher (Test Mode)</p>
            <p className="text-slate-600">
              Switch between a sample ACEEC Student or the authorized Admin session:
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1">
              <button
                type="button"
                onClick={() => handleQuickSwitchRole('student', '23AG1A0501')}
                className="py-2.5 px-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-center cursor-pointer"
              >
                🎓 Student (23AG1A0501)
              </button>
              <button
                type="button"
                onClick={() => handleQuickSwitchRole('admin')}
                className="py-2.5 px-3 rounded-xl bg-slate-900 hover:bg-slate-800 text-yellow-300 font-bold text-center cursor-pointer"
              >
                🛡️ Admin ({SINGLE_ADMIN_USER_ID})
              </button>
            </div>
          </div>

          <div className="p-3.5 rounded-2xl bg-red-50/80 border border-red-200 space-y-2">
            <p className="font-extrabold text-red-900">3. Reset LocalStorage</p>
            {!confirmReset ? (
              <>
                <p className="text-red-700">
                  Clear all <code className="font-mono">snackbell_*</code> keys and restore
                  clean initial state.
                </p>
                <button
                  type="button"
                  onClick={() => setConfirmReset(true)}
                  className="w-full py-2.5 rounded-xl bg-red-600 hover:bg-red-700 text-white font-bold cursor-pointer"
                >
                  🗑️ Reset All App Data
                </button>
              </>
            ) : (
              <div className="space-y-2 pt-1">
                <p className="font-bold text-red-800">
                  Confirm wiping all stored users, orders, and custom menu changes?
                </p>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => setConfirmReset(false)}
                    className="flex-1 py-2 rounded-xl bg-white border border-slate-300 text-slate-700 font-bold cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    onClick={handleResetAllLocalStorage}
                    className="flex-1 py-2 rounded-xl bg-red-700 hover:bg-red-800 text-white font-extrabold cursor-pointer"
                  >
                    Confirm Wipe
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
