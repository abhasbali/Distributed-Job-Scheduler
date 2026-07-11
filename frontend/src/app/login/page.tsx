'use client';

import { useState } from 'react';
import { motion } from 'framer-motion';
import { useRouter } from 'next/navigation';
import { Orbit, Mail, Lock, User } from 'lucide-react';
import { api } from '@/lib/api';
import { Button } from '@/components/ui/Button';

export default function LoginPage() {
  const router = useRouter();
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [email, setEmail] = useState('owner@example.com');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const result =
        mode === 'login' ? await api.login(email, password) : await api.register(email, password, name);
      window.localStorage.setItem('djs_access_token', result.accessToken);
      window.localStorage.setItem('djs_refresh_token', result.refreshToken);
      router.push('/dashboard');
    } catch (err: any) {
      setError(err.message ?? 'Something went wrong');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center p-6">
      <motion.div
        initial={{ opacity: 0, scale: 0.96 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.5 }}
        className="glass-strong rounded-3xl shadow-glass p-10 w-full max-w-md"
      >
        <div className="flex flex-col items-center mb-8">
          <div className="p-3 rounded-2xl bg-gradient-to-br from-neon-violet to-neon-cyan shadow-glow-violet mb-4 animate-drift">
            <Orbit size={28} className="text-white" />
          </div>
          <h1 className="text-2xl font-display font-semibold text-gradient">Orbital</h1>
          <p className="text-slate-400 text-sm mt-1">Distributed Job Scheduler</p>
        </div>

        <div className="flex glass rounded-xl p-1 mb-6">
          {(['login', 'register'] as const).map((m) => (
            <button
              key={m}
              onClick={() => setMode(m)}
              className={`flex-1 py-2 rounded-lg text-sm font-medium transition-colors ${
                mode === m ? 'bg-gradient-to-r from-neon-violet to-neon-cyan text-white' : 'text-slate-400'
              }`}
            >
              {m === 'login' ? 'Sign In' : 'Register'}
            </button>
          ))}
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          {mode === 'register' && (
            <div className="glass rounded-xl px-3 py-2.5 flex items-center gap-2">
              <User size={16} className="text-slate-400" />
              <input
                required
                placeholder="Full name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="bg-transparent outline-none text-sm w-full placeholder:text-slate-500"
              />
            </div>
          )}
          <div className="glass rounded-xl px-3 py-2.5 flex items-center gap-2">
            <Mail size={16} className="text-slate-400" />
            <input
              required
              type="email"
              placeholder="Email address"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="bg-transparent outline-none text-sm w-full placeholder:text-slate-500"
            />
          </div>
          <div className="glass rounded-xl px-3 py-2.5 flex items-center gap-2">
            <Lock size={16} className="text-slate-400" />
            <input
              required
              type="password"
              placeholder="Password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="bg-transparent outline-none text-sm w-full placeholder:text-slate-500"
            />
          </div>

          {error && <p className="text-rose-400 text-sm">{error}</p>}

          <Button type="submit" className="w-full mt-2" disabled={loading}>
            {loading ? 'Please wait...' : mode === 'login' ? 'Sign In' : 'Create account'}
          </Button>
        </form>

        <p className="text-xs text-slate-500 text-center mt-6">
          Demo credentials: owner@example.com / Password123!
        </p>
      </motion.div>
    </div>
  );
}
