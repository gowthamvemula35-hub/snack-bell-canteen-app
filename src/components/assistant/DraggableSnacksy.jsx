import { useState, useEffect, useRef } from 'react';
import { GripVerticalIcon, XIcon } from '../icons';
import { STORAGE_KEYS } from '../../config/constants';
import { readStorage, writeStorage } from '../../utils/storage';
import { runStudentAiEngine } from '../../utils/studentAiEngine';


// ========================================================================
// 7E. FREELY DRAGGABLE FLOATING AI CHATBOT ("SNACKSY")
// ========================================================================
export function DraggableSnacksy({ menu, orders, cart, session, onUpdateCart, showToast }) {
  const BTN_SIZE = 60;
  const MARGIN = 16;

  const clampPosition = (x, y) => {
    const maxX = Math.max(MARGIN, window.innerWidth - BTN_SIZE - MARGIN);
    const maxY = Math.max(MARGIN, window.innerHeight - BTN_SIZE - MARGIN);
    return {
      x: Math.min(Math.max(MARGIN, x), maxX),
      y: Math.min(Math.max(MARGIN, y), maxY),
    };
  };

  const [pos, setPos] = useState(() => {
    const saved = readStorage(STORAGE_KEYS.BOT_POS, null);
    if (saved && typeof saved.x === 'number' && typeof saved.y === 'number') {
      return clampPosition(saved.x, saved.y);
    }
    return clampPosition(
      window.innerWidth - BTN_SIZE - 20,
      window.innerHeight - BTN_SIZE - 24
    );
  });

  const [isOpen, setIsOpen] = useState(false);
  const [input, setInput] = useState('');
  const [messages, setMessages] = useState([
    {
      id: 'snacksy-welcome',
      role: 'bot',
      text: '👋 Hey! I am Snacksy. Drag me anywhere on screen! Ask about dish calories & protein ("High-protein snacks under ₹60"), prep times, canteen hours, or your active token status.',
      recommendedItems: [],
    },
  ]);

  const dragStateRef = useRef({
    dragging: false,
    startX: 0,
    startY: 0,
    originX: 0,
    originY: 0,
    moved: false,
  });
  const chatEndRef = useRef(null);
  const posRef = useRef(pos);

  useEffect(() => {
    posRef.current = pos;
    writeStorage(STORAGE_KEYS.BOT_POS, pos);
  }, [pos]);

  useEffect(() => {
    const handleResize = () => {
      setPos((prev) => clampPosition(prev.x, prev.y));
    };
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  useEffect(() => {
    if (isOpen && chatEndRef.current) {
      chatEndRef.current.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages, isOpen]);

  useEffect(() => {
    const handleMove = (clientX, clientY) => {
      const st = dragStateRef.current;
      if (!st.dragging) return;
      const dx = clientX - st.startX;
      const dy = clientY - st.startY;
      if (!st.moved && (Math.abs(dx) > 5 || Math.abs(dy) > 5)) {
        st.moved = true;
      }
      if (st.moved) {
        setPos(clampPosition(st.originX + dx, st.originY + dy));
      }
    };

    const onMouseMove = (e) => handleMove(e.clientX, e.clientY);
    const onTouchMove = (e) => {
      if (!dragStateRef.current.dragging) return;
      if (e.touches && e.touches[0]) {
        if (dragStateRef.current.moved) {
          e.preventDefault();
        }
        handleMove(e.touches[0].clientX, e.touches[0].clientY);
      }
    };

    const endDrag = () => {
      if (dragStateRef.current.dragging) {
        dragStateRef.current.dragging = false;
        setTimeout(() => {
          dragStateRef.current.moved = false;
        }, 200);
      }
    };

    window.addEventListener('mousemove', onMouseMove);
    window.addEventListener('mouseup', endDrag);
    window.addEventListener('touchmove', onTouchMove, { passive: false });
    window.addEventListener('touchend', endDrag);
    window.addEventListener('touchcancel', endDrag);

    return () => {
      window.removeEventListener('mousemove', onMouseMove);
      window.removeEventListener('mouseup', endDrag);
      window.removeEventListener('touchmove', onTouchMove);
      window.removeEventListener('touchend', endDrag);
      window.removeEventListener('touchcancel', endDrag);
    };
  }, []);

  const beginDrag = (clientX, clientY) => {
    dragStateRef.current = {
      dragging: true,
      startX: clientX,
      startY: clientY,
      originX: posRef.current.x,
      originY: posRef.current.y,
      moved: false,
    };
  };

  const handlePillClick = () => {
    if (dragStateRef.current.moved) {
      dragStateRef.current.moved = false;
      return;
    }
    setIsOpen((prev) => !prev);
  };

  const handleAskBot = (rawText) => {
    const query = (rawText !== undefined ? rawText : input).trim();
    if (!query) return;
    if (rawText === undefined) setInput('');

    const result = runStudentAiEngine(query, { menu, orders, cart, session });
    setMessages((prev) => [
      ...prev,
      { id: `sy-u-${Date.now()}`, role: 'user', text: query },
      {
        id: `sy-b-${Date.now() + 1}`,
        role: 'bot',
        text: result.text,
        recommendedItems: result.recommendedItems || [],
      },
    ]);
  };

  const panelWidth = Math.min(360, window.innerWidth - MARGIN * 2);
  const panelHeight = Math.min(450, window.innerHeight - MARGIN * 2);
  const isRightHalf = pos.x + BTN_SIZE / 2 > window.innerWidth / 2;
  const isBottomHalf = pos.y + BTN_SIZE / 2 > window.innerHeight / 2;

  const rawLeft = isRightHalf ? pos.x + BTN_SIZE - panelWidth : pos.x;
  const rawTop = isBottomHalf ? pos.y - panelHeight - 10 : pos.y + BTN_SIZE + 10;

  const panelLeft = Math.min(
    Math.max(MARGIN, rawLeft),
    Math.max(MARGIN, window.innerWidth - panelWidth - MARGIN)
  );
  const panelTop = Math.min(
    Math.max(MARGIN, rawTop),
    Math.max(MARGIN, window.innerHeight - panelHeight - MARGIN)
  );

  const quickChips = [
    '💪 High-Protein Picks',
    '🥗 Low-Calorie Picks',
    '🎫 My Token Status',
    '⚡ Fast (< 6m)',
    '💸 Under ₹60',
  ];

  return (
    <>
      <div
        style={{
          left: `${pos.x}px`,
          top: `${pos.y}px`,
          width: `${BTN_SIZE}px`,
          height: `${BTN_SIZE}px`,
          aspectRatio: '1 / 1',
          borderRadius: '9999px',
          touchAction: 'none',
        }}
        onMouseDown={(e) => beginDrag(e.clientX, e.clientY)}
        onTouchStart={(e) => {
          if (e.touches && e.touches[0]) {
            beginDrag(e.touches[0].clientX, e.touches[0].clientY);
          }
        }}
        onClick={handlePillClick}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            setIsOpen((prev) => !prev);
          }
        }}
        role="button"
        tabIndex={0}
        title="Snacksy — Drag to move or click to chat"
        aria-label="Snacksy — Drag to move or click to open assistant"
        className="group fixed z-50 select-none shrink-0 aspect-square rounded-full flex items-center justify-center bg-gradient-to-br from-slate-900 via-slate-800 to-orange-950 hover:from-orange-600 hover:to-amber-500 text-white shadow-2xl shadow-orange-950/30 border-2 border-yellow-300/90 cursor-grab active:cursor-grabbing transition-colors"
      >
        <span className="text-2xl leading-none pointer-events-none" aria-hidden="true">
          🤖
        </span>

        {/* External Hover Tooltip (keeps circular silhouette strictly intact) */}
        <span
          className={`pointer-events-none absolute ${
            isBottomHalf ? '-top-9' : '-bottom-9'
          } left-1/2 -translate-x-1/2 px-2.5 py-1 rounded-full bg-slate-900 text-yellow-300 border border-yellow-300/50 text-[11px] font-extrabold tracking-wide whitespace-nowrap shadow-lg opacity-0 group-hover:opacity-100 transition-opacity`}
        >
          Snacksy
        </span>
      </div>

      {isOpen && (
        <div
          style={{
            left: `${panelLeft}px`,
            top: `${panelTop}px`,
            width: `${panelWidth}px`,
            height: `${panelHeight}px`,
          }}
          className="fixed z-50 bg-white rounded-3xl shadow-2xl border-2 border-orange-200 flex flex-col overflow-hidden"
        >
          <div
            style={{ touchAction: 'none' }}
            onMouseDown={(e) => {
              if (e.target.closest('button')) return;
              beginDrag(e.clientX, e.clientY);
            }}
            onTouchStart={(e) => {
              if (e.target.closest('button')) return;
              if (e.touches && e.touches[0]) {
                beginDrag(e.touches[0].clientX, e.touches[0].clientY);
              }
            }}
            className="bg-slate-900 text-white px-4 py-3 flex items-center justify-between shrink-0 cursor-grab active:cursor-grabbing select-none"
          >
            <div className="flex items-center gap-2">
              <GripVerticalIcon className="w-4 h-4 text-slate-400 shrink-0" />
              <span className="text-base">🤖</span>
              <div>
                <h4 className="font-brand text-sm tracking-wide text-yellow-300">
                  SNACKSY • CAMPUS AI
                </h4>
                <p className="text-[10px] text-slate-300">
                  Drag handle to move • Live Menu &amp; Token Help
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setIsOpen(false)}
              aria-label="Close Snacksy"
              className="p-1.5 rounded-xl text-slate-300 hover:text-white hover:bg-slate-800 cursor-pointer"
            >
              <XIcon className="w-4 h-4" />
            </button>
          </div>

          <div className="px-3 py-2 bg-amber-50/90 border-b border-orange-100 flex items-center gap-1.5 overflow-x-auto no-scrollbar shrink-0">
            {quickChips.map((chip) => (
              <button
                key={chip}
                type="button"
                onClick={() => handleAskBot(chip)}
                className="px-2.5 py-1 rounded-full bg-white hover:bg-orange-600 text-slate-700 hover:text-white border border-orange-200 text-[10px] font-bold whitespace-nowrap transition-colors cursor-pointer"
              >
                {chip}
              </button>
            ))}
          </div>

          <div className="flex-1 overflow-y-auto p-3.5 space-y-2.5 bg-slate-50/70 text-xs">
            {messages.map((m) => (
              <div
                key={m.id}
                className={`flex flex-col ${
                  m.role === 'user' ? 'items-end' : 'items-start'
                }`}
              >
                <div
                  className={`max-w-[90%] px-3.5 py-2.5 rounded-2xl whitespace-pre-wrap leading-relaxed ${
                    m.role === 'user'
                      ? 'bg-orange-600 text-white font-semibold rounded-br-xs'
                      : 'bg-white text-slate-800 border border-orange-200 shadow-2xs rounded-bl-xs'
                  }`}
                >
                  <p>{m.text}</p>

                  {m.recommendedItems && m.recommendedItems.length > 0 && (
                    <div className="mt-2 pt-2 border-t border-slate-100 space-y-1.5">
                      {m.recommendedItems.map((recItem) => {
                        const liveDish = menu.find((x) => x.id === recItem.id) || recItem;
                        const stock = liveDish.stockCount ?? 0;
                        const soldOut = !liveDish.available || stock <= 0;
                        const inCartQty = cart[liveDish.id] || 0;
                        return (
                          <div
                            key={liveDish.id}
                            className="flex items-center justify-between gap-2 p-1.5 rounded-xl bg-amber-50/80 border border-orange-200/70"
                          >
                            <div className="min-w-0">
                              <p className="text-[11px] font-bold text-slate-900 truncate">
                                {liveDish.name}
                              </p>
                              <p className="text-[10px] font-semibold text-orange-700">
                                ₹{liveDish.price} • {liveDish.nutrition?.calories ?? 0} kcal •{' '}
                                {liveDish.nutrition?.protein ?? 0}g P
                              </p>
                            </div>
                            {session?.role === 'student' && (
                              <button
                                type="button"
                                disabled={soldOut || inCartQty >= stock}
                                onClick={() => {
                                  onUpdateCart(liveDish.id, 1);
                                  showToast(`Added ${liveDish.name} to cart!`, 'success');
                                }}
                                className={`px-2 py-1 rounded-lg text-[10px] font-extrabold shrink-0 ${
                                  soldOut || inCartQty >= stock
                                    ? 'bg-slate-200 text-slate-400 cursor-not-allowed'
                                    : 'bg-orange-600 hover:bg-orange-700 text-white cursor-pointer'
                                }`}
                              >
                                {inCartQty > 0 ? `+1 (${inCartQty})` : '+ Add'}
                              </button>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              </div>
            ))}
            <div ref={chatEndRef} />
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              handleAskBot();
            }}
            className="p-2.5 bg-white border-t border-slate-200 flex items-center gap-2 shrink-0"
          >
            <input
              type="text"
              maxLength={240}
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Ask Snacksy about calories, price, token..."
              className="flex-1 px-3 py-2 rounded-xl bg-slate-50 border border-slate-300 focus:bg-white focus:border-orange-500 outline-none text-xs"
            />
            <button
              type="submit"
              className="px-3.5 py-2 rounded-xl bg-orange-600 hover:bg-orange-700 text-white font-bold text-xs cursor-pointer"
            >
              Send
            </button>
          </form>
        </div>
      )}
    </>
  );
}
