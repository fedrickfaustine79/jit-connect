/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import JITLogo from './JITLogo';
import { Eye, EyeOff, Check, X, Shield, Lock, Mail, User, BookOpen, Key, UserSquare2 } from 'lucide-react';

interface AuthScreensProps {
  onLoginSuccess: (token: string, user: any) => void;
}

export default function AuthScreens({ onLoginSuccess }: AuthScreensProps) {
  const [view, setView] = useState<'login' | 'register' | 'forgot'>('login');
  
  // Login States
  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [loginShowPassword, setLoginShowPassword] = useState(false);
  const [loginError, setLoginError] = useState('');
  const [loginLoading, setLoginLoading] = useState(false);

  // Register States
  const [regName, setRegName] = useState('');
  const [regEmail, setRegEmail] = useState('');
  const [regPassword, setRegPassword] = useState('');
  const [regShowPassword, setRegShowPassword] = useState(false);
  const [regRole, setRegRole] = useState<'student' | 'lecturer' | 'admin'>('student');
  const [regDept, setRegDept] = useState('ICT');
  const [regError, setRegError] = useState('');
  const [regLoading, setRegLoading] = useState(false);
  const [regSuccess, setRegSuccess] = useState('');

  // Forgot Password States
  const [forgotEmail, setForgotEmail] = useState('');
  const [forgotSubmitted, setForgotSubmitted] = useState(false);
  const [forgotError, setForgotError] = useState('');

  // Password strength calculation
  const [strengthScore, setStrengthScore] = useState(0);
  const [strengthLabel, setStrengthLabel] = useState('Too Short');
  const [strengthColor, setStrengthColor] = useState('bg-slate-700');

  useEffect(() => {
    if (!regPassword) {
      setStrengthScore(0);
      setStrengthLabel('No password entered');
      setStrengthColor('bg-slate-700');
      return;
    }
    let score = 0;
    if (regPassword.length >= 6) score += 1;
    if (regPassword.length >= 10) score += 1;
    if (/[A-Z]/.test(regPassword)) score += 1;
    if (/[0-9]/.test(regPassword)) score += 1;
    if (/[^A-Za-z0-9]/.test(regPassword)) score += 1;

    setStrengthScore(score);

    if (score <= 1) {
      setStrengthLabel('Weak');
      setStrengthColor('bg-red-500');
    } else if (score <= 3) {
      setStrengthLabel('Medium');
      setStrengthColor('bg-amber-500');
    } else {
      setStrengthLabel('Strong (Secure)');
      setStrengthColor('bg-emerald-500');
    }
  }, [regPassword]);

  // Handle Standard Login
  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!loginEmail || !loginPassword) {
      setLoginError('Please supply all credentials.');
      return;
    }
    setLoginError('');
    setLoginLoading(true);

    const requestUrl = '/api/auth/login';
    console.log(`[LOGIN FETCH REQUEST] URL: ${requestUrl}, Email: ${loginEmail}`);

    try {
      const response = await fetch(requestUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: loginEmail, password: loginPassword })
      });

      console.log(`[LOGIN FETCH RESPONSE] Status: ${response.status}`);
      const headersObj: { [key: string]: string } = {};
      response.headers.forEach((val, key) => { headersObj[key] = val; });
      console.log('[LOGIN FETCH RESPONSE] Headers:', headersObj);

      const rawText = await response.text();
      console.log(`[LOGIN FETCH RESPONSE] Raw Body Prefix: ${rawText.substring(0, 300)}`);

      let data: any;
      try {
        data = JSON.parse(rawText);
      } catch (jsonErr) {
        console.error('[LOGIN FETCH RESPONSE] Could not parse JSON response body:', jsonErr);
        throw new Error(`Server returned HTML/Invalid format instead of JSON. Raw: ${rawText.substring(0, 100)}`);
      }

      if (!response.ok) {
        throw new Error(data.message || data.error || 'Login session credentials unauthorized.');
      }
      onLoginSuccess(data.token, data.user);
    } catch (err: any) {
      console.error('[LOGIN ERROR DETECTED]', err);
      setLoginError(err.message || 'Incorrect email or password.');
    } finally {
      setLoginLoading(false);
    }
  };

  // Quick Account selector for testing credentials easily
  const triggerQuickLogin = async (email: string) => {
    setLoginEmail(email);
    setLoginPassword('password');
    setLoginError('');
    setLoginLoading(true);

    const requestUrl = '/api/auth/login';
    console.log(`[QUICK LOGIN FETCH REQUEST] URL: ${requestUrl}, Email: ${email}`);

    try {
      const response = await fetch(requestUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password: 'password' })
      });

      console.log(`[QUICK LOGIN FETCH RESPONSE] Status: ${response.status}`);
      const headersObj: { [key: string]: string } = {};
      response.headers.forEach((val, key) => { headersObj[key] = val; });
      console.log('[QUICK LOGIN FETCH RESPONSE] Headers:', headersObj);

      const rawText = await response.text();
      console.log(`[QUICK LOGIN FETCH RESPONSE] Raw Body Prefix: ${rawText.substring(0, 300)}`);

      let data: any;
      try {
        data = JSON.parse(rawText);
      } catch (jsonErr) {
        console.error('[QUICK LOGIN FETCH RESPONSE] Could not parse JSON response body:', jsonErr);
        throw new Error(`Server returned HTML/Invalid format instead of JSON. Raw: ${rawText.substring(0, 100)}`);
      }

      if (!response.ok) {
        throw new Error(data.message || data.error || 'Quick authentication rejected.');
      }
      onLoginSuccess(data.token, data.user);
    } catch (err: any) {
      console.error('[QUICK LOGIN ERROR DETECTED]', err);
      setLoginError(err.message);
    } finally {
      setLoginLoading(false);
    }
  };

  // Handle Register
  const handleRegisterSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!regName || !regEmail || !regPassword) {
      setRegError('Please compile all necessary fields.');
      return;
    }
    if (regPassword.length < 6) {
      setRegError('Password must contain at least 6 characters.');
      return;
    }
    setRegError('');
    setRegLoading(true);

    try {
      const response = await fetch('/api/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: regName,
          email: regEmail,
          password: regPassword,
          role: 'student',
          department: regDept
        })
      });
      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || 'Registration failed.');
      }
      setRegSuccess('Registration completed! Automatically entering dashboard...');
      setTimeout(() => {
        onLoginSuccess(data.token, data.user);
      }, 1000);
    } catch (err: any) {
      setRegError(err.message);
    } finally {
      setRegLoading(false);
    }
  };

  const handleForgotSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!forgotEmail) {
      setForgotError('Please enter your email register route.');
      return;
    }
    setForgotError('');
    setForgotSubmitted(true);
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-brand-gray px-4 py-16 text-brand-black relative overflow-hidden" id="jit-auth-flow-main">
      {/* Dynamic Backing Elements */}
      <div className="absolute top-[20%] left-[15%] h-80 w-80 rounded-full bg-brand-navy/5 blur-[130px]" />
      <div className="absolute bottom-[20%] right-[15%] h-96 w-96 rounded-full bg-brand-orange/5 blur-[130px]" />

      <div className="relative w-full max-w-md rounded-2xl border border-slate-200/80 bg-white p-8 shadow-xl z-10" id="jit-auth-card">
        {/* Logo and Header Block */}
        <div className="mb-6 flex flex-col items-center">
          <JITLogo size={85} showText={false} light={false} />
          <h1 className="mt-4 text-3xl font-black tracking-tight text-brand-navy">JIT Connect</h1>
          <p className="text-center text-xs text-slate-500 mt-1.5 font-medium">
            {view === 'login' && 'Sign in to access your classes, materials & chats.'}
            {view === 'register' && 'Enter your registration details.'}
            {view === 'forgot' && 'Reset your security password.'}
          </p>
        </div>

        {/* ==================== VIEW: LOGIN ==================== */}
        {view === 'login' && (
          <form onSubmit={handleLoginSubmit} className="space-y-4" id="jit-login-form">
            {loginError && (
              <div className="rounded-lg border border-red-200 bg-red-50 p-3 text-xs text-red-700 font-medium" id="login-error-alert">
                {loginError}
              </div>
            )}

            <div>
              <label className="block text-xs font-bold text-brand-navy uppercase tracking-wider mb-1.5">Email Address</label>
              <div className="relative">
                <Mail className="absolute top-1/2 left-3 h-4.5 w-4.5 -translate-y-1/2 text-slate-400" />
                <input
                  type="email"
                  required
                  placeholder="example@gmail.com"
                  className="w-full rounded-lg border border-slate-200 bg-slate-50 py-2.5 pl-10 pr-4 text-sm text-brand-black placeholder-slate-400 outline-none transition-all focus:border-brand-orange focus:ring-1 focus:ring-brand-orange"
                  value={loginEmail}
                  onChange={(e) => setLoginEmail(e.target.value)}
                  id="login-email-input"
                />
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="block text-xs font-bold text-brand-navy uppercase tracking-wider">Password</label>
                <button
                  type="button"
                  className="text-xs text-brand-orange hover:text-brand-orange/85 transition font-semibold"
                  onClick={() => setView('forgot')}
                  id="forgot-password-toggle-link"
                >
                  Forgot password?
                </button>
              </div>
              <div className="relative">
                <Lock className="absolute top-1/2 left-3 h-4.5 w-4.5 -translate-y-1/2 text-slate-400" />
                <input
                  type={loginShowPassword ? 'text' : 'password'}
                  required
                  placeholder="••••••••"
                  className="w-full rounded-lg border border-slate-200 bg-slate-50 py-2.5 pl-10 pr-10 text-sm text-brand-black placeholder-slate-400 outline-none transition-all focus:border-brand-orange focus:ring-1 focus:ring-brand-orange"
                  value={loginPassword}
                  onChange={(e) => setLoginPassword(e.target.value)}
                  id="login-password-input"
                />
                <button
                  type="button"
                  className="absolute top-1/2 right-3 -translate-y-1/2 text-slate-400 hover:text-brand-navy"
                  onClick={() => setLoginShowPassword(!loginShowPassword)}
                  id="login-password-eye"
                >
                  {loginShowPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={loginLoading}
              className="w-full rounded-lg bg-brand-orange py-2.5 text-sm font-semibold text-white shadow-md transition-all hover:bg-brand-orange/95 hover:shadow-lg disabled:opacity-50 select-none cursor-pointer"
              id="login-submit-button"
            >
              {loginLoading ? 'Authenticating...' : 'Sign In'}
            </button>



            <p className="mt-4 text-center text-xs text-slate-500 font-medium" id="register-trigger-row">
              Don't have an academic account?{' '}
              <button
                type="button"
                className="font-bold text-brand-orange hover:text-brand-orange/85 transition cursor-pointer"
                onClick={() => setView('register')}
                id="register-toggle-link"
              >
                Sign Up Here
              </button>
            </p>

            <div className="pt-4 mt-4 border-t border-slate-100 text-center">
              <button
                type="button"
                onClick={() => {
                  window.history.pushState({}, '', '/super-admin/login');
                  window.dispatchEvent(new PopStateEvent('popstate'));
                }}
                className="text-[11px] text-slate-400 hover:text-brand-navy font-semibold transition cursor-pointer inline-flex items-center gap-1"
              >
                Super Admin Console Key
              </button>
            </div>
          </form>
        )}

        {/* ==================== VIEW: REGISTER ==================== */}
        {view === 'register' && (
          <form onSubmit={handleRegisterSubmit} className="space-y-4" id="jit-register-form">
            {regError && (
              <div className="rounded-lg border border-red-200 bg-red-50 p-3 text-xs text-red-700 font-medium" id="reg-error-alert">
                {regError}
              </div>
            )}
            {regSuccess && (
              <div className="rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-xs text-emerald-700 font-medium" id="reg-success-alert">
                {regSuccess}
              </div>
            )}

            <div>
              <label className="block text-xs font-bold text-brand-navy uppercase tracking-wider mb-1.5">Full Name</label>
              <div className="relative">
                <User className="absolute top-1/2 left-3 h-4.5 w-4.5 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  required
                  placeholder="e.g. Fedrick Faustine"
                  className="w-full rounded-lg border border-slate-200 bg-slate-50 py-2.5 pl-10 pr-4 text-sm text-brand-black placeholder-slate-400 outline-none transition-all focus:border-brand-orange focus:ring-1 focus:ring-brand-orange"
                  value={regName}
                  onChange={(e) => setRegName(e.target.value)}
                  id="reg-name-input"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-brand-navy uppercase tracking-wider mb-1.5">Email Address</label>
              <div className="relative">
                <Mail className="absolute top-1/2 left-3 h-4.5 w-4.5 -translate-y-1/2 text-slate-400" />
                <input
                  type="email"
                  required
                  placeholder="e.g. studentname@gmail.com"
                  className="w-full rounded-lg border border-slate-200 bg-slate-50 py-2.5 pl-10 pr-4 text-sm text-brand-black placeholder-slate-400 outline-none transition-all focus:border-brand-orange focus:ring-1 focus:ring-brand-orange"
                  value={regEmail}
                  onChange={(e) => setRegEmail(e.target.value)}
                  id="reg-email-input"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-bold text-brand-navy uppercase tracking-wider mb-1.5">Department</label>
                <select
                  className="w-full rounded-lg border border-slate-200 bg-slate-50 py-2.5 px-3 text-xs text-brand-black outline-none focus:border-brand-orange focus:ring-1 focus:ring-brand-orange cursor-pointer"
                  value={regDept}
                  onChange={(e) => setRegDept(e.target.value)}
                  id="reg-dept-select"
                >
                  <option value="ICT">ICT</option>
                  <option value="MPEM">MPEM</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-brand-navy uppercase tracking-wider mb-1.5">Password</label>
                <div className="relative">
                  <Lock className="absolute top-1/2 left-2.5 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  <input
                    type={regShowPassword ? 'text' : 'password'}
                    required
                    placeholder="Min 6 chars"
                    className="w-full rounded-lg border border-slate-200 bg-slate-50 py-2.5 pl-8 pr-8 text-sm text-brand-black placeholder-slate-400 outline-none transition-all focus:border-brand-orange focus:ring-1 focus:ring-brand-orange"
                    value={regPassword}
                    onChange={(e) => setRegPassword(e.target.value)}
                    id="reg-password-input"
                  />
                  <button
                    type="button"
                    className="absolute top-1/2 right-2.5 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                    onClick={(e) => { e.preventDefault(); setRegShowPassword(!regShowPassword); }}
                    id="reg-password-eye"
                  >
                    {regShowPassword ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
                  </button>
                </div>
              </div>
            </div>

            {/* Password strength visual tracker bar */}
            {regPassword && (
              <div className="space-y-1" id="reg-password-strength-panel">
                <div className="flex items-center justify-between text-[10px]">
                  <span className="text-slate-500 font-semibold">Password Strength:</span>
                  <span className="font-bold text-brand-navy">{strengthLabel}</span>
                </div>
                <div className="flex h-1.5 w-full gap-1 rounded-full bg-slate-100 overflow-hidden">
                  <div className={`h-full ${strengthColor}`} style={{ width: `${(strengthScore / 5) * 100}%` }} />
                </div>
                <p className="text-[9px] text-slate-400 font-medium leading-tight">
                  For optimal system security, match uppercase characters, digits, and a symbol.
                </p>
              </div>
            )}

            <button
              type="submit"
              disabled={regLoading}
              className="w-full rounded-lg bg-brand-navy py-2.5 text-sm font-semibold text-white shadow-md transition-all hover:bg-brand-navy-dark hover:shadow-lg disabled:opacity-50 cursor-pointer"
              id="reg-submit-button"
            >
              {regLoading ? 'Registering Account...' : 'Create Account'}
            </button>

            <p className="text-center text-xs text-slate-500 font-medium mt-2">
              Already have an academic account?{' '}
              <button
                type="button"
                className="font-bold text-brand-orange hover:text-brand-orange/85 transition cursor-pointer"
                onClick={() => setView('login')}
                id="login-toggle-link"
              >
                Sign In Instead
              </button>
            </p>
          </form>
        )}

        {/* ==================== VIEW: FORGOT PASSWORD ==================== */}
        {view === 'forgot' && (
          <form onSubmit={handleForgotSubmit} className="space-y-4" id="jit-forgot-form">
            {forgotSubmitted ? (
              <div className="space-y-4 text-center py-4" id="forgot-success-panel">
                <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-emerald-50 border border-emerald-200 text-emerald-600">
                  <Check className="h-6 w-6" />
                </div>
                <h3 className="text-md font-bold text-brand-navy">Reset Link Despatched!</h3>
                <p className="text-xs text-slate-500 leading-relaxed font-medium">
                  We have forwarded an authentication code verification link directly to <span className="text-brand-black font-bold">{forgotEmail}</span>. Please verify your portal updates shortly.
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setView('login');
                    setForgotSubmitted(false);
                  }}
                  className="w-full rounded-lg bg-brand-orange py-2.5 text-xs font-semibold text-white transition hover:bg-brand-orange/95 cursor-pointer"
                  id="forgot-return-btn"
                >
                  Return to Portal Login
                </button>
              </div>
            ) : (
              <>
                {forgotError && (
                  <div className="rounded-lg border border-red-200 bg-red-50 p-3 text-xs text-red-700 font-medium" id="forgot-error-alert">
                    {forgotError}
                  </div>
                )}
                <div>
                  <label className="block text-xs font-bold text-brand-navy uppercase tracking-wider mb-1.5">Your Registered Email</label>
                  <div className="relative">
                    <Mail className="absolute top-1/2 left-3 h-4.5 w-4.5 -translate-y-1/2 text-slate-400" />
                    <input
                      type="email"
                      required
                      placeholder="e.g. example@gmail.com"
                      className="w-full rounded-lg border border-slate-200 bg-slate-50 py-2.5 pl-10 pr-4 text-sm text-brand-black placeholder-slate-400 outline-none transition-all focus:border-brand-orange focus:ring-1 focus:ring-brand-orange"
                      value={forgotEmail}
                      onChange={(e) => setForgotEmail(e.target.value)}
                      id="forgot-email-input"
                    />
                  </div>
                </div>

                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => setView('login')}
                    className="flex-1 rounded-lg border border-slate-200 bg-slate-50 py-2.5 text-xs font-bold text-slate-500 hover:text-brand-black hover:bg-slate-100 transition cursor-pointer"
                    id="forgot-cancel-btn"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="flex-1 rounded-lg bg-brand-orange py-2.5 text-xs font-bold text-white shadow-sm hover:bg-brand-orange/95 transition cursor-pointer"
                    id="forgot-submit-btn"
                  >
                    Request Reset
                  </button>
                </div>
              </>
            )}
          </form>
        )}
      </div>
    </div>
  );
}
