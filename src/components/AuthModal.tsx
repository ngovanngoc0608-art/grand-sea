import { useEffect, useState } from 'react';
import { Cloud, Eye, EyeOff, LogOut, User, X } from 'lucide-react';
import {
  FIREBASE_CONSOLE_AUTH_URL,
  loginWithCredentials,
  loginWithGoogle,
  logoutAccount,
  mapAuthErrorMessage,
  registerWithCredentials,
} from '../services/firebase';
import type { User as FirebaseUser } from 'firebase/auth';

export type AuthMode = 'login' | 'register';

interface AuthModalProps {
  open: boolean;
  initialMode: AuthMode;
  currentUser: FirebaseUser | null;
  cloudStatus: 'idle' | 'syncing' | 'saved' | 'error';
  lastSyncedLabel: string | null;
  onClose: () => void;
  onAuthenticated: (info: {
    user: FirebaseUser;
    displayName: string;
    usernameKey: string;
    isNewSignup: boolean;
  }) => Promise<void>;
  onLoggedOut: () => void;
  onManualCloudSave: () => Promise<void>;
}

export function AuthModal({
  open,
  initialMode,
  currentUser,
  cloudStatus,
  lastSyncedLabel,
  onClose,
  onAuthenticated,
  onLoggedOut,
  onManualCloudSave,
}: AuthModalProps) {
  const [mode, setMode] = useState<AuthMode>(initialMode);
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [showConsoleLink, setShowConsoleLink] = useState(false);

  useEffect(() => {
    if (open) {
      setMode(initialMode);
      setErrorMsg(null);
      setShowConsoleLink(false);
    }
  }, [open, initialMode]);

  if (!open) return null;

  const stopGameKeys = (e: React.KeyboardEvent) => {
    e.stopPropagation();
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setShowConsoleLink(false);

    if (mode === 'register' && password !== confirmPassword) {
      setErrorMsg('Mật khẩu nhập lại không khớp.');
      return;
    }

    setLoading(true);
    try {
      if (mode === 'register') {
        const res = await registerWithCredentials(username, password);
        await onAuthenticated({ ...res, isNewSignup: true });
      } else {
        const res = await loginWithCredentials(username, password);
        await onAuthenticated({ ...res, isNewSignup: false });
      }
      setPassword('');
      setConfirmPassword('');
      onClose();
    } catch (err) {
      const mapped = mapAuthErrorMessage(err);
      setErrorMsg(mapped.message);
      setShowConsoleLink(Boolean(mapped.needsProviderSetup));
    } finally {
      setLoading(false);
    }
  };

  const handleGoogle = async () => {
    setErrorMsg(null);
    setShowConsoleLink(false);
    setLoading(true);
    try {
      const res = await loginWithGoogle();
      await onAuthenticated({ ...res, isNewSignup: false });
      onClose();
    } catch (err) {
      const mapped = mapAuthErrorMessage(err);
      setErrorMsg(mapped.message);
    } finally {
      setLoading(false);
    }
  };

  const handleLogout = async () => {
    setLoading(true);
    try {
      await logoutAccount();
      onLoggedOut();
      onClose();
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/65"
      onKeyDown={stopGameKeys}
      onKeyUp={stopGameKeys}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={currentUser ? 'Tài khoản của bạn' : mode === 'register' ? 'Đăng kí tài khoản' : 'Đăng nhập tài khoản'}
        className="relative w-full max-w-md bg-[#f8fafc] text-slate-900 border-3 border-slate-900 rounded-2xl shadow-[0_8px_0_#0f172a] overflow-hidden"
      >
        <div className="flex items-start justify-between gap-4 px-5 py-3.5 bg-[#0f2f4f] text-white border-b-2 border-slate-900">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-amber-400 text-slate-950 flex items-center justify-center border border-slate-900">
              <User className="w-4 h-4" />
            </div>
            <div>
              <h2 className="font-display text-lg font-extrabold leading-tight">
                {currentUser ? 'Tài Khoản & Lưu Đám Mây' : mode === 'register' ? 'Đăng Kí Tài Khoản' : 'Đăng Nhập'}
              </h2>
              <p className="text-xs text-sky-200 mt-0.5">
                {currentUser ? 'Tiến trình tự động đồng bộ theo tài khoản' : 'Nhập tên và mật khẩu để lưu tiến trình lâu dài'}
              </p>
            </div>
          </div>
          <button
            type="button"
            aria-label="Đóng"
            onClick={onClose}
            className="w-8 h-8 rounded-lg bg-slate-800 hover:bg-red-600 text-white flex items-center justify-center border border-white/20 cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5">
          {currentUser ? (
            <div className="space-y-4">
              <div className="p-3.5 rounded-xl bg-white border-2 border-slate-900 flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <div className="text-[11px] font-bold uppercase text-slate-500">Đã đăng nhập</div>
                  <div className="font-display text-lg font-extrabold text-slate-900 truncate">
                    {currentUser.displayName || currentUser.email?.split('@')[0] || 'Hải Tặc'}
                  </div>
                </div>
                <div className="flex items-center gap-1.5 text-xs font-extrabold text-emerald-700 shrink-0">
                  <Cloud className="w-4 h-4" />
                  <span>
                    {cloudStatus === 'syncing'
                      ? 'Đang lưu...'
                      : cloudStatus === 'error'
                        ? 'Lỗi đồng bộ'
                        : 'Đám mây'}
                  </span>
                </div>
              </div>

              {lastSyncedLabel && (
                <div className="text-xs font-semibold text-slate-600 text-center">
                  Lần lưu gần nhất: <strong className="text-slate-900">{lastSyncedLabel}</strong>
                </div>
              )}

              <button
                type="button"
                disabled={loading || cloudStatus === 'syncing'}
                onClick={async () => {
                  setLoading(true);
                  try {
                    await onManualCloudSave();
                  } finally {
                    setLoading(false);
                  }
                }}
                className="w-full py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 disabled:bg-slate-300 text-white font-extrabold text-sm border-2 border-slate-900 shadow-[0_3px_0_#064e3b] cursor-pointer"
              >
                Lưu tiến trình lên đám mây ngay
              </button>

              <button
                type="button"
                disabled={loading}
                onClick={handleLogout}
                className="w-full py-2.5 rounded-xl bg-slate-200 hover:bg-slate-300 text-slate-900 font-extrabold text-sm border-2 border-slate-400 flex items-center justify-center gap-2 cursor-pointer"
              >
                <LogOut className="w-4 h-4" />
                Đăng xuất
              </button>
            </div>
          ) : (
            <div className="space-y-4">
              {/* Switch tabs */}
              <div className="grid grid-cols-2 gap-1.5 p-1 rounded-xl bg-slate-200 border border-slate-300">
                <button
                  type="button"
                  onClick={() => {
                    setMode('login');
                    setErrorMsg(null);
                    setShowConsoleLink(false);
                  }}
                  className={`py-2 rounded-lg text-xs font-extrabold cursor-pointer ${
                    mode === 'login' ? 'bg-slate-900 text-amber-300' : 'text-slate-700 hover:bg-slate-100'
                  }`}
                >
                  Đăng nhập
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setMode('register');
                    setErrorMsg(null);
                    setShowConsoleLink(false);
                  }}
                  className={`py-2 rounded-lg text-xs font-extrabold cursor-pointer ${
                    mode === 'register' ? 'bg-slate-900 text-amber-300' : 'text-slate-700 hover:bg-slate-100'
                  }`}
                >
                  Đăng kí
                </button>
              </div>

              <form onSubmit={handleSubmit} className="space-y-3">
                <div>
                  <label className="block text-xs font-extrabold text-slate-700 mb-1" htmlFor="auth-username">
                    Tên tài khoản (hoặc Email)
                  </label>
                  <input
                    id="auth-username"
                    type="text"
                    autoComplete="username"
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    placeholder="Ví dụ: luffy2027"
                    maxLength={64}
                    className="w-full px-3 py-2.5 rounded-xl bg-white border-2 border-slate-900 text-sm font-semibold text-slate-900 outline-none focus:border-amber-500"
                    required
                  />
                </div>

                <div>
                  <label className="block text-xs font-extrabold text-slate-700 mb-1" htmlFor="auth-password">
                    Mật khẩu
                  </label>
                  <div className="relative">
                    <input
                      id="auth-password"
                      type={showPassword ? 'text' : 'password'}
                      autoComplete={mode === 'register' ? 'new-password' : 'current-password'}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="Ít nhất 6 ký tự"
                      minLength={6}
                      maxLength={128}
                      className="w-full pl-3 pr-10 py-2.5 rounded-xl bg-white border-2 border-slate-900 text-sm font-semibold text-slate-900 outline-none focus:border-amber-500"
                      required
                    />
                    <button
                      type="button"
                      tabIndex={-1}
                      aria-label={showPassword ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'}
                      onClick={() => setShowPassword((v) => !v)}
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-500 hover:text-slate-900 cursor-pointer"
                    >
                      {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>

                {mode === 'register' && (
                  <div>
                    <label className="block text-xs font-extrabold text-slate-700 mb-1" htmlFor="auth-confirm-password">
                      Nhập lại mật khẩu
                    </label>
                    <input
                      id="auth-confirm-password"
                      type={showPassword ? 'text' : 'password'}
                      autoComplete="new-password"
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      placeholder="Nhập lại mật khẩu"
                      minLength={6}
                      maxLength={128}
                      className="w-full px-3 py-2.5 rounded-xl bg-white border-2 border-slate-900 text-sm font-semibold text-slate-900 outline-none focus:border-amber-500"
                      required
                    />
                  </div>
                )}

                {errorMsg && (
                  <div className="p-2.5 rounded-xl bg-red-50 border border-red-300 text-xs font-bold text-red-700 space-y-1.5">
                    <div>{errorMsg}</div>
                    {showConsoleLink && (
                      <a
                        href={FIREBASE_CONSOLE_AUTH_URL}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-block underline text-sky-700 hover:text-sky-900"
                      >
                        Mở Firebase Console → Authentication → Sign-in method
                      </a>
                    )}
                  </div>
                )}

                <button
                  type="submit"
                  disabled={loading}
                  className="w-full py-2.5 rounded-xl bg-amber-400 hover:bg-amber-300 disabled:bg-slate-200 text-slate-950 font-extrabold text-sm border-2 border-slate-900 shadow-[0_4px_0_#78350f] active:translate-y-0.5 cursor-pointer"
                >
                  {loading
                    ? 'Đang xử lý...'
                    : mode === 'register'
                      ? 'Đăng kí & Lưu tiến trình'
                      : 'Đăng nhập & Tải tiến trình'}
                </button>
              </form>

              <div className="flex items-center gap-2 text-[11px] font-bold text-slate-400">
                <div className="flex-1 h-px bg-slate-300" />
                <span>HOẶC</span>
                <div className="flex-1 h-px bg-slate-300" />
              </div>

              <button
                type="button"
                disabled={loading}
                onClick={handleGoogle}
                className="w-full py-2.5 rounded-xl bg-white hover:bg-slate-100 disabled:bg-slate-200 text-slate-900 font-extrabold text-sm border-2 border-slate-900 cursor-pointer"
              >
                Đăng nhập nhanh bằng Google
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
