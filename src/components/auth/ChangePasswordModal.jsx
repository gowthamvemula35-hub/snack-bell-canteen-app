import { useState } from 'react';
import { KeyRoundIcon, XIcon } from '../icons';


// ========================================================================
// 2. OPTIONAL PASSWORD UPDATE MODAL (STUDENT ACCOUNTS ONLY)
// ========================================================================
export function ChangePasswordModal({
  session,
  users,
  setUsers,
  onPasswordUpdated,
  onClose,
}) {
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [error, setError] = useState('');

  if (!session || session.role !== 'student') return null;

  const handleSave = (e) => {
    e.preventDefault();
    setError('');
    if (newPassword.trim().length < 4) {
      setError('New password must be at least 4 characters long.');
      return;
    }
    if (newPassword.trim() !== confirmPassword.trim()) {
      setError('Passwords do not match.');
      return;
    }

    setUsers((prev) => ({
      ...prev,
      [session.id]: {
        ...(prev[session.id] || {}),
        password: newPassword.trim(),
      },
    }));
    onPasswordUpdated();
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl border border-orange-100">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-lg font-extrabold text-slate-900 flex items-center gap-2">
            <KeyRoundIcon className="w-5 h-5 text-orange-600" />
            <span>Update Password ({session.id})</span>
          </h3>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-xl text-slate-400 hover:text-slate-700 hover:bg-slate-100 cursor-pointer"
          >
            <XIcon className="w-5 h-5" />
          </button>
        </div>

        {error && (
          <div className="mb-3 p-3 rounded-xl bg-red-50 border border-red-200 text-xs font-semibold text-red-700">
            {error}
          </div>
        )}

        <form onSubmit={handleSave} className="space-y-4">
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">New Password</label>
            <input
              type="password"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              placeholder="Enter new password"
              className="w-full px-4 py-2.5 rounded-xl bg-slate-50 border border-slate-200 focus:bg-white focus:border-orange-500 outline-none text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">
              Confirm New Password
            </label>
            <input
              type="password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              placeholder="Re-enter new password"
              className="w-full px-4 py-2.5 rounded-xl bg-slate-50 border border-slate-200 focus:bg-white focus:border-orange-500 outline-none text-sm"
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl text-xs font-bold text-slate-600 hover:bg-slate-100 cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-5 py-2 rounded-xl bg-orange-600 hover:bg-orange-700 text-white text-xs font-bold shadow-sm cursor-pointer"
            >
              Save Password
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
