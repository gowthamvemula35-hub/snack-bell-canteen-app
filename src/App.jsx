import { useState, useEffect, useMemo } from 'react';
import { AdminDashboard } from './components/admin/AdminDashboard';
import { DraggableSnacksy } from './components/assistant/DraggableSnacksy';
import { AuthScreen } from './components/auth/AuthScreen';
import { ChangePasswordModal } from './components/auth/ChangePasswordModal';
import { DevToolsModal } from './components/dev/DevToolsModal';
import { AlertTriangleIcon, BellIcon, CheckCircleIcon, KeyRoundIcon, LogOutIcon, ShieldCheckIcon, ShoppingCartIcon, UserIcon, WrenchIcon, XIcon } from './components/icons';
import { CartDrawer } from './components/student/CartDrawer';
import { DigitalReceiptModal } from './components/student/DigitalReceiptModal';
import { LiveOrderTrackerCard } from './components/student/LiveOrderTrackerCard';
import { StudentMenuView } from './components/student/StudentMenuView';
import { StudentOrdersView } from './components/student/StudentOrdersView';
import { UpiPaymentModal } from './components/student/UpiPaymentModal';
import { FALLBACK_FOOD_IMAGE, SINGLE_ADMIN_USER_ID, STORAGE_KEYS } from './config/constants';
import { INITIAL_MENU } from './data/initialMenu';
import { parseAceecRollMetadata, validateAceecRollNumber } from './utils/aceec';
import { calculateOrderEstimatedPrep, generateUniqueToken, normalizeMenuItem, normalizeOrder } from './utils/orders';
import { readStorage, sanitizeAdminStorage, writeStorage } from './utils/storage';


// ========================================================================
// ROOT APP COMPONENT
// ========================================================================
export function App() {
  const [menu, setMenu] = useState(() => {
    const stored = readStorage(STORAGE_KEYS.MENU, null);
    if (!stored || !Array.isArray(stored) || stored.length === 0) {
      writeStorage(STORAGE_KEYS.MENU, INITIAL_MENU);
      return INITIAL_MENU;
    }
    return stored.map(normalizeMenuItem);
  });

  const [users, setUsers] = useState(() => readStorage(STORAGE_KEYS.USERS, {}));
  const [orders, setOrders] = useState(() =>
    readStorage(STORAGE_KEYS.ORDERS, []).map(normalizeOrder)
  );
  const [session, setSession] = useState(() => {
    sanitizeAdminStorage();
    const stored = readStorage(STORAGE_KEYS.SESSION, null);
    if (!stored || !stored.role) return null;
    const resolvedId = String(stored.userId || stored.id || '')
      .trim()
      .toUpperCase();
    if (stored.role === 'admin') {
      if (resolvedId !== SINGLE_ADMIN_USER_ID) {
        writeStorage(STORAGE_KEYS.SESSION, null);
        return null;
      }
      return {
        id: SINGLE_ADMIN_USER_ID,
        userId: SINGLE_ADMIN_USER_ID,
        role: 'admin',
        isDefaultPassword: false,
      };
    }
    if (stored.role === 'student') {
      const check = validateAceecRollNumber(resolvedId);
      if (!check.isValid) {
        writeStorage(STORAGE_KEYS.SESSION, null);
        return null;
      }
      return {
        ...stored,
        id: resolvedId,
        userId: resolvedId,
        role: 'student',
        metadata: stored.metadata || check.metadata,
      };
    }
    return null;
  });

  useEffect(() => {
    sanitizeAdminStorage();
  }, []);

  useEffect(() => writeStorage(STORAGE_KEYS.MENU, menu), [menu]);
  useEffect(() => writeStorage(STORAGE_KEYS.USERS, users), [users]);
  useEffect(() => writeStorage(STORAGE_KEYS.ORDERS, orders), [orders]);
  useEffect(() => writeStorage(STORAGE_KEYS.SESSION, session), [session]);

  const [nowTs, setNowTs] = useState(() => Date.now());
  useEffect(() => {
    const handleStorageSync = (e) => {
      if (e.key === STORAGE_KEYS.ADMINS) {
        sanitizeAdminStorage();
      }
      if (e.key === STORAGE_KEYS.ORDERS && e.newValue) {
        try {
          setOrders(JSON.parse(e.newValue).map(normalizeOrder));
        } catch {
          // Ignore malformed payload
        }
      }
      if (e.key === STORAGE_KEYS.MENU && e.newValue) {
        try {
          setMenu(JSON.parse(e.newValue).map(normalizeMenuItem));
        } catch {
          // Ignore malformed payload
        }
      }
    };
    window.addEventListener('storage', handleStorageSync);
    const ticker = setInterval(() => setNowTs(Date.now()), 15000);
    return () => {
      window.removeEventListener('storage', handleStorageSync);
      clearInterval(ticker);
    };
  }, []);

  const [toast, setToast] = useState(null);
  const showToast = (message, type = 'success') => {
    setToast({ message, type, id: Date.now() });
  };

  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(null), 3500);
    return () => clearTimeout(timer);
  }, [toast]);

  const [studentTab, setStudentTab] = useState('menu');
  const [cart, setCart] = useState({});
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [applyGst, setApplyGst] = useState(true);
  const [isPasswordModalOpen, setIsPasswordModalOpen] = useState(false);
  const [firstLoginBannerDismissed, setFirstLoginBannerDismissed] = useState(false);

  const [isPaymentModalOpen, setIsPaymentModalOpen] = useState(false);
  const [activeReceiptOrder, setActiveReceiptOrder] = useState(null);
  const [adminTab, setAdminTab] = useState('tokens');
  const [isDevToolsOpen, setIsDevToolsOpen] = useState(false);

  const handleLogout = () => {
    setSession(null);
    setCart({});
    setIsCartOpen(false);
    setIsPaymentModalOpen(false);
    setActiveReceiptOrder(null);
    setFirstLoginBannerDismissed(false);
    setStudentTab('menu');
    setAdminTab('tokens');
    showToast('Logged out successfully', 'info');
  };

  const cartItems = useMemo(() => {
    return Object.entries(cart)
      .map(([itemId, qty]) => {
        const item = menu.find((m) => m.id === itemId);
        if (!item || qty <= 0) return null;
        return { ...item, qty, lineTotal: item.price * qty };
      })
      .filter(Boolean);
  }, [cart, menu]);

  const totalCartCount = useMemo(
    () => cartItems.reduce((sum, item) => sum + item.qty, 0),
    [cartItems]
  );

  const subtotalAmount = useMemo(
    () => cartItems.reduce((sum, item) => sum + item.lineTotal, 0),
    [cartItems]
  );

  const gstAmount = useMemo(
    () => (applyGst ? Math.round(subtotalAmount * 0.05) : 0),
    [subtotalAmount, applyGst]
  );

  const grandTotal = subtotalAmount + gstAmount;

  const estimatedCartPrepMinutes = useMemo(
    () => calculateOrderEstimatedPrep(cartItems),
    [cartItems]
  );

  const updateCartQty = (itemId, delta) => {
    const item = menu.find((m) => m.id === itemId);
    if (!item) return;
    const availableStock =
      typeof item.stockCount === 'number' ? item.stockCount : item.available ? 20 : 0;

    if (delta > 0 && (!item.available || availableStock <= 0)) {
      showToast('Sorry, this item is currently SOLD OUT!', 'error');
      return;
    }

    setCart((prev) => {
      const current = prev[itemId] || 0;
      const next = current + delta;
      if (next <= 0) {
        const copy = { ...prev };
        delete copy[itemId];
        return copy;
      }
      if (delta > 0 && next > availableStock) {
        showToast(
          `Only ${availableStock} unit${availableStock === 1 ? '' : 's'} of ${item.name} left in stock!`,
          'error'
        );
        return { ...prev, [itemId]: availableStock };
      }
      return { ...prev, [itemId]: next };
    });
  };

  useEffect(() => {
    setCart((prev) => {
      let changed = false;
      const next = { ...prev };
      Object.entries(prev).forEach(([id, qty]) => {
        const item = menu.find((m) => m.id === id);
        if (!item || !item.available || (item.stockCount ?? 0) <= 0) {
          delete next[id];
          changed = true;
        } else if (qty > item.stockCount) {
          next[id] = item.stockCount;
          changed = true;
        }
      });
      return changed ? next : prev;
    });
  }, [menu]);

  const studentOrders = useMemo(() => {
    if (!session || session.role !== 'student') return [];
    return orders
      .map(normalizeOrder)
      .filter((o) => o.collegeId === session.id)
      .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
  }, [orders, session]);

  const studentActiveOrders = useMemo(
    () => studentOrders.filter((o) => o.status === 'ACTIVE'),
    [studentOrders]
  );

  const studentActiveCount = studentActiveOrders.length;

  const liveReceiptOrder = useMemo(() => {
    if (!activeReceiptOrder) return null;
    const latest = orders.find((o) => o.id === activeReceiptOrder.id);
    return normalizeOrder(latest || activeReceiptOrder);
  }, [activeReceiptOrder, orders]);

  return (
    <div className="min-h-screen bg-white text-slate-900 flex flex-col font-sans selection:bg-orange-200 selection:text-orange-950">
      {/* Header */}
      <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-md border-b border-orange-100 shadow-xs">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 sm:h-20 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 sm:gap-3">
            <div className="w-10 h-10 sm:w-11 sm:h-11 rounded-2xl bg-gradient-to-br from-orange-600 to-amber-500 flex items-center justify-center shadow-md shadow-orange-200 rotate-[-4deg]">
              <BellIcon className="w-5 h-5 sm:w-6 sm:h-6 text-yellow-200" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="font-brand text-2xl sm:text-3xl tracking-wide bg-gradient-to-r from-orange-600 via-amber-600 to-orange-500 bg-clip-text text-transparent">
                  SNACK BELL
                </span>
                <span className="hidden md:inline-block text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-amber-100 text-amber-800 border border-amber-200">
                  Campus Canteen
                </span>
              </div>
              <p className="text-[11px] text-slate-500 hidden sm:block">
                Hot Campus Bites • Instant UPI &amp; 3-Digit Token Pickup
              </p>
            </div>
          </div>

          {session && (
            <div className="flex items-center gap-2 sm:gap-3">
              {session.role === 'student' && (
                <>
                  <nav className="hidden md:flex items-center bg-slate-100 p-1 rounded-xl">
                    <button
                      type="button"
                      onClick={() => setStudentTab('menu')}
                      className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                        studentTab === 'menu'
                          ? 'bg-white text-orange-600 shadow-xs'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      Menu
                    </button>
                    <button
                      type="button"
                      onClick={() => setStudentTab('orders')}
                      className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-all flex items-center gap-1.5 cursor-pointer ${
                        studentTab === 'orders'
                          ? 'bg-white text-orange-600 shadow-xs'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      <span>My Tokens</span>
                      {studentActiveCount > 0 && (
                        <span className="px-1.5 py-0.2 bg-emerald-500 text-white text-[10px] font-bold rounded-full">
                          {studentActiveCount}
                        </span>
                      )}
                    </button>
                  </nav>

                  <button
                    type="button"
                    onClick={() => setIsCartOpen(true)}
                    className="relative flex items-center gap-2 px-3.5 py-2 rounded-xl bg-orange-600 hover:bg-orange-700 active:scale-95 text-white font-semibold text-xs sm:text-sm shadow-sm shadow-orange-200 transition-all cursor-pointer"
                  >
                    <ShoppingCartIcon className="w-4 h-4" />
                    <span className="hidden sm:inline">Cart</span>
                    {totalCartCount > 0 && (
                      <span className="px-1.5 py-0.5 text-[11px] font-extrabold rounded-full bg-yellow-300 text-slate-900">
                        {totalCartCount}
                      </span>
                    )}
                  </button>
                </>
              )}

              <div className="hidden sm:flex items-center gap-2 px-3 py-1.5 rounded-xl bg-amber-50 border border-amber-200/80">
                {session.role === 'admin' ? (
                  <ShieldCheckIcon className="w-4 h-4 text-orange-600" />
                ) : (
                  <UserIcon className="w-4 h-4 text-orange-600" />
                )}
                <div className="text-left leading-tight">
                  <p className="text-xs font-bold text-slate-800">
                    {session.userId || session.id}
                  </p>
                  <p className="text-[10px] uppercase tracking-wider font-semibold text-orange-700">
                    {session.role === 'student' &&
                    (session.metadata || parseAceecRollMetadata(session.id))
                      ? `${(session.metadata || parseAceecRollMetadata(session.id)).deptShort} • ${
                          (session.metadata || parseAceecRollMetadata(session.id)).batchLabel
                        }`
                      : session.role}
                  </p>
                </div>
              </div>

              {session.role === 'student' && (
                <button
                  type="button"
                  onClick={() => setIsPasswordModalOpen(true)}
                  title="Change Password"
                  className="p-2 rounded-xl bg-slate-100 hover:bg-amber-100 text-slate-700 hover:text-orange-700 transition-colors cursor-pointer"
                >
                  <KeyRoundIcon className="w-4 h-4" />
                </button>
              )}

              <button
                type="button"
                onClick={handleLogout}
                className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs sm:text-sm font-semibold transition-colors cursor-pointer"
              >
                <LogOutIcon className="w-4 h-4 text-yellow-300" />
                <span>Logout</span>
              </button>
            </div>
          )}
        </div>

        {session?.role === 'student' && (
          <div className="flex md:hidden border-t border-orange-100 bg-orange-50/40 px-4 py-2 gap-2">
            <button
              type="button"
              onClick={() => setStudentTab('menu')}
              className={`flex-1 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                studentTab === 'menu'
                  ? 'bg-orange-600 text-white shadow-xs'
                  : 'bg-white text-slate-700 border border-slate-200'
              }`}
            >
              Browse Menu
            </button>
            <button
              type="button"
              onClick={() => setStudentTab('orders')}
              className={`flex-1 py-1.5 rounded-lg text-xs font-semibold flex items-center justify-center gap-1.5 transition-all ${
                studentTab === 'orders'
                  ? 'bg-orange-600 text-white shadow-xs'
                  : 'bg-white text-slate-700 border border-slate-200'
              }`}
            >
              <span>My Tokens</span>
              {studentActiveCount > 0 && (
                <span className="px-1.5 py-0.2 bg-emerald-500 text-white text-[10px] font-bold rounded-full">
                  {studentActiveCount}
                </span>
              )}
            </button>
          </div>
        )}
      </header>

      {/* Floating Toast Feedback */}
      {toast && (
        <div className="fixed bottom-5 right-5 z-50 max-w-sm animate-bounce">
          <div
            className={`flex items-center gap-2.5 px-4 py-3 rounded-2xl shadow-xl border text-xs sm:text-sm font-semibold ${
              toast.type === 'error'
                ? 'bg-red-600 text-white border-red-700'
                : toast.type === 'info'
                ? 'bg-slate-900 text-white border-slate-700'
                : 'bg-emerald-600 text-white border-emerald-700'
            }`}
          >
            {toast.type === 'error' ? (
              <AlertTriangleIcon className="w-4 h-4 shrink-0" />
            ) : (
              <CheckCircleIcon className="w-4 h-4 shrink-0" />
            )}
            <span>{toast.message}</span>
          </div>
        </div>
      )}

      {/* Main Content Viewport */}
      <main className="flex-1">
        {!session ? (
          <AuthScreen
            users={users}
            setUsers={setUsers}
            onLoginSuccess={(sessionObj, isFirstTime) => {
              setSession(sessionObj);
              setAdminTab('tokens');
              setFirstLoginBannerDismissed(false);
              showToast(
                isFirstTime && sessionObj.role === 'student'
                  ? `Welcome ${sessionObj.id}! Account created with default password = ${sessionObj.id}`
                  : `Welcome back, ${sessionObj.userId || sessionObj.id}!`,
                'success'
              );
            }}
          />
        ) : session.role === 'student' ? (
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
            {session.isDefaultPassword && !firstLoginBannerDismissed && (
              <div className="mb-6 p-4 rounded-2xl bg-gradient-to-r from-amber-100 to-orange-100 border border-amber-300 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex items-start sm:items-center gap-3">
                  <div className="p-2 rounded-xl bg-orange-600 text-white shrink-0">
                    <KeyRoundIcon className="w-4 h-4" />
                  </div>
                  <div>
                    <p className="text-xs sm:text-sm font-bold text-slate-900">
                      First-Time Login Security Tip
                    </p>
                    <p className="text-xs text-slate-700">
                      Your password is currently set to your College ID (
                      <span className="font-mono font-bold">{session.id}</span>). You can set a
                      custom password anytime or continue ordering right away.
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-2 self-end sm:self-center">
                  <button
                    type="button"
                    onClick={() => setIsPasswordModalOpen(true)}
                    className="px-3.5 py-1.5 rounded-xl bg-orange-600 hover:bg-orange-700 text-white text-xs font-bold shadow-xs cursor-pointer"
                  >
                    Set Custom Password
                  </button>
                  <button
                    type="button"
                    onClick={() => setFirstLoginBannerDismissed(true)}
                    className="p-1.5 rounded-lg text-slate-600 hover:bg-amber-200/70 cursor-pointer"
                    aria-label="Dismiss"
                  >
                    <XIcon className="w-4 h-4" />
                  </button>
                </div>
              </div>
            )}

            {studentTab === 'menu' ? (
              <div className="space-y-6">
                {studentActiveOrders.length > 0 && (
                  <div className="space-y-3">
                    {studentActiveOrders.map((activeOrd) => (
                      <LiveOrderTrackerCard
                        key={activeOrd.id}
                        order={activeOrd}
                        nowTs={nowTs}
                        onOpenReceipt={(ord) => setActiveReceiptOrder(ord)}
                      />
                    ))}
                  </div>
                )}

                <StudentMenuView
                  menu={menu}
                  cart={cart}
                  onUpdateCart={updateCartQty}
                  totalCartCount={totalCartCount}
                  grandTotal={grandTotal}
                  onOpenCart={() => setIsCartOpen(true)}
                />
              </div>
            ) : (
              <StudentOrdersView
                orders={studentOrders}
                nowTs={nowTs}
                onViewReceipt={(order) => setActiveReceiptOrder(order)}
                onSwitchToMenu={() => setStudentTab('menu')}
              />
            )}
          </div>
        ) : (
          <AdminDashboard
            menu={menu}
            setMenu={setMenu}
            orders={orders}
            setOrders={setOrders}
            adminTab={adminTab}
            setAdminTab={setAdminTab}
            showToast={showToast}
          />
        )}
      </main>

      <footer className="bg-white border-t border-slate-100 py-5 mt-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-slate-500">
          <div className="flex items-center gap-2">
            <span className="font-brand text-base text-orange-600">SNACK BELL</span>
            <span>• ACEEC Campus Smart Canteen System</span>
          </div>
          <div className="flex items-center gap-3">
            <p>Zero Queue • Instant UPI • Single-Use 3-Digit Token Security</p>
            <button
              type="button"
              onClick={() => setIsDevToolsOpen(true)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-900 text-slate-700 hover:text-yellow-300 border border-slate-200 font-bold text-[11px] transition-colors cursor-pointer"
            >
              <WrenchIcon className="w-3 h-3" />
              <span>Dev Tools</span>
            </button>
          </div>
        </div>
      </footer>

      {/* Freely Draggable Floating AI Chatbot ("Snacksy") */}
      <DraggableSnacksy
        menu={menu}
        orders={orders}
        cart={cart}
        session={session}
        onUpdateCart={updateCartQty}
        showToast={showToast}
      />

      {/* Isolated Developer Options Modal */}
      {isDevToolsOpen && (
        <DevToolsModal
          menu={menu}
          setMenu={setMenu}
          orders={orders}
          setOrders={setOrders}
          setUsers={setUsers}
          setSession={(newSess) => {
            setSession(newSess);
            setAdminTab('tokens');
          }}
          setCart={setCart}
          onClose={() => setIsDevToolsOpen(false)}
          showToast={showToast}
        />
      )}

      {isPasswordModalOpen && session && session.role === 'student' && (
        <ChangePasswordModal
          session={session}
          users={users}
          setUsers={setUsers}
          onPasswordUpdated={() => {
            setSession((prev) => ({ ...prev, isDefaultPassword: false }));
            setIsPasswordModalOpen(false);
            showToast('Password updated successfully!', 'success');
          }}
          onClose={() => setIsPasswordModalOpen(false)}
        />
      )}

      {isCartOpen && session?.role === 'student' && (
        <CartDrawer
          cartItems={cartItems}
          subtotal={subtotalAmount}
          gst={gstAmount}
          applyGst={applyGst}
          setApplyGst={setApplyGst}
          grandTotal={grandTotal}
          estimatedPrepMinutes={estimatedCartPrepMinutes}
          onUpdateQty={updateCartQty}
          onClearCart={() => setCart({})}
          onClose={() => setIsCartOpen(false)}
          onProceedToPayment={() => {
            const latestMenu = readStorage(STORAGE_KEYS.MENU, menu).map(normalizeMenuItem);
            const outOfStockItem = cartItems.find((ci) => {
              const latest = latestMenu.find((m) => m.id === ci.id);
              return !latest || !latest.available || (latest.stockCount ?? 0) < ci.qty;
            });
            if (outOfStockItem) {
              setMenu(latestMenu);
              showToast(
                `"${outOfStockItem.name}" just ran out of stock! Please adjust your cart.`,
                'error'
              );
              return;
            }
            setIsCartOpen(false);
            setIsPaymentModalOpen(true);
          }}
        />
      )}

      {isPaymentModalOpen && session?.role === 'student' && (
        <UpiPaymentModal
          amount={grandTotal}
          collegeId={session.id}
          onClose={() => setIsPaymentModalOpen(false)}
          onPaymentComplete={(paymentMethodLabel) => {
            const latestMenu = readStorage(STORAGE_KEYS.MENU, menu).map(normalizeMenuItem);
            const insufficientItem = cartItems.find((ci) => {
              const latest = latestMenu.find((m) => m.id === ci.id);
              return !latest || !latest.available || (latest.stockCount ?? 0) < ci.qty;
            });

            if (insufficientItem) {
              setMenu(latestMenu);
              setIsPaymentModalOpen(false);
              showToast(
                `Order blocked: "${insufficientItem.name}" went out of stock during checkout.`,
                'error'
              );
              return;
            }

            const uniqueToken = generateUniqueToken(orders);
            if (!uniqueToken) {
              showToast(
                'Canteen token queue is currently full (900 active). Try shortly!',
                'error'
              );
              setIsPaymentModalOpen(false);
              return;
            }

            const estPrepMins = calculateOrderEstimatedPrep(cartItems);

            const updatedMenu = latestMenu.map((m) => {
              const orderedLine = cartItems.find((ci) => ci.id === m.id);
              if (!orderedLine) return m;
              const remainingStock = Math.max(0, (m.stockCount ?? 0) - orderedLine.qty);
              return {
                ...m,
                stockCount: remainingStock,
                available: remainingStock > 0,
              };
            });

            const studentMeta = parseAceecRollMetadata(session.id);
            const newOrder = normalizeOrder({
              id: `ORD-${Date.now()}`,
              token: uniqueToken,
              collegeId: session.id,
              studentDept: studentMeta ? studentMeta.deptShort : undefined,
              studentBatch: studentMeta ? studentMeta.batchLabel : undefined,
              items: cartItems.map((i) => ({
                id: i.id,
                name: i.name,
                price: i.price,
                qty: i.qty,
                prepTimeMinutes: i.prepTimeMinutes || 10,
                nutrition: i.nutrition || { calories: 0, protein: 0, carbs: 0 },
                image: i.image || i.imageUrl || FALLBACK_FOOD_IMAGE,
                imageUrl: i.image || i.imageUrl || FALLBACK_FOOD_IMAGE,
                isVeg: i.isVeg !== false,
              })),
              subtotal: subtotalAmount,
              gst: gstAmount,
              totalAmount: grandTotal,
              estimatedPrepMinutes: estPrepMins,
              paymentMethod: paymentMethodLabel,
              lifecycleStatus: 'Accepted',
              status: 'ACTIVE',
              createdAt: new Date().toISOString(),
              redeemedAt: null,
            });

            setMenu(updatedMenu);
            setOrders((prev) => [newOrder, ...prev]);
            setCart({});
            setIsPaymentModalOpen(false);
            setActiveReceiptOrder(newOrder);
            showToast(
              `Payment Successful! Token #${uniqueToken} generated (~${estPrepMins} mins).`,
              'success'
            );
          }}
        />
      )}

      {liveReceiptOrder && (
        <DigitalReceiptModal
          order={liveReceiptOrder}
          nowTs={nowTs}
          onClose={() => {
            setActiveReceiptOrder(null);
            setStudentTab('orders');
          }}
        />
      )}
    </div>
  );
}
