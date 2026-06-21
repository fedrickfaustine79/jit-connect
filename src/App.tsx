/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { User } from './types';
import AuthScreens from './components/AuthScreens';
import LecturerDashboard from './components/LecturerDashboard';
import StudentDashboard from './components/StudentDashboard';
import AdminDashboard from './components/AdminDashboard';
import SubAdminDashboard from './components/SubAdminDashboard';
import SuperAdminLogin from './components/SuperAdminLogin';
import ForcePasswordChange from './components/ForcePasswordChange';
import JITLogo from './components/JITLogo';

export default function App() {
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [currentPath, setCurrentPath] = useState(window.location.pathname);

  // Auto check last active session if any on local mount
  useEffect(() => {
    const cached = localStorage.getItem('jit_active_session');
    if (cached) {
      try {
        const parsed = JSON.parse(cached);
        setCurrentUser(parsed);
      } catch (e) {
        console.error('Session restore failed');
      }
    }

    const handleLocationChange = () => {
      setCurrentPath(window.location.pathname);
    };
    window.addEventListener('popstate', handleLocationChange);

    // Simulate brief university system boot checklist
    const delay = setTimeout(() => {
      setLoading(false);
    }, 1200);

    return () => {
      window.removeEventListener('popstate', handleLocationChange);
      clearTimeout(delay);
    };
  }, []);

  const handleLoginSuccess = (token: string, user: User) => {
    setCurrentUser(user);
    localStorage.setItem('jit_active_session', JSON.stringify(user));
  };

  const handleProfileUpdate = (user: User) => {
    setCurrentUser(user);
    localStorage.setItem('jit_active_session', JSON.stringify(user));
  };

  const handleLogout = () => {
    setCurrentUser(null);
    localStorage.removeItem('jit_active_session');
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-brand-gray flex flex-col items-center justify-center text-brand-black px-6 relative" id="system-boot-loader">
        <div className="absolute top-0 right-0 h-96 w-96 rounded-full bg-brand-navy/5 blur-[120px]" />
        <div className="absolute bottom-0 left-0 h-96 w-96 rounded-full bg-brand-orange/5 blur-[120px]" />
        
        <div className="flex flex-col items-center space-y-4 text-center z-10 animate-fade-in">
          <JITLogo size={90} showText={false} light={false} />
          <div>
            <span className="font-mono text-[10px] uppercase text-brand-orange font-bold tracking-widest leading-none">Connecting Campus Networks</span>
            <h1 className="text-2xl font-black text-brand-navy tracking-tight mt-1 leading-none">JIT Connect</h1>
          </div>
          <div className="w-48 h-1.5 bg-slate-200 rounded-full overflow-hidden mt-2 border border-slate-300">
            <div className="h-full bg-brand-orange rounded-full w-1/3 animate-[shuttle_1.2s_infinite_linear]" />
          </div>
          <p className="text-[10px] text-brand-navy/60 font-mono tracking-wider uppercase font-medium">Loading academic portals...</p>
        </div>
      </div>
    );
  }

  // Under-the-hood Routing Rules
  if (currentPath === '/super-admin/login') {
    return (
      <SuperAdminLogin 
        onLoginSuccess={handleLoginSuccess}
        onBackToNormal={() => {
          window.history.pushState({}, '', '/');
          setCurrentPath('/');
        }}
      />
    );
  }

  // Render view depending on session validation state
  if (!currentUser) {
    return (
      <AuthScreens onLoginSuccess={handleLoginSuccess} />
    );
  }

  if (currentUser.mustChangePassword) {
    return (
      <ForcePasswordChange 
        currentUser={currentUser} 
        onPasswordChanged={handleProfileUpdate} 
        onLogout={handleLogout} 
      />
    );
  }

  if (currentUser.role === 'super_admin') {
    return (
      <AdminDashboard currentUser={currentUser} onLogout={handleLogout} onProfileUpdate={handleProfileUpdate} />
    );
  }

  if (currentUser.role === 'admin') {
    return (
      <SubAdminDashboard currentUser={currentUser} onLogout={handleLogout} onProfileUpdate={handleProfileUpdate} />
    );
  }

  if (currentUser.role === 'lecturer') {
    return (
      <LecturerDashboard currentUser={currentUser} onLogout={handleLogout} onProfileUpdate={handleProfileUpdate} />
    );
  }

  return (
    <div className="animate-fade-in">
      <StudentDashboard currentUser={currentUser} onLogout={handleLogout} onProfileUpdate={handleProfileUpdate} />
    </div>
  );
}
