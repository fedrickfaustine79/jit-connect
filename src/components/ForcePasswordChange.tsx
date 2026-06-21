import React, { useState } from 'react';
import { motion } from 'motion/react';
import { ShieldAlert, Lock, Eye, EyeOff, Loader2, CheckCircle2 } from 'lucide-react';
import { User } from '../types';
import JITLogo from './JITLogo';
import { apiUrl } from '../api';

interface ForcePasswordChangeProps {
  currentUser: User;
  onPasswordChanged: (updatedUser: User) => void;
  onLogout: () => void;
}

export default function ForcePasswordChange({ currentUser, onPasswordChanged, onLogout }: ForcePasswordChangeProps) {
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPass, setShowPass] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [success, setSuccess] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');

    if (newPassword.length < 6) {
      setErrorMsg('Password should be at least 6 characters long for academic security regulations.');
      return;
    }

    if (newPassword !== confirmPassword) {
      setErrorMsg('Passwords do not match. Please verify both inputs.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch(apiUrl('/api/auth/change-password'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          userId: currentUser.id,
          newPassword
        })
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Failed to update campus password.');
      }

      setSuccess(true);
      // Let success state play for 1.5 seconds then notify parent app
      setTimeout(() => {
        onPasswordChanged({
          ...currentUser,
          mustChangePassword: false
        });
      }, 1500);

    } catch (err: any) {
      setErrorMsg(err.message || 'An error occurred during password configuration.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F8FAFC] flex flex-col items-center justify-center p-4 selection:bg-brand-orange/20" id="force-password-change-screen">
      <div className="absolute top-0 right-0 h-96 w-96 rounded-full bg-brand-navy/5 blur-[120px] pointer-events-none" />
      <div className="absolute bottom-0 left-0 h-96 w-96 rounded-full bg-brand-orange/5 blur-[120px] pointer-events-none" />

      <motion.div 
        initial={{ opacity: 0, y: 15 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4 }}
        className="w-full max-w-md bg-white rounded-2xl border border-slate-200 shadow-xl overflow-hidden z-10"
      >
        {/* Top Header Highlight */}
        <div className="bg-[#1F2466] p-6 text-white text-center relative">
          <div className="flex justify-center mb-3">
            <JITLogo size={50} showText={false} light={true} />
          </div>
          <h2 className="text-lg font-black tracking-tight text-white uppercase">Security Policy Activation</h2>
          <p className="text-xs text-slate-300 mt-1 max-w-xs mx-auto">You are logging in using a temporary security passcode. Please establish a personal password to activate your campus portal credentials.</p>
        </div>

        {/* Content Body */}
        <div className="p-6 md:p-8">
          {success ? (
            <motion.div 
              initial={{ scale: 0.95 }}
              animate={{ scale: 1 }}
              className="text-center py-8 space-y-3"
              id="password-success-feedback"
            >
              <CheckCircle2 className="h-12 w-12 text-[#F16422] mx-auto animate-[bounce_1s_infinite]" />
              <h3 className="text-base font-bold text-slate-800">Password Configured Successfully</h3>
              <p className="text-xs text-slate-500">Establishing highly secure campus connection details...</p>
            </motion.div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              
              <div className="bg-amber-50 border border-amber-200 rounded-lg p-3 flex gap-2.5 text-xs text-amber-800">
                <ShieldAlert className="h-5 w-5 text-amber-600 flex-shrink-0 mt-0.5" />
                <div>
                  <span className="font-bold">Password Change Required</span>
                  <p className="text-[11px] text-amber-700 font-medium mt-0.5">Your accounts must change this passphrase prior to accessing student, lecturer, or operations dashboards.</p>
                </div>
              </div>

              {errorMsg && (
                <div className="p-3 bg-red-50 border border-red-200 text-red-700 text-xs rounded-lg font-semibold animate-shake" id="password-error-message">
                  {errorMsg}
                </div>
              )}

              {/* Email (Disabled Display) */}
              <div>
                <label className="block text-[10px] font-black uppercase text-slate-400 tracking-wider mb-1">Campus Profile Email</label>
                <div className="rounded-lg bg-slate-100 border border-slate-200 px-3.5 py-2 text-xs font-bold text-slate-500 select-none">
                  {currentUser.email}
                </div>
              </div>

              {/* New Password */}
              <div>
                <label className="block text-[10px] font-black uppercase text-brand-navy tracking-wider mb-1">Enter New Password</label>
                <div className="relative">
                  <Lock className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-400" />
                  <input
                    type={showPass ? 'text' : 'password'}
                    placeholder="Minimum 6 characters"
                    required
                    disabled={submitting}
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    className="w-full rounded-lg border border-slate-200 bg-slate-50 pl-9 pr-10 py-2.5 text-xs font-semibold outline-none focus:border-brand-orange focus:bg-white transition"
                    id="new-password-input"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPass(!showPass)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 cursor-pointer"
                  >
                    {showPass ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
              </div>

              {/* Confirm Password */}
              <div>
                <label className="block text-[10px] font-black uppercase text-brand-navy tracking-wider mb-1">Confirm New Password</label>
                <div className="relative">
                  <Lock className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-400" />
                  <input
                    type={showPass ? 'text' : 'password'}
                    placeholder="Verify secure password"
                    required
                    disabled={submitting}
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    className="w-full rounded-lg border border-slate-200 bg-slate-50 pl-9 pr-10 py-2.5 text-xs font-semibold outline-none focus:border-brand-orange focus:bg-white transition"
                    id="confirm-password-input"
                  />
                </div>
              </div>

              {/* Buttons */}
              <div className="pt-2 flex items-center justify-between gap-3">
                <button
                  type="button"
                  onClick={onLogout}
                  className="px-4 py-2.5 rounded-lg border border-slate-200 hover:bg-slate-50 text-slate-500 hover:text-slate-800 text-xs font-bold transition cursor-pointer"
                >
                  Sign Out
                </button>
                
                <button
                  type="submit"
                  disabled={submitting}
                  className="flex-1 bg-brand-orange hover:bg-orange-600 text-white font-bold text-xs py-2.5 px-4 rounded-lg flex items-center justify-center gap-1.5 shadow-md shadow-brand-orange/20 transition cursor-pointer disabled:opacity-50"
                  id="confirm-password-change-btn"
                >
                  {submitting ? (
                    <>
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      <span>Saving Credentials...</span>
                    </>
                  ) : (
                    <span>Configure Password</span>
                  )}
                </button>
              </div>

            </form>
          )}
        </div>
      </motion.div>
    </div>
  );
}
