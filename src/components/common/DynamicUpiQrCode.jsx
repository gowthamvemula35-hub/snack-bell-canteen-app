import { useMemo } from 'react';
import { App } from '../../App';
import { BellIcon } from '../icons';


// ========================================================================
// SHARED VISUAL UI COMPONENTS (UPI QR, VEG/NON-VEG, SHIMMER CARD, TRACKER)
// ========================================================================
export function DynamicUpiQrCode({ upiUri, amount }) {
  const matrix = useMemo(() => {
    const size = 21;
    const grid = Array.from({ length: size }, () => Array(size).fill(false));

    const drawFinder = (startRow, startCol) => {
      for (let r = 0; r < 7; r++) {
        for (let c = 0; c < 7; c++) {
          const isBorder = r === 0 || r === 6 || c === 0 || c === 6;
          const isCenter = r >= 2 && r <= 4 && c >= 2 && c <= 4;
          grid[startRow + r][startCol + c] = isBorder || isCenter;
        }
      }
    };

    drawFinder(0, 0);
    drawFinder(0, size - 7);
    drawFinder(size - 7, 0);

    let hash = 2166136261;
    for (let i = 0; i < upiUri.length; i++) {
      hash ^= upiUri.charCodeAt(i);
      hash = Math.imul(hash, 16777619);
    }

    for (let r = 0; r < size; r++) {
      for (let c = 0; c < size; c++) {
        const inTopLeft = r < 8 && c < 8;
        const inTopRight = r < 8 && c >= size - 8;
        const inBottomLeft = r >= size - 8 && c < 8;
        if (inTopLeft || inTopRight || inBottomLeft) continue;

        if (r === 6) {
          grid[r][c] = c % 2 === 0;
          continue;
        }
        if (c === 6) {
          grid[r][c] = r % 2 === 0;
          continue;
        }

        const seed =
          (hash ^ (r * 31 + c * 17) ^ upiUri.charCodeAt((r + c) % upiUri.length)) >>> 0;
        grid[r][c] = seed % 100 < 48;
      }
    }
    return grid;
  }, [upiUri]);

  return (
    <div className="flex flex-col items-center p-4 bg-white rounded-2xl border-2 border-orange-200 shadow-inner">
      <div className="relative p-2.5 bg-white rounded-xl border border-slate-200">
        <svg viewBox="0 0 21 21" className="w-40 h-40 sm:w-44 sm:h-44 block">
          {matrix.map((row, rIdx) =>
            row.map((filled, cIdx) =>
              filled ? (
                <rect
                  key={`${rIdx}-${cIdx}`}
                  x={cIdx}
                  y={rIdx}
                  width="0.92"
                  height="0.92"
                  rx="0.18"
                  fill="#0F172A"
                />
              ) : null
            )
          )}
        </svg>
        <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
          <div className="w-8 h-8 rounded-lg bg-orange-600 text-white flex items-center justify-center shadow-md border-2 border-white">
            <BellIcon className="w-4 h-4 text-yellow-200" />
          </div>
        </div>
      </div>
      <p className="mt-2 text-xs font-semibold text-slate-600">
        Scan with any UPI App • <span className="text-orange-600 font-bold">₹{amount}</span>
      </p>
      <p className="text-[11px] font-mono text-slate-400 mt-0.5">snackbell@icici</p>
    </div>
  );
}
