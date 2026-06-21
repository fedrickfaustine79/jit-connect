/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { User } from '../types';
import { Lock, Mail, Eye, EyeOff, ShieldCheck, ArrowLeft } from 'lucide-react';
import JITLogo from './JITLogo';
import { apiUrl } from '../api';

interface SuperAdminLoginProps {
  onLoginSuccess: (token: string, user: User) => void;
  onBackToNormal: () => void;
}

export default function SuperAdminLogin({ onLoginSuccess, onBackToNormal }: SuperAdminLoginProps) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim() || !password.trim()) {
      setError('Please fill in both email and password.');
      return;
    }

    setLoading(true);
    setError('');

    const requestUrl = apiUrl('/api/auth/login');
    console.log(`[SUPER ADMIN LOGIN FETCH REQUEST] URL: ${requestUrl}, Email: ${email.trim()}`);

    try {
      const res = await fetch(requestUrl, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          email: email.trim(),
          password: password.trim(),
        }),
      });

      console.log(`[SUPER ADMIN LOGIN FETCH RESPONSE] Status: ${res.status}`);
      const headersObj: { [key: string]: string } = {};
      res.headers.forEach((val, key) => { headersObj[key] = val; });
      console.log('[SUPER ADMIN LOGIN FETCH RESPONSE] Headers:', headersObj);

      const rawText = await res.text();
      console.log(`[SUPER ADMIN LOGIN FETCH RESPONSE] Raw Body Prefix: ${rawText.substring(0, 300)}`);

      let data: any;
      try {
        data = JSON.parse(rawText);
      } catch (jsonErr) {
        console.error('[SUPER ADMIN LOGIN FETCH RESPONSE] Could not parse JSON response body:', jsonErr);
        throw new Error(`Server returned HTML/Invalid format instead of JSON. Raw: ${rawText.substring(0, 100)}`);
      }

      if (!res.ok) {
        throw new Error(data.message || data.error || 'Authentication failed.');
      }

      // Secure Role Check - ONLY Super Admins and Admins allowed through this portal
      if (data.user && data.user.role !== 'admin' && data.user.role !== 'super_admin') {
        throw new Error('Access Denied: This portal is strictly restricted to JIT Connect Super Admins only.');
      }

      // Successfully authenticated as Super Admin
      onLoginSuccess(data.token, data.user);
      
      // Update browser URL cleanly to root
      window.history.pushState({}, '', '/');
      window.dispatchEvent(new PopStateEvent('popstate'));
    } catch (err: any) {
      console.error('[SUPER ADMIN LOGIN ERROR DETECTED]', err);
      setError(err.message || 'Incorrect email or password.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#0A0A0A] text-white flex flex-col items-center justify-center px-6 py-12 relative overflow-hidden" id="super-admin-portal">
      {/* Visual backgrounds */}
      <div className="absolute top-0 right-0 h-[450px] w-[450px] rounded-full bg-[#1F2466]/10 blur-[130px]" />
      <div className="absolute bottom-0 left-0 h-[450px] w-[450px] rounded-full bg-[#F16422]/5 blur-[130px]" />

      <div className="w-full max-w-sm space-y-8 z-10 animate-fade-in text-center">
        {/* Logo and Titles */}
        <div className="space-y-3">
          <div className="flex justify-center">
            <div className="p-4 bg-white/5 border border-white/10 rounded-2xl inline-block shadow-xl">
              <JITLogo size={64} showText={false} light={true} />
            </div>
          </div>
          <div>
            <span className="inline-flex items-center gap-1.5 font-mono text-[9px] uppercase tracking-widest text-[#F16422] font-black bg-[#F16422]/10 px-3 py-1 rounded-full border border-[#F16422]/20">
              <ShieldCheck className="h-3 w-3" /> Secure Administrative Console
            </span>
            <h1 className="text-2xl font-black text-white tracking-tight mt-3">SUPER ADMIN LOGIN</h1>
            <p className="text-xs text-slate-400 mt-1">Authorized access credentials required to manage academic directories.</p>
          </div>
        </div>

        {/* Login Box */}
        <div className="bg-white/5 border border-white/10 rounded-2xl p-6 md:p-8 text-left shadow-2xl backdrop-blur-sm">
          <form onSubmit={handleSubmit} className="space-y-4" id="super-admin-login-form">
            {error && (
              <div className="rounded-lg border border-red-500/20 bg-red-500/10 p-3 text-xs text-red-400 font-bold" id="admin-login-error">
                {error}
              </div>
            )}

            <div>
              <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1.5">Administrative Email Address</label>
              <div className="relative">
                <Mail className="absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  type="email"
                  required
                  placeholder="admin@jit.edu"
                  className="w-full rounded-lg border border-white/10 bg-white/5 py-2.5 pl-10 pr-4 text-xs text-white placeholder-slate-500 outline-none transition focus:border-[#F16422] focus:ring-1 focus:ring-[#F16422]"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  id="admin-email-input"
                  disabled={loading}
                />
              </div>
            </div>

            <div>
              <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1.5">Authorized Key Phrase</label>
              <div className="relative">
                <Lock className="absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  type={showPassword ? 'text' : 'password'}
                  required
                  placeholder="••••••••"
                  className="w-full rounded-lg border border-white/10 bg-white/5 py-2.5 pl-10 pr-10 text-xs text-white placeholder-slate-500 outline-none transition focus:border-[#F16422] focus:ring-1 focus:ring-[#F16422]"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  id="admin-password-input"
                  disabled={loading}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute top-1/2 right-3 -translate-y-1/2 text-slate-400 hover:text-white transition focus:outline-none cursor-pointer"
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>

            <div className="pt-2">
              <button
                type="submit"
                disabled={loading}
                className="w-full rounded-lg bg-[#F16422] text-white hover:bg-[#d55214] py-2.5 text-xs font-black uppercase tracking-widest transition-all select-none shadow-lg shadow-[#F16422]/10 flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50"
              >
                {loading ? 'Authenticating...' : 'Sign In To Terminal'}
              </button>
            </div>
          </form>
        </div>

        {/* Back navigation */}
        <div className="pt-2">
          <button
            onClick={onBackToNormal}
            className="inline-flex items-center gap-1 text-xs text-slate-400 hover:text-[#F16422] font-semibold transition cursor-pointer"
          >
            <ArrowLeft className="h-3.5 w-3.5" /> Back to Student & Lecturer logins
          </button>
        </div>
      </div>
    </div>
  );
}
