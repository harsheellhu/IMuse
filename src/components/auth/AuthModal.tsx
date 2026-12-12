import React, { useState } from 'react';
import { Mail, Key, Zap } from 'lucide-react';
import { useStore } from '../../store/useStore';
import { authApi } from '../../api/auth';
import { Dialog } from '../dialog/Dialog';

export function AuthModal() {
  const { isAuthModalOpen, setAuthModalOpen, login } = useStore();
  const [mode, setMode] = useState<'signin' | 'signup'>('signin');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email || !password) return;
    
    setIsLoading(true);
    setError(null);
    try {
      if (mode === 'signin') {
        const user = await authApi.login({ email, password });
        useStore.setState({ currentUser: user });
        login();
      } else {
        const username = email.split('@')[0] + Math.floor(Math.random() * 1000);
        const user = await authApi.register({ username, email, password });
        useStore.setState({ currentUser: user as any });
        login();
      }
    } catch (err: any) {
      setError(err.message || 'An error occurred');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <Dialog
      isOpen={isAuthModalOpen}
      onClose={() => setAuthModalOpen(false)}
      size="compact"
      title={mode === 'signin' ? 'Welcome Back' : 'Join the Archive'}
      description={
        mode === 'signin'
          ? 'Sign in to access your saved artifacts and personal collections.'
          : 'Create an account to start curating your own visual universe.'
      }
      bodyClassName="px-6 py-6 md:px-8"
    >
      <form onSubmit={handleSubmit} className="flex flex-col gap-4">
        {error && (
          <div className="p-2.5 rounded-lg bg-red-500/10 border border-red-500/20 text-red-500 text-xs text-center">
            {error}
          </div>
        )}

        <div className="relative">
          <Mail className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-text-muted" />
          <input
            type="email"
            placeholder="Email address"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="w-full h-11 pl-11 pr-4 bg-surface/80 border border-border-subtle focus:border-accent-primary rounded-xl text-xs text-text-primary placeholder:text-text-muted/60 transition-all outline-none"
            required
            autoFocus
          />
        </div>

        <div className="relative">
          <Key className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-text-muted" />
          <input
            type="password"
            placeholder="Password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="w-full h-11 pl-11 pr-4 bg-surface/80 border border-border-subtle focus:border-accent-primary rounded-xl text-xs text-text-primary placeholder:text-text-muted/60 transition-all outline-none"
            required
          />
        </div>

        <button
          type="submit"
          disabled={isLoading}
          className="mt-2 w-full h-11 rounded-full bg-text-primary text-bg-base flex items-center justify-center text-xs uppercase tracking-[0.2em] font-medium hover:opacity-90 active:scale-[0.99] transition-all disabled:opacity-50 cursor-pointer shadow-md"
        >
          {isLoading ? 'Processing...' : mode === 'signin' ? 'Sign In' : 'Create Account'}
        </button>
      </form>

      {/* Separator */}
      <div className="flex items-center gap-4 my-5">
        <div className="flex-1 h-px bg-border-subtle/50" />
        <span className="text-[10px] tracking-widest uppercase text-text-muted font-mono">or</span>
        <div className="flex-1 h-px bg-border-subtle/50" />
      </div>

      {/* Google Login */}
      <a
        href={(import.meta as any).env?.VITE_BACKEND_URL ? `${(import.meta as any).env.VITE_BACKEND_URL}/api/auth/google` : 'http://localhost:3001/api/auth/google'}
        className="w-full h-11 mb-2.5 rounded-full border border-border-subtle text-text-primary flex items-center justify-center text-xs tracking-wider font-medium hover:bg-surface transition-all gap-2.5 bg-surface/40 cursor-pointer"
      >
        <svg className="w-4 h-4" viewBox="0 0 24 24">
          <path
            d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
            fill="#4285F4"
          />
          <path
            d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
            fill="#34A853"
          />
          <path
            d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
            fill="#FBBC05"
          />
          <path
            d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
            fill="#EA4335"
          />
        </svg>
        Continue with Google
      </a>

      {/* Demo Login */}
      <button
        type="button"
        onClick={async () => {
          setIsLoading(true);
          setError(null);
          try {
            const user = await authApi.login({ email: 'demo@imuse.app', password: 'demo' });
            useStore.setState({ currentUser: user });
            login();
          } catch (err: any) {
            setError(err.message || 'Demo login failed');
          } finally {
            setIsLoading(false);
          }
        }}
        disabled={isLoading}
        className="w-full h-11 rounded-full border border-border-subtle text-text-primary flex items-center justify-center text-xs uppercase tracking-[0.15em] hover:bg-surface transition-all disabled:opacity-50 gap-2 cursor-pointer bg-surface/30"
      >
        <Zap className="w-4 h-4 text-accent-primary" />
        Try Demo — No Sign Up Needed
      </button>

      <div className="mt-5 text-center">
        <button
          type="button"
          onClick={() => setMode(mode === 'signin' ? 'signup' : 'signin')}
          className="text-xs text-text-secondary hover:text-text-primary transition-colors tracking-wide underline-offset-4 hover:underline cursor-pointer"
        >
          {mode === 'signin' 
            ? "Don't have an account? Create one." 
            : "Already have an account? Sign in."}
        </button>
      </div>
    </Dialog>
  );
}
