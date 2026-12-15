import { useState, useEffect, useMemo } from 'react';
import { AlertTriangleIcon, BellIcon, CheckCircleIcon, ClockIcon, EyeIcon, EyeOffIcon, ShieldCheckIcon, UserIcon } from '../icons';
import { SINGLE_ADMIN_PASSWORD, SINGLE_ADMIN_USER_ID, STORAGE_KEYS } from '../../config/constants';
import { validateAceecRollNumber } from '../../utils/aceec';
import { readStorage, sanitizeAdminStorage, writeStorage } from '../../utils/storage';


// ========================================================================
// 1. UNIFIED AUTHENTICATION MODULE (ACEEC STUDENT + SINGLE ADMIN)
// ========================================================================
export function AuthScreen({ users, setUsers, onLoginSuccess }) {
  const [role, setRole] = useState('student');
  const [userId, setUserId] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [lockouts, setLockouts] = useState(() => readStorage(STORAGE_KEYS.LOCKOUTS, {}));
  const [tickNow, setTickNow] = useState(() => Date.now());

  useEffect(() => {
    writeStorage(STORAGE_KEYS.LOCKOUTS, lockouts);
  }, [lockouts]);

  useEffect(() => {
    const timer = setInterval(() => setTickNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, []);

  const rollValidation = useMemo(
    () => (role === 'student' ? validateAceecRollNumber(userId) : null),
    [role, userId]
  );

  const normalizedId = userId.trim().toUpperCase();
  const lockoutRecord = lockouts[normalizedId] || { attempts: 0, lockedUntil: 0 };
  const remainingLockSeconds =
    lockoutRecord.lockedUntil > tickNow
      ? Math.ceil((lockoutRecord.lockedUntil - tickNow) / 1000)
      : 0;
  const isLockedOut = role === 'student' && remainingLockSeconds > 0;

  const handleRoleSwitch = (targetRole) => {
    setRole(targetRole);
    setUserId('');
    setPassword('');
    setError('');
  };

  const recordFailedAttempt = (idKey) => {
    setLockouts((prev) => {
      const curr = prev[idKey] || { attempts: 0, lockedUntil: 0 };
      const nextAttempts = (curr.lockedUntil > Date.now() ? 0 : curr.attempts) + 1;
      if (nextAttempts >= 5) {
        return {
          ...prev,
          [idKey]: {
            attempts: 0,
            lockedUntil: Date.now() + 60000,
          },
        };
      }
      return {
        ...prev,
        [idKey]: {
          attempts: nextAttempts,
          lockedUntil: 0,
        },
      };
    });
  };

  const clearLockoutForId = (idKey) => {
    setLockouts((prev) => {
      if (!prev[idKey]) return prev;
      const copy = { ...prev };
      delete copy[idKey];
      return copy;
    });
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    setError('');

    const rawPassword = password.trim();
    if (!normalizedId || !rawPassword) {
      setError(
        `Please enter both your ${
          role === 'student' ? 'ACEEC Roll Number' : 'Admin ID'
        } and Password.`
      );
      return;
    }

    if (role === 'student') {
      const check = validateAceecRollNumber(normalizedId);
      if (!check.isValid) {
        setError(check.error || 'Please enter a valid 10-character ACEEC roll number.');
        return;
      }

      if (isLockedOut) {
        setError(
          `Too many failed attempts. Please wait ${remainingLockSeconds}s before trying again.`
        );
        return;
      }

      const existingUser = users[normalizedId];
      if (!existingUser) {
        if (rawPassword !== normalizedId) {
          recordFailedAttempt(normalizedId);
          setError(
            `First-time login detected for "${normalizedId}". Your initial default password must strictly equal your Roll Number (${normalizedId}).`
          );
          return;
        }
        clearLockoutForId(normalizedId);
        const newUserRecord = {
          password: normalizedId,
          metadata: check.metadata,
          createdAt: new Date().toISOString(),
        };
        setUsers((prev) => ({ ...prev, [normalizedId]: newUserRecord }));
        onLoginSuccess(
          {
            id: normalizedId,
            userId: normalizedId,
            role: 'student',
            isDefaultPassword: true,
            metadata: check.metadata,
          },
          true
        );
      } else {
        if (existingUser.password !== rawPassword) {
          recordFailedAttempt(normalizedId);
          setError('Incorrect password for this ACEEC Roll Number. Please try again.');
          return;
        }
        clearLockoutForId(normalizedId);
        onLoginSuccess(
          {
            id: normalizedId,
            userId: normalizedId,
            role: 'student',
            isDefaultPassword: existingUser.password === normalizedId,
            metadata: existingUser.metadata || check.metadata,
          },
          false
        );
      }
    } else {
      // Single-Admin Exclusive Validation (ADMIN01 / 12345678)
      if (normalizedId !== SINGLE_ADMIN_USER_ID || rawPassword !== SINGLE_ADMIN_PASSWORD) {
        setError(
          'Invalid Admin credentials. Access restricted to authorized canteen administrator.'
        );
        return;
      }
      sanitizeAdminStorage();
      onLoginSuccess(
        {
          id: SINGLE_ADMIN_USER_ID,
          userId: SINGLE_ADMIN_USER_ID,
          role: 'admin',
          isDefaultPassword: false,
        },
        false
      );
    }
  };

  const isStudentSubmitDisabled =
    role === 'student' &&
    (!rollValidation?.isValid || !password.trim() || isLockedOut);

  return (
    <div className="min-h-[calc(100vh-140px)] bg-gradient-to-b from-amber-50/70 via-orange-50/30 to-white flex items-center justify-center px-4 py-10">
      <div className="w-full max-w-md">
        <div className="bg-white rounded-3xl shadow-xl shadow-orange-100/80 border border-orange-100 overflow-hidden">
          <div className="bg-gradient-to-r from-orange-600 via-orange-500 to-amber-500 px-6 py-7 text-center text-white">
            <div className="w-14 h-14 mx-auto mb-3 rounded-2xl bg-white/15 backdrop-blur-xs flex items-center justify-center border border-white/25 shadow-inner">
              <BellIcon className="w-8 h-8 text-yellow-200" />
            </div>
            <h1 className="font-brand text-3xl tracking-wide">SNACK BELL</h1>
            <p className="text-xs sm:text-sm text-orange-100 mt-1">
              ACE Engineering College • Order, pay via UPI &amp; grab your 3-digit token!
            </p>
          </div>

          <div className="p-6 sm:p-8">
            <div className="grid grid-cols-2 gap-1.5 p-1.5 bg-slate-100 rounded-2xl mb-6">
              <button
                type="button"
                onClick={() => handleRoleSwitch('student')}
                className={`flex items-center justify-center gap-2 py-2.5 rounded-xl text-xs sm:text-sm font-bold transition-all cursor-pointer ${
                  role === 'student'
                    ? 'bg-white text-orange-600 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <UserIcon className="w-4 h-4" />
                <span>Student Login</span>
              </button>
              <button
                type="button"
                onClick={() => handleRoleSwitch('admin')}
                className={`flex items-center justify-center gap-2 py-2.5 rounded-xl text-xs sm:text-sm font-bold transition-all cursor-pointer ${
                  role === 'admin'
                    ? 'bg-slate-900 text-yellow-300 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <ShieldCheckIcon className="w-4 h-4" />
                <span>Admin Login</span>
              </button>
            </div>

            {isLockedOut && (
              <div className="mb-4 p-3.5 rounded-2xl bg-red-50 border border-red-300 flex items-center gap-2.5 text-red-800 text-xs font-bold">
                <ClockIcon className="w-4 h-4 shrink-0 text-red-600 animate-spin" />
                <span>
                  Account temporarily locked after 5 failed attempts. Retry in{' '}
                  {remainingLockSeconds}s.
                </span>
              </div>
            )}

            {error && (
              <div className="mb-4 p-3.5 rounded-2xl bg-red-50 border border-red-200 flex items-start gap-2.5 text-red-700 text-xs font-medium">
                <AlertTriangleIcon className="w-4 h-4 shrink-0 mt-0.5 text-red-600" />
                <span>{error}</span>
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                  {role === 'student' ? 'ACEEC Student Roll Number' : 'Admin User ID'}
                </label>
                <input
                  type="text"
                  maxLength={role === 'student' ? 10 : 24}
                  value={userId}
                  onChange={(e) => {
                    const raw = e.target.value;
                    setUserId(role === 'student' ? raw.replace(/\s+/g, '').toUpperCase() : raw);
                    setError('');
                  }}
                  placeholder={
                    role === 'student' ? 'e.g. 23AG1A0501' : 'Enter Admin User ID'
                  }
                  className="w-full px-4 py-3 rounded-xl bg-slate-50 border border-slate-200 focus:bg-white focus:border-orange-500 focus:ring-4 focus:ring-orange-100 outline-none text-sm font-semibold uppercase transition-all"
                />

                {role === 'student' && (
                  <div className="mt-1.5 space-y-1.5">
                    <p className="text-[11px] text-slate-500 font-medium">
                      Format: <span className="font-mono font-bold text-slate-700">YYAG1ABBSS</span>{' '}
                      (e.g., 23AG1A0501 or 24AG5A6612)
                    </p>

                    {userId.trim().length > 0 && !rollValidation?.isValid && rollValidation?.error && (
                      <p className="text-[11px] font-semibold text-red-600">
                        {rollValidation.error}
                      </p>
                    )}

                    {rollValidation?.isValid && rollValidation?.metadata && (
                      <div className="px-3 py-1.5 rounded-xl bg-emerald-50 border border-emerald-200 text-[11px] font-bold text-emerald-800 flex items-center gap-1.5">
                        <CheckCircleIcon className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                        <span>
                          Verified ACEEC Student • {rollValidation.metadata.deptShort} •{' '}
                          {rollValidation.metadata.batchLabel}
                        </span>
                      </div>
                    )}
                  </div>
                )}
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                  Password
                </label>
                <div className="relative">
                  <input
                    type={showPassword ? 'text' : 'password'}
                    value={password}
                    onChange={(e) => {
                      setPassword(e.target.value);
                      setError('');
                    }}
                    placeholder={
                      role === 'student'
                        ? 'Same as Roll Number for 1st login'
                        : 'Enter Admin Password'
                    }
                    className="w-full px-4 py-3 pr-11 rounded-xl bg-slate-50 border border-slate-200 focus:bg-white focus:border-orange-500 focus:ring-4 focus:ring-orange-100 outline-none text-sm font-medium transition-all"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-slate-700 cursor-pointer"
                    aria-label="Toggle password visibility"
                  >
                    {showPassword ? (
                      <EyeOffIcon className="w-4 h-4" />
                    ) : (
                      <EyeIcon className="w-4 h-4" />
                    )}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={isStudentSubmitDisabled}
                className="w-full py-3.5 rounded-2xl bg-gradient-to-r from-orange-600 to-amber-500 hover:from-orange-700 hover:to-amber-600 disabled:from-slate-300 disabled:to-slate-300 disabled:cursor-not-allowed active:scale-[0.99] text-white font-bold text-sm shadow-lg shadow-orange-200 transition-all cursor-pointer"
              >
                {role === 'student' ? 'Login to Order →' : 'Access Admin Dashboard →'}
              </button>
            </form>

            {role === 'student' && (
              <div className="mt-6 p-3.5 rounded-2xl bg-amber-50/90 border border-amber-200/80 text-xs text-slate-700 space-y-1.5">
                <p className="font-bold text-amber-900 flex items-center gap-1.5">
                  <span className="w-2 h-2 rounded-full bg-orange-500" />
                  Quick Testing Guide:
                </p>
                <p className="leading-relaxed text-slate-600">
                  <strong>First-Time Student?</strong> Enter a valid ACEEC Roll Number (e.g.,{' '}
                  <code className="px-1.5 py-0.5 bg-white rounded border border-amber-200 font-mono text-orange-700">
                    23AG1A0501
                  </code>
                  ) and set Password strictly equal to{' '}
                  <code className="px-1.5 py-0.5 bg-white rounded border border-amber-200 font-mono text-orange-700">
                    23AG1A0501
                  </code>{' '}
                  to auto-register.
                </p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
