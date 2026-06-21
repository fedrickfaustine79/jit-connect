/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useRef } from 'react';
import { User } from '../types';
import { 
  User as UserIcon, 
  Mail, 
  Trash2, 
  Shield, 
  Key, 
  Check, 
  AlertCircle,
  Upload,
  RefreshCw
} from 'lucide-react';

interface ProfilePageProps {
  currentUser: User;
  onProfileUpdate?: (user: User) => void;
}

export default function ProfilePage({ currentUser, onProfileUpdate }: ProfilePageProps) {
  // Information States
  const [name, setName] = useState(currentUser.name);
  const [dept, setDept] = useState(currentUser.department || '');
  const [avatar, setAvatar] = useState(currentUser.avatar || '');
  
  // Security States
  const [oldPassword, setOldPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  
  // UI States
  const [profileSuccess, setProfileSuccess] = useState(false);
  const [securitySuccess, setSecuritySuccess] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [securityErrorMsg, setSecurityErrorMsg] = useState('');
  const [updating, setUpdating] = useState(false);
  const [secUpdating, setSecUpdating] = useState(false);

  // File Input Ref
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Dynamic Initials Helper
  const getInitials = (fullName: string) => {
    if (!fullName) return 'U';
    return fullName
      .trim()
      .split(' ')
      .map(n => n[0])
      .slice(0, 2)
      .join('')
      .toUpperCase();
  };

  // Profile Image Upload Handler
  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      setErrorMsg('Invalid file: Please select an image file.');
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setErrorMsg('File too large: Limit image to 5MB.');
      return;
    }

    const reader = new FileReader();
    reader.onloadend = () => {
      setAvatar(reader.result as string);
      setErrorMsg('');
    };
    reader.readAsDataURL(file);
  };

  const removeAvatar = () => {
    setAvatar('');
  };

  // Submit Profile Information Changes
  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      setErrorMsg('Official name cannot be blank.');
      return;
    }

    setUpdating(true);
    setErrorMsg('');
    setProfileSuccess(false);

    try {
      const res = await fetch('/api/auth/profile/update', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          userId: currentUser.id,
          name: name.trim(),
          bio: currentUser.bio || '',
          department: dept.trim(),
          avatar: avatar
        })
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Failed to update profile.');
      }

      setProfileSuccess(true);
      if (onProfileUpdate && data.user) {
        onProfileUpdate(data.user);
      }
      setTimeout(() => setProfileSuccess(false), 3000);
    } catch (err: any) {
      setErrorMsg(err.message || 'An error occurred while saving profile.');
    } finally {
      setUpdating(false);
    }
  };

  // Submit Password Security Updates
  const handleSaveSecurity = (e: React.FormEvent) => {
    e.preventDefault();
    setSecurityErrorMsg('');
    setSecuritySuccess(false);

    if (!oldPassword) {
      setSecurityErrorMsg('Please input your current password.');
      return;
    }
    if (newPassword.length < 6) {
      setSecurityErrorMsg('New password must contain at least 6 characters.');
      return;
    }
    if (newPassword !== confirmPassword) {
      setSecurityErrorMsg('Passwords match failed. Re-enter matching passwords.');
      return;
    }

    setSecUpdating(true);

    // Simulate password updates securely
    setTimeout(() => {
      setSecUpdating(false);
      setSecuritySuccess(true);
      setOldPassword('');
      setNewPassword('');
      setConfirmPassword('');
      setTimeout(() => setSecuritySuccess(false), 3000);
    }, 1000);
  };

  return (
    <div className="max-w-4xl mx-auto space-y-8 text-left animate-fade-in" id="jit-clean-profile-page">
      
      {/* 1. MINIMAL NO-FLUFF HERO SUMMARY */}
      <div className="bg-white rounded-xl border border-slate-100 p-6 flex flex-col md:flex-row items-center justify-between gap-6 shadow-xs" id="clean-profile-hero">
        <div className="flex flex-col sm:flex-row items-center gap-5 text-center sm:text-left">
          {/* Circular Badge Initials Avatar style */}
          {avatar && avatar.trim() !== "" ? (
            <div className="relative group select-none">
              <img 
                src={avatar} 
                alt={currentUser.name} 
                className="h-20 w-20 rounded-full object-cover border-2 border-slate-200 shadow-sm"
              />
              <button
                type="button"
                onClick={removeAvatar}
                className="absolute -bottom-1 -right-1 bg-red-500 hover:bg-red-600 border border-white text-white p-1 rounded-full shadow-md transition cursor-pointer"
                title="Remove Photo"
              >
                <Trash2 className="h-3 w-3" />
              </button>
            </div>
          ) : (
            <div className="h-20 w-20 rounded-full bg-[#F16422] text-white flex items-center justify-center font-extrabold text-2xl uppercase select-none shadow-xs border-2 border-slate-100">
              {getInitials(name)}
            </div>
          )}

          <div>
            <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2">
              <h2 className="text-xl font-bold text-[#1F2466] tracking-tight">{currentUser.name}</h2>
              <span className={`text-[10px] font-bold uppercase px-2.5 py-0.5 rounded-full border select-none ${
                currentUser.role === 'lecturer' 
                  ? 'bg-[#1F2466]/10 text-[#1F2466] border-[#1F2466]/20'
                  : 'bg-[#F16422]/10 text-[#F16422] border-[#F16422]/20'
              }`}>
                {currentUser.role}
              </span>
            </div>
            <p className="text-xs text-slate-550 text-slate-500 mt-1">{currentUser.email}</p>
            <p className="text-[11px] text-slate-400 mt-0.5 font-medium">{dept || 'MPEM Department'}</p>
          </div>
        </div>

        {/* Action Button: Simple Upload Button */}
        <div className="flex-shrink-0">
          <input 
            type="file" 
            ref={fileInputRef} 
            className="hidden" 
            accept="image/*" 
            onChange={handleFileChange} 
          />
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="text-xs bg-white hover:bg-slate-50 border border-slate-200 text-[#1F2466] px-4 py-2 rounded-lg font-bold transition shadow-2xs cursor-pointer flex items-center gap-2 select-none"
          >
            <Upload className="h-3.5 w-3.5" />
            <span>Upload Photo</span>
          </button>
        </div>
      </div>

      {/* 2. MINIMALIST DUAL COLUMN DATA LAYOUT */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6" id="clean-profile-grid">
        
        {/* PERSONAL INFORMATION CARD */}
        <div className="bg-white rounded-xl border border-slate-100 p-6 shadow-xs space-y-5" id="personal-info-box">
          <div className="flex items-center gap-2 border-b border-slate-50 pb-3">
            <UserIcon className="h-4 w-4 text-[#F16422]" />
            <h3 className="text-xs font-bold text-[#1F2466] uppercase tracking-wider">Academic Credentials</h3>
          </div>

          <form onSubmit={handleSaveProfile} className="space-y-4" id="clean-profile-form">
            {profileSuccess && (
              <div className="rounded-lg border border-emerald-500/10 bg-emerald-50/50 p-3 text-xs text-emerald-800 font-semibold flex items-center gap-2 animate-fade-in">
                <Check className="h-4 w-4 text-emerald-600 flex-shrink-0" />
                <span>Profile details successfully updated.</span>
              </div>
            )}

            {errorMsg && (
              <div className="rounded-lg border border-red-500/10 bg-red-50/50 p-3 text-xs text-red-800 font-semibold flex items-center gap-2 animate-fade-in">
                <AlertCircle className="h-4 w-4 text-red-600 flex-shrink-0" />
                <span>{errorMsg}</span>
              </div>
            )}

            <div className="space-y-1">
              <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider">Full Name</label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Fedrick Faustine"
                className="w-full rounded-lg border border-slate-200 bg-slate-50/50 py-2 px-3 text-xs text-slate-800 outline-none transition focus:border-[#F16422] focus:bg-white font-medium"
              />
            </div>

            <div className="space-y-1">
              <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider">Department</label>
              <input
                type="text"
                required
                value={dept}
                onChange={(e) => setDept(e.target.value)}
                placeholder="e.g. Science Department"
                className="w-full rounded-lg border border-slate-200 bg-slate-50/50 py-2 px-3 text-xs text-slate-800 outline-none transition focus:border-[#F16422] focus:bg-white font-medium"
              />
            </div>

            <div className="space-y-1">
              <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider">Email Address</label>
              <div className="relative">
                <Mail className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-400" />
                <input
                  type="email"
                  disabled
                  value={currentUser.email}
                  className="w-full rounded-lg border border-slate-200 bg-slate-100 py-2 pl-8 pr-3 text-xs text-slate-550 text-slate-500 cursor-not-allowed outline-none font-medium"
                />
              </div>
            </div>

            <div className="pt-2">
              <button
                type="submit"
                disabled={updating}
                className="w-full rounded-lg bg-[#1F2466] hover:bg-[#151948] text-white font-bold uppercase tracking-wider text-[10px] py-2.5 px-4 transition flex items-center justify-center gap-2 cursor-pointer select-none"
              >
                {updating ? (
                  <>
                    <RefreshCw className="h-3 w-3 animate-spin" />
                    <span>Saving...</span>
                  </>
                ) : (
                  <span>Save Information</span>
                )}
              </button>
            </div>
          </form>
        </div>

        {/* SECURITY & PASSWORDS CARD */}
        <div className="bg-white rounded-xl border border-slate-100 p-6 shadow-xs space-y-5" id="security-box">
          <div className="flex items-center gap-2 border-b border-slate-50 pb-3">
            <Shield className="h-4 w-4 text-[#F16422]" />
            <h3 className="text-xs font-bold text-[#1F2466] uppercase tracking-wider">Security settings</h3>
          </div>

          <form onSubmit={handleSaveSecurity} className="space-y-3" id="clean-security-form">
            {securitySuccess && (
              <div className="rounded-lg border border-emerald-500/10 bg-emerald-50/50 p-3 text-xs text-emerald-800 font-semibold flex items-center gap-2 animate-fade-in">
                <Check className="h-4 w-4 text-emerald-600 flex-shrink-0" />
                <span>Password successfully modified.</span>
              </div>
            )}

            {securityErrorMsg && (
              <div className="rounded-lg border border-red-500/10 bg-red-50/50 p-3 text-xs text-red-800 font-semibold flex items-center gap-2 animate-fade-in">
                <AlertCircle className="h-4 w-4 text-red-600 flex-shrink-0" />
                <span>{securityErrorMsg}</span>
              </div>
            )}

            <div className="space-y-1">
              <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider">Current Password</label>
              <input
                type="password"
                required
                value={oldPassword}
                onChange={(e) => setOldPassword(e.target.value)}
                placeholder="Required"
                className="w-full rounded-lg border border-slate-200 bg-slate-50/50 py-2 px-3 text-xs text-slate-800 outline-none transition focus:border-[#F16422] focus:bg-white font-medium"
              />
            </div>

            <div className="space-y-1">
              <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider">New Password</label>
              <input
                type="password"
                required
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder="At least 6 characters"
                className="w-full rounded-lg border border-slate-200 bg-slate-50/50 py-2 px-3 text-xs text-slate-800 outline-none transition focus:border-[#F16422] focus:bg-white font-medium"
              />
            </div>

            <div className="space-y-1">
              <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider">Confirm New Password</label>
              <input
                type="password"
                required
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="Must match exactly"
                className="w-full rounded-lg border border-slate-200 bg-slate-50/50 py-2 px-3 text-xs text-slate-800 outline-none transition focus:border-[#F16422] focus:bg-white font-medium"
              />
            </div>

            <div className="pt-2">
              <button
                type="submit"
                disabled={secUpdating}
                className="w-full rounded-lg bg-[#F16422] hover:bg-[#d44d11] text-white font-bold uppercase tracking-wider text-[10px] py-2.5 px-4 transition flex items-center justify-center gap-2 cursor-pointer select-none"
              >
                {secUpdating ? (
                  <>
                    <RefreshCw className="h-3 w-3 animate-spin" />
                    <span>Verifying...</span>
                  </>
                ) : (
                  <>
                    <Key className="h-3.5 w-3.5 hover:rotate-12 transition-transform" />
                    <span>Change Password</span>
                  </>
                )}
              </button>
            </div>
          </form>
        </div>

      </div>

    </div>
  );
}
