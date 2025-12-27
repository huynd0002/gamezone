import React, { useState } from 'react';
import { Button } from './ui/Button';
import { CheckCircle, XCircle, Gamepad2, Lock, User } from 'lucide-react';

interface LoginViewProps {
  onLoginSuccess: () => void;
}

export const LoginView: React.FC<LoginViewProps> = ({ onLoginSuccess }) => {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [status, setStatus] = useState<'idle' | 'error' | 'success'>('idle');

  const handleLogin = (e: React.FormEvent) => {
    e.preventDefault();
    
    // Cố định tài khoản admin/admin
    if (username === 'admin' && password === 'admin') {
      setStatus('success');
      setTimeout(() => {
        onLoginSuccess();
      }, 1000);
    } else {
      setStatus('error');
    }
  };

  return (
    <section className="min-h-screen flex flex-col items-center justify-center bg-gradient-to-br from-sky-300 via-purple-200 to-pink-200 p-4 font-nunito" aria-labelledby="login-title">
      {/* Trang trí nền */}
      <div className="absolute top-10 left-10 w-32 h-32 bg-white/30 rounded-full blur-3xl animate-pulse pointer-events-none"></div>
      <div className="absolute bottom-10 right-10 w-40 h-40 bg-pink-300/20 rounded-full blur-3xl animate-pulse pointer-events-none"></div>

      <main className="bg-white/90 backdrop-blur-sm p-8 md:p-10 rounded-[3rem] shadow-[0_20px_50px_rgba(0,0,0,0.1)] w-full max-w-md border-8 border-white relative overflow-hidden animate-in zoom-in duration-500">
        <div className="absolute top-0 left-0 w-full h-3 bg-gradient-to-r from-sky-400 via-purple-400 to-pink-400"></div>
        
        <header className="flex flex-col items-center mb-6">
          <div className="bg-gradient-to-br from-yellow-300 to-orange-400 p-5 rounded-full shadow-lg border-4 border-white animate-bounce mb-4">
            <Gamepad2 size={56} className="text-white drop-shadow-md" aria-hidden="true" />
          </div>
          <h1 id="login-title" className="text-4xl text-center text-sky-600 font-black font-bubblegum tracking-wide">
            KidZone Đăng Nhập
          </h1>
          <p className="text-center text-gray-400 font-bold text-sm uppercase tracking-widest mt-1">
            Trung tâm giải trí cho bé
          </p>
        </header>

        <form onSubmit={handleLogin} className="space-y-6">
          <div className="relative">
            <label htmlFor="username" className="block text-sky-700 font-black mb-2 ml-2 flex items-center gap-2">
               <User size={18} aria-hidden="true" /> Tên đăng nhập
            </label>
            <input
              id="username"
              name="username"
              type="text"
              required
              value={username}
              onChange={(e) => {
                setUsername(e.target.value);
                setStatus('idle');
              }}
              className="w-full px-6 py-4 rounded-2xl border-4 border-sky-50 focus:border-sky-300 focus:outline-none text-lg transition-all bg-sky-50/50 font-bold text-sky-800"
              placeholder="Nhập tên đăng nhập"
              autoComplete="username"
            />
          </div>

          <div className="relative">
            <label htmlFor="password" className="block text-purple-700 font-black mb-2 ml-2 flex items-center gap-2">
               <Lock size={18} aria-hidden="true" /> Mật khẩu
            </label>
            <input
              id="password"
              name="password"
              type="password"
              required
              value={password}
              onChange={(e) => {
                setPassword(e.target.value);
                setStatus('idle');
              }}
              className="w-full px-6 py-4 rounded-2xl border-4 border-purple-50 focus:border-purple-300 focus:outline-none text-lg transition-all bg-purple-50/50 font-bold text-purple-800"
              placeholder="Nhập mật khẩu"
              autoComplete="current-password"
            />
          </div>

          <div className="pt-2">
            <Button type="submit" variant="primary" size="lg" className="w-full text-2xl py-5 bg-gradient-to-r from-sky-500 to-blue-600 hover:scale-[1.02] active:scale-95 transition-transform shadow-xl">
              Đăng nhập ngay
            </Button>
            <aside className="text-center mt-4 text-gray-400 text-xs font-bold uppercase tracking-tight">
              Gợi ý: <span className="text-sky-400">admin</span> / <span className="text-purple-400">admin</span>
            </aside>
          </div>
        </form>

        {/* Thông báo trạng thái */}
        <div 
          role="status"
          aria-live="polite"
          className={`mt-6 flex items-center justify-center gap-2 text-lg font-black transition-all duration-300 ${
            status === 'idle' ? 'opacity-0 translate-y-4' : 'opacity-100 translate-y-0'
          } ${status === 'success' ? 'text-green-500' : 'text-red-500'}`}
        >
          {status === 'success' && (
            <>
              <CheckCircle size={28} className="animate-bounce" aria-hidden="true" />
              <span>Chào mừng bé trở lại!</span>
            </>
          )}
          {status === 'error' && (
            <>
              <XCircle size={28} className="animate-shake" aria-hidden="true" />
              <span>Sai rồi, thử lại nhé!</span>
            </>
          )}
        </div>
      </main>

      <footer className="mt-8 text-sky-800/60 font-bold text-sm">
        <p>&copy; 2025 KidZone - Phiên bản HTML5 Chuẩn</p>
      </footer>
    </section>
  );
};