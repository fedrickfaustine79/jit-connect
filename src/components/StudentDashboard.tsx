/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { 
  User, 
  Classroom, 
  Assignment, 
  Submission, 
  Resource, 
  Announcement,
  JITStats
} from '../types';
import JITLogo from './JITLogo';
import ChatHub from './ChatHub';
import { 
  Plus, 
  Users, 
  BookOpen, 
  CheckSquare, 
  Bell, 
  MessageSquare, 
  Settings, 
  LogOut, 
  BookMarked,
  FileSpreadsheet, 
  UserCheck, 
  Send, 
  Calendar,
  Share2,
  Paperclip,
  Bookmark,
  ChevronRight,
  Download,
  Award,
  CircleHelp,
  MessageCircle,
  Clock,
  Inbox,
  Globe,
  Notebook,
  ClipboardCheck,
  Eye,
  FileCheck,
  User as UserIcon,
  Check
} from 'lucide-react';
import ProfilePage from './ProfilePage';

interface StudentDashboardProps {
  currentUser: User;
  onLogout: () => void;
  onProfileUpdate?: (user: User) => void;
}

export default function StudentDashboard({ currentUser, onLogout, onProfileUpdate }: StudentDashboardProps) {
  const [activeTab, setActiveTab] = useState<'dashboard' | 'classrooms' | 'chat' | 'notifications' | 'profile' | 'settings'>('dashboard');
  const [classrooms, setClassrooms] = useState<Classroom[]>([]);
  const [selectedClass, setSelectedClass] = useState<Classroom | null>(null);
  const [stats, setStats] = useState<JITStats | null>(null);

  // Notifications State
  const [notifications, setNotifications] = useState<any[]>([]);
  const [showNotifications, setShowNotifications] = useState(false);

  // Joining Class States
  const [showJoinClass, setShowJoinClass] = useState(false);
  const [inviteCode, setInviteCode] = useState('');
  const [joinError, setJoinError] = useState('');
  const [joinSuccess, setJoinSuccess] = useState('');

  // Coursework Active Sections
  const [classActiveTab, setClassActiveTab] = useState<'stream' | 'assignments' | 'resources'>('stream');

  // Stream States
  const [announcements, setAnnouncements] = useState<Announcement[]>([]);
  const [newAnnContent, setNewAnnContent] = useState('');
  const [commentContents, setCommentContents] = useState<{ [key: string]: string }>({});

  // Submissions State
  const [studentSubmissions, setStudentSubmissions] = useState<Submission[]>([]);
  const [submittingAssignment, setSubmittingAssignment] = useState<Assignment | null>(null);
  const [submittedFile, setSubmittedFile] = useState<any>(null);

  // Settings view states
  const [profileName, setProfileName] = useState(currentUser.name);
  const [profileBio, setProfileBio] = useState(currentUser.bio || '');
  const [profileDept, setProfileDept] = useState(currentUser.department || '');
  const [profileAvatar, setProfileAvatar] = useState(currentUser.avatar || '');
  const [settingsSuccess, setSettingsSuccess] = useState(false);

  // Avatar Upload Hooks
  const avatarFileInputRef = React.useRef<HTMLInputElement>(null);

  const handleAvatarChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onloadend = () => {
      setProfileAvatar(reader.result as string);
    };
    reader.readAsDataURL(file);
  };

  // Fetch student core data
  const refreshStudentDashboardData = async () => {
    try {
      // Get classrooms
      const classRes = await fetch(`/api/classrooms/${currentUser.id}`);
      const classData = await classRes.json();
      setClassrooms(Array.isArray(classData) ? classData : []);

      // Get stats
      const statsRes = await fetch(`/api/analytics/${currentUser.id}`);
      const statsData = await statsRes.json();
      setStats(statsData);

      // Get submissions of this student
      const subRes = await fetch(`/api/students/${currentUser.id}/submissions`);
      const subData = await subRes.json();
      setStudentSubmissions(Array.isArray(subData) ? subData : []);
    } catch (e) {
      console.error(e);
      setClassrooms([]);
    }
  };

  const refreshNotifications = async () => {
    try {
      const res = await fetch(`/api/notifications/${currentUser.id}`);
      const data = await res.json();
      setNotifications(Array.isArray(data) ? data : []);
    } catch (e) {
      console.error(e);
      setNotifications([]);
    }
  };

  useEffect(() => {
    refreshStudentDashboardData();
    refreshNotifications();
    const interval = setInterval(() => {
      refreshNotifications();
    }, 5000);
    return () => clearInterval(interval);
  }, [currentUser]);

  // Handle selected classroom
  useEffect(() => {
    if (!selectedClass) return;
    loadClassroomStream();
    setClassActiveTab('stream');
  }, [selectedClass]);

  const loadClassroomStream = async () => {
    if (!selectedClass) return;
    try {
      const annRes = await fetch(`/api/classrooms/${selectedClass.id}/announcements`);
      const annData = await annRes.json();
      setAnnouncements(annData);
    } catch (e) {
      console.error(e);
    }
  };

  // Actions
  const handleJoinClass = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!inviteCode.trim()) return;
    setJoinError('');
    setJoinSuccess('');

    try {
      const res = await fetch('/api/classrooms/join', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          inviteCode: inviteCode.trim(),
          studentId: currentUser.id
        })
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Verification of invite code failed.');
      }
      setJoinSuccess(`Enrolled successfully in "${data.classroom.name}"!`);
      setInviteCode('');
      setTimeout(() => {
        setShowJoinClass(false);
        setJoinSuccess('');
        refreshStudentDashboardData();
      }, 1000);
    } catch (err: any) {
      setJoinError(err.message);
    }
  };

  const handlePostAnnouncement = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newAnnContent.trim() || !selectedClass) return;

    try {
      const res = await fetch('/api/announcements/create', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          classroomId: selectedClass.id,
          authorName: currentUser.name,
          authorRole: currentUser.role,
          content: newAnnContent.trim()
        })
      });
      if (res.ok) {
        setNewAnnContent('');
        loadClassroomStream();
      }
    } catch (e) {
      console.error(e);
    }
  };

  const handlePostComment = async (announcementId: string) => {
    const text = commentContents[announcementId];
    if (!text || !text.trim()) return;

    try {
      const res = await fetch(`/api/announcements/${announcementId}/comments`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          authorName: currentUser.name,
          authorRole: currentUser.role,
          content: text.trim()
        })
      });
      if (res.ok) {
        setCommentContents(prev => ({ ...prev, [announcementId]: '' }));
        loadClassroomStream();
      }
    } catch (e) {
      console.error(e);
    }
  };

  const handleSubmissionFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onloadend = () => {
      setSubmittedFile({
        name: file.name,
        size: (file.size / (1024 * 1024)).toFixed(1) + ' MB',
        mimeType: file.type,
        base64Content: (reader.result as string).split(',')[1]
      });
    };
    reader.readAsDataURL(file);
  };

  const handleUploadSubmission = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!submittedFile || !submittingAssignment) return;

    try {
      const res = await fetch('/api/submissions/upload', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          assignmentId: submittingAssignment.id,
          studentId: currentUser.id,
          studentName: currentUser.name,
          fileData: submittedFile
        })
      });
      if (res.ok) {
        setSubmittedFile(null);
        setSubmittingAssignment(null);
        refreshStudentDashboardData();
      }
    } catch (err) {
      console.error(err);
    }
  };

  const clearNotifications = async () => {
    try {
      await fetch('/api/notifications/read', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userId: currentUser.id })
      });
      refreshNotifications();
    } catch (e) {
      console.error(e);
    }
  };

  const saveProfileSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    setSettingsSuccess(false);
    try {
      const res = await fetch('/api/auth/profile/update', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          userId: currentUser.id,
          name: profileName,
          bio: profileBio,
          department: profileDept,
          avatar: profileAvatar
        })
      });
      if (res.ok) {
        const data = await res.json();
        setSettingsSuccess(true);
        if (onProfileUpdate && data.user) {
          onProfileUpdate(data.user);
        }
        setTimeout(() => setSettingsSuccess(false), 2000);
      }
    } catch (e) {
      console.error(e);
    }
  };

  const unreadNotificationsCount = notifications.filter(n => !n.isRead).length;

  return (
    <div className="min-h-screen bg-brand-gray text-brand-black flex flex-col justify-between animate-fade-in" id="jit-student-dashboard">
      
      {/* HEADER NAVBAR */}
      <header className="sticky top-0 z-40 border-b border-brand-navy/10 bg-brand-navy text-white shadow" id="student-main-nav">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-6">
          <div className="flex items-center space-x-3 cursor-pointer select-none" onClick={() => { setActiveTab('dashboard'); setSelectedClass(null); }}>
            <JITLogo size={42} showText={false} light={true} />
            <div>
              <span className="font-mono text-[10px] uppercase text-brand-orange font-bold tracking-widest leading-none">JIT Portal</span>
              <h2 className="text-md font-bold text-white tracking-tight leading-none">JIT Connect</h2>
            </div>
          </div>

          <div className="flex items-center space-x-4 animate-none">
            {/* Notification bell panel */}
            <div className="relative">
              <button 
                onClick={() => setShowNotifications(!showNotifications)}
                className="relative flex h-10 w-10 items-center justify-center rounded-lg border border-white/10 bg-white/5 text-slate-200 hover:text-white transition cursor-pointer"
                id="noti-bell-btn"
              >
                <Bell className="h-4.5 w-4.5" />
                {unreadNotificationsCount > 0 && (
                  <span className="absolute -top-1 -right-1 flex h-4 w-4 items-center justify-center rounded-full bg-brand-orange text-[9px] font-bold text-white select-none">
                    {unreadNotificationsCount}
                  </span>
                )}
              </button>

              {showNotifications && (
                <div className="absolute right-0 mt-2 w-80 rounded-xl border border-slate-200 bg-white p-4 shadow-xl z-50 max-h-[400px] overflow-y-auto text-brand-black" id="noti-dropdown-view">
                  <div className="flex items-center justify-between border-b border-slate-100 pb-2 mb-2">
                    <span className="text-xs font-bold text-brand-navy uppercase tracking-widest">Notification Stream</span>
                    {unreadNotificationsCount > 0 && (
                      <button onClick={clearNotifications} className="text-[10px] font-bold text-brand-orange hover:text-brand-orange/85 transition uppercase cursor-pointer">
                        Clear All
                      </button>
                    )}
                  </div>
                  {notifications.length === 0 ? (
                    <div className="py-8 text-center text-xs text-slate-400 font-semibold">Inbox is empty.</div>
                  ) : (
                    <div className="space-y-2.5">
                      {notifications.map((n) => (
                        <div key={n.id} className={`p-2 rounded-lg border text-left text-xs transition ${
                          n.isRead ? 'border-slate-100 bg-slate-50' : 'border-brand-orange/10 bg-brand-orange/5'
                        }`}>
                          <h4 className="font-semibold text-brand-navy">{n.title}</h4>
                          <p className="text-[11px] text-slate-505 text-slate-500 mt-0.5 leading-snug">{n.description}</p>
                          <span className="text-[9px] text-slate-400 block mt-1">
                            {new Date(n.createdAt).toLocaleDateString()}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Profile Meta Info */}
            <div className="flex items-center space-x-2.5 border-l border-white/10 pl-4">
              {currentUser.avatar && currentUser.avatar.trim() !== "" ? (
                <img 
                  src={currentUser.avatar} 
                  alt={currentUser.name} 
                  className="h-8.5 w-8.5 rounded-full object-cover border border-white/20 shadow-xs"
                />
              ) : (
                <div className="h-8.5 w-8.5 rounded-full bg-brand-orange flex items-center justify-center font-bold text-xs text-white uppercase tracking-tight border border-white/20 select-none shadow-xs">
                  {currentUser.name ? currentUser.name.split(' ').map(n => n[0]).slice(0, 2).join('').toUpperCase() : 'S'}
                </div>
              )}
              <div className="hidden md:block text-left select-none">
                <span className="block text-xs font-bold text-white max-w-[120px] truncate">{currentUser.name}</span>
                <span className="block text-[9px] text-brand-orange font-bold uppercase tracking-wider leading-none">Student Identification</span>
              </div>
            </div>
          </div>
        </div>
      </header>

      {/* WORKSPACE AREA CONTAINER */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-6 py-8 flex flex-col md:flex-row gap-6" id="student-workspace-grid">
        {/* LEFTSIDEBAR COMPONENT */}
        <nav className="w-full md:w-56 flex-shrink-0 flex flex-col gap-1.5 bg-white border border-slate-200 rounded-2xl p-4 shadow-sm md:min-h-[650px] md:self-stretch" id="student-sidebar">
          <button
            onClick={() => { setActiveTab('dashboard'); setSelectedClass(null); }}
            className={`w-full flex items-center space-x-3 rounded-lg px-4 py-3 text-xs font-bold tracking-wide transition leading-none justify-start select-none cursor-pointer ${
              activeTab === 'dashboard' && !selectedClass
                ? 'bg-brand-navy text-white shadow-sm'
                : 'text-slate-500 hover:bg-slate-50 hover:text-brand-navy'
            }`}
          >
            <BookMarked className="h-4.5 w-4.5" />
            <span>Dashboard</span>
          </button>

          <button
            onClick={() => { setActiveTab('classrooms'); setSelectedClass(null); }}
            className={`w-full flex items-center space-x-3 rounded-lg px-4 py-3 text-xs font-bold tracking-wide transition leading-none justify-start select-none cursor-pointer ${
              activeTab === 'classrooms' && !selectedClass
                ? 'bg-brand-navy text-white shadow-sm'
                : 'text-slate-500 hover:bg-slate-50 hover:text-brand-navy'
            }`}
          >
            <BookOpen className="h-4.5 w-4.5" />
            <span>Classroom</span>
          </button>

          <button
            onClick={() => { setActiveTab('chat'); setSelectedClass(null); }}
            className={`w-full flex items-center space-x-3 rounded-lg px-4 py-3 text-xs font-bold tracking-wide transition leading-none justify-start select-none cursor-pointer ${
              activeTab === 'chat'
                ? 'bg-brand-navy text-white shadow-sm'
                : 'text-slate-500 hover:bg-slate-50 hover:text-brand-navy'
            }`}
          >
            <MessageSquare className="h-4.5 w-4.5" />
            <span>Chat Hub</span>
          </button>

          <button
            onClick={() => { setActiveTab('notifications'); setSelectedClass(null); }}
            className={`w-full flex items-center justify-between rounded-lg px-4 py-3 text-xs font-bold tracking-wide transition leading-none select-none cursor-pointer ${
              activeTab === 'notifications'
                ? 'bg-brand-navy text-white shadow-sm'
                : 'text-slate-500 hover:bg-slate-50 hover:text-brand-navy'
            }`}
          >
            <div className="flex items-center space-x-3">
              <Bell className="h-4.5 w-4.5" />
              <span>Notifications</span>
            </div>
            {unreadNotificationsCount > 0 && (
              <span className={`text-[9px] font-bold px-1.5 py-0.5 rounded-full ${activeTab === 'notifications' ? 'bg-brand-orange text-white' : 'bg-brand-orange/10 text-brand-orange'}`}>
                {unreadNotificationsCount}
              </span>
            )}
          </button>

          <button
            onClick={() => { setActiveTab('profile'); setSelectedClass(null); }}
            className={`w-full flex items-center space-x-3 rounded-lg px-4 py-3 text-xs font-bold tracking-wide transition leading-none justify-start select-none cursor-pointer ${
              activeTab === 'profile'
                ? 'bg-brand-navy text-white shadow-sm'
                : 'text-slate-500 hover:bg-slate-50 hover:text-brand-navy'
            }`}
          >
            <UserIcon className="h-4.5 w-4.5" />
            <span>Profile</span>
          </button>

          <div className="my-4 border-t border-slate-100" />

          {/* Joined Class Shortcut Buttons */}
          <div className="px-4 text-[9px] font-bold text-slate-400 uppercase tracking-widest leading-none mb-1.5">Enrolled Rooms</div>
          {classrooms.map(c => (
            <button
              key={c.id}
              onClick={() => { setSelectedClass(c); setActiveTab('classrooms'); }}
              className={`w-full flex items-center justify-between rounded-lg px-4 py-2 text-xs font-semibold tracking-wide transition leading-none select-none cursor-pointer ${
                selectedClass?.id === c.id 
                  ? 'bg-brand-orange/10 text-brand-orange font-bold border border-brand-orange/20'
                  : 'text-slate-500 hover:bg-slate-50 hover:text-brand-navy'
              }`}
            >
              <span className="truncate max-w-[120px]">{c.name}</span>
              <ChevronRight className="h-3.5 w-3.5 opacity-60 flex-shrink-0" />
            </button>
          ))}

          <button
            onClick={onLogout}
            className="w-full flex items-center space-x-3 rounded-lg px-4 py-3 text-xs font-bold text-red-605 text-red-600 transition hover:bg-red-50 hover:text-red-700 mt-auto select-none cursor-pointer"
          >
            <LogOut className="h-4.5 w-4.5" />
            <span>Leave Portal</span>
          </button>
        </nav>

        {/* ===================== VIEW WORKSPACE ===================== */}
        <section className="flex-1 min-w-0" id="student-workspace-body">
          
          {/* ACADEMIC HUB SUMMARY */}
          {activeTab === 'dashboard' && !selectedClass && (
            <div className="space-y-6" id="student-dashboard-overview">
              {/* Dynamic Welcome Heading */}
              <div className="rounded-2xl border border-slate-200 bg-white p-6 md:p-8 relative overflow-hidden shadow-sm animate-fade-in" id="student-welcome-banner">
                <div className="absolute top-0 right-0 h-40 w-40 rounded-full bg-brand-orange/5 blur-[80px]" />
                <span className="font-mono text-[9px] font-bold text-brand-orange uppercase tracking-widest leading-none">{currentUser.department}</span>
                <h1 className="text-xl md:text-2xl font-black tracking-tight text-brand-navy mt-1">
                  Welcome Back, {currentUser.name}!
                </h1>
                <p className="text-xs text-slate-500 leading-relaxed mt-1 max-w-xl font-medium">
                  Inspect assignments deadlines, submit your solutions, download guidelines shared by professors, and discuss parameters with campus members.
                </p>
                <div className="flex flex-wrap gap-2 mt-4 animate-none">
                  <button 
                    onClick={() => setShowJoinClass(true)}
                    className="flex items-center space-x-2 rounded-lg bg-brand-orange px-4 py-2 text-xs font-bold text-white shadow hover:bg-brand-orange/95 cursor-pointer uppercase tracking-wider transition-all"
                  >
                    <Plus className="h-4 w-4" />
                    <span>Join Classroom</span>
                  </button>
                </div>
              </div>

              {/* BENTO ANALYTICS DISPLAY */}
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-4" id="student-stats-grid">
                <div className="rounded-xl border border-slate-200 bg-white p-5 text-left transition hover:border-slate-300 shadow-sm">
                  <div className="flex items-center justify-between text-slate-400">
                    <span className="text-xs font-bold uppercase tracking-wider text-slate-500">Joined Classes</span>
                    <BookOpen className="h-4.5 w-4.5 text-brand-orange" />
                  </div>
                  <h3 className="text-2xl font-bold text-brand-navy mt-2 font-mono">{stats?.classroomsCount || 0}</h3>
                  <p className="text-[10px] text-slate-400 font-medium mt-1">Active enrollments</p>
                </div>

                <div className="rounded-xl border border-slate-200 bg-white p-5 text-left transition hover:border-slate-300 shadow-sm">
                  <div className="flex items-center justify-between text-slate-400">
                    <span className="text-xs font-bold uppercase tracking-wider text-slate-500">Total Deliveries</span>
                    <ClipboardCheck className="h-4.5 w-4.5 text-brand-navy" />
                  </div>
                  <h3 className="text-2xl font-bold text-brand-navy mt-2 font-mono">{stats?.submissionsCount || 0}</h3>
                  <p className="text-[10px] text-slate-400 font-medium mt-1">Completed assignments</p>
                </div>

                <div className="rounded-xl border border-slate-200 bg-white p-5 text-left transition hover:border-slate-300 shadow-sm">
                  <div className="flex items-center justify-between text-slate-400">
                    <span className="text-xs font-bold uppercase tracking-wider text-slate-500">Unfinished Tasks</span>
                    <BookMarked className="h-4.5 w-4.5 text-brand-orange" />
                  </div>
                  <h3 className="text-2xl font-bold text-brand-navy mt-2 font-mono">{stats?.pendingSubmissionsCount || 0}</h3>
                  <p className="text-[10px] text-slate-400 font-medium mt-1">Deliverables remaining</p>
                </div>

                <div className="rounded-xl border border-slate-200 bg-white p-5 text-left transition hover:border-slate-300 shadow-sm">
                  <div className="flex items-center justify-between text-emerald-600">
                    <span className="text-xs font-bold uppercase tracking-wider text-slate-500">Grade Standard</span>
                    <Award className="h-4.5 w-4.5" />
                  </div>
                  <h3 className="text-2xl font-bold text-brand-navy mt-2 font-mono">
                    {studentSubmissions.filter(s => s.status === 'graded').length > 0 
                      ? (studentSubmissions.filter(s => s.status === 'graded').reduce((sum, s) => sum + (s.grade || 0), 0) / studentSubmissions.filter(s => s.status === 'graded').length).toFixed(1) + '%'
                      : 'N/A'}
                  </h3>
                  <p className="text-[10px] text-slate-400 font-medium mt-1">Cumulative score</p>
                </div>
              </div>

              {/* CLASSROOM BLOCK LIST */}
              <div className="space-y-3" id="student-classrooms-overview">
                <div className="flex items-center justify-between">
                  <h4 className="text-sm font-bold text-brand-navy uppercase tracking-wider">My Joined Classrooms</h4>
                  <button onClick={() => setShowJoinClass(true)} className="flex items-center space-x-1 text-xs font-semibold text-brand-orange hover:text-brand-orange/85 transition cursor-pointer">
                    <Plus className="h-4 w-4" />
                    <span>Join Class</span>
                  </button>
                </div>

                {classrooms.length === 0 ? (
                  <div className="rounded-xl border border-dashed border-slate-200 bg-white p-12 text-center text-slate-400 shadow-sm">
                    <BookOpen className="h-10 w-10 text-slate-300 mx-auto mb-3" />
                    <p className="text-xs font-bold text-slate-500">No classrooms created yet.</p>
                    <p className="text-[11px] text-slate-400 max-w-xs mx-auto mt-1 font-medium">Enter your professor's invite code to register into interactive university classes.</p>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {classrooms.map((c) => (
                      <div 
                        key={c.id}
                        onClick={() => setSelectedClass(c)}
                        className="rounded-xl border border-slate-200 bg-white p-5 transition cursor-pointer flex flex-col justify-between hover:border-brand-orange hover:shadow-md select-none group min-h-[160px] text-left shadow-sm"
                      >
                        <div>
                          <span className="text-[10px] font-mono tracking-wider bg-slate-50 border border-slate-250 border-slate-200 px-2.5 py-1 rounded-full text-slate-500 uppercase font-bold">
                            {c.subject}
                          </span>
                          <h4 className="text-md font-bold text-brand-navy uppercase leading-snug mt-3 group-hover:text-brand-orange transition-colors">
                            {c.name}
                          </h4>
                          <p className="text-slate-500 text-xs mt-1 font-medium">Lecturer: Dr. {c.lecturerName} ({c.room})</p>
                        </div>
                        <div className="mt-4 flex items-center justify-between text-xs border-t border-slate-100 pt-3 text-brand-orange font-bold">
                          <span>Enter Classroom Workspace</span>
                          <ChevronRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* CLASSROOM DETAILED VIEWER */}
          {activeTab === 'classrooms' && (
            <div className="space-y-6" id="student-active-classroom-view">
              {selectedClass ? (
                <>
                  {/* Classroom Hero Banner */}
                  <div className={`rounded-2xl border border-slate-200/10 shadow-md ${selectedClass.bannerColor} p-6 md:p-8 flex flex-col justify-between relative overflow-hidden`} id="student-classroom-hero">
                    <button 
                      onClick={() => setSelectedClass(null)}
                      className="absolute top-4 right-4 rounded-lg bg-black/40 border border-white/20 px-3 py-1.5 text-[10px] font-bold tracking-wider hover:bg-black/60 text-white transition uppercase cursor-pointer"
                    >
                      All Classes
                    </button>
                    <div>
                      <span className="font-mono text-[10px] font-bold text-white/90 uppercase tracking-widest leading-none block mb-1">{selectedClass.subject}</span>
                      <h1 className="text-xl md:text-2xl font-black tracking-tight text-white uppercase mt-0.5">
                        {selectedClass.name}
                      </h1>
                      <p className="text-xs text-white/80 font-semibold mt-1">Taught by Dr. {selectedClass.lecturerName} (Room: {selectedClass.room})</p>
                    </div>
                  </div>

                  {/* SUB TABLE WORKSPACE NAVIGATION */}
                  <div className="flex items-center space-x-1 border-b border-slate-200" id="student-subs-panels-menu">
                    {(['stream', 'assignments', 'resources'] as const).map(tab => (
                      <button
                        key={tab}
                        onClick={() => setClassActiveTab(tab)}
                        className={`px-4 py-2.5 text-xs font-bold tracking-wide border-b-2 capitalize transition-all select-none cursor-pointer ${
                          classActiveTab === tab
                            ? 'border-brand-orange text-brand-orange font-bold'
                            : 'border-transparent text-slate-400 hover:text-brand-navy'
                        }`}
                      >
                        {tab}
                      </button>
                    ))}
                  </div>

                  <div className="min-h-[400px]">
                    
                    {/* SUB-view: STREAM */}
                    {classActiveTab === 'stream' && (
                      <div className="space-y-6 animate-fade-in" id="student-stream-pane">
                        <form onSubmit={handlePostAnnouncement} className="rounded-xl border border-slate-200 bg-white p-4 space-y-3 shadow-sm">
                          <textarea
                            placeholder="Share questions or updates on classroom stream log..."
                            required
                            rows={3}
                            className="w-full resize-none rounded-lg border border-slate-200 bg-slate-50 p-3 text-xs text-brand-black outline-none placeholder-slate-400 focus:border-brand-orange focus:ring-1 focus:ring-brand-orange"
                            value={newAnnContent}
                            onChange={(e) => setNewAnnContent(e.target.value)}
                          />
                          <div className="flex justify-end">
                            <button
                              type="submit"
                              className="flex items-center space-x-1.5 rounded-lg bg-brand-orange px-4 py-1.5 text-xs font-bold text-white hover:bg-brand-orange/95 uppercase transition tracking-wider cursor-pointer"
                            >
                              <Send className="h-3.5 w-3.5" />
                              <span>Pin Stream</span>
                            </button>
                          </div>
                        </form>

                        <div className="space-y-4" id="stream-feed-list">
                          {announcements.length === 0 ? (
                            <div className="rounded-xl border border-dashed border-slate-200 bg-white p-12 text-center text-slate-400 shadow-sm">
                              <MessageSquare className="h-10 w-10 text-slate-300 mx-auto mb-3" />
                              <p className="text-xs font-bold text-slate-550 block text-slate-500">Stream board is empty.</p>
                              <p className="text-[11px] text-slate-400 max-w-xs mx-auto mt-1 font-medium">No communications posted here yet.</p>
                            </div>
                          ) : (
                            announcements.map((ann) => (
                              <div key={ann.id} className="rounded-xl border border-slate-200 bg-white p-5 space-y-4 text-left shadow-sm">
                                <div className="flex items-center justify-between">
                                  <div className="flex items-center space-x-2.5">
                                    <div className="h-8.5 w-8.5 rounded-lg bg-slate-50 border border-slate-200 text-brand-navy font-bold flex items-center justify-center text-xs uppercase">
                                      {ann.authorName.charAt(0)}
                                    </div>
                                    <div>
                                      <h4 className="text-xs font-bold text-brand-navy">{ann.authorName}</h4>
                                      <span className="text-[9px] text-slate-400 font-bold tracking-wide uppercase">{ann.authorRole}</span>
                                    </div>
                                  </div>
                                  <span className="text-[10px] text-slate-400 font-mono font-medium">{new Date(ann.createdAt).toLocaleDateString()}</span>
                                </div>

                                <p className="text-xs text-slate-700 leading-relaxed font-medium whitespace-pre-wrap">{ann.content}</p>

                                {/* Comments Block */}
                                <div className="border-t border-slate-100 pt-4 space-y-3">
                                  <h5 className="text-[10px] font-bold text-brand-navy uppercase tracking-widest pl-1">Forum Queries ({ann.comments?.length || 0})</h5>
                                  
                                  {ann.comments?.map(c => (
                                    <div key={c.id} className="bg-slate-50 border border-slate-200 p-3 rounded-lg text-xs">
                                      <div className="flex items-center justify-between mb-1">
                                        <span className="font-bold text-brand-navy">{c.authorName} <span className="text-[9px] font-bold text-brand-orange uppercase tracking-wide">({c.authorRole})</span></span>
                                        <span className="text-[9px] font-mono text-slate-400 font-medium">{new Date(c.createdAt).toLocaleDateString()}</span>
                                      </div>
                                      <p className="text-slate-650 text-slate-600 font-medium">{c.content}</p>
                                    </div>
                                  ))}

                                  <div className="flex items-center space-x-2 mt-2">
                                    <input 
                                      type="text"
                                      placeholder="Write reply or ask classroom queries..."
                                      className="flex-1 rounded-lg border border-slate-200 bg-slate-50 py-2 px-3 text-xs text-brand-black outline-none placeholder-slate-400 focus:border-brand-orange focus:ring-1 focus:ring-brand-orange"
                                      value={commentContents[ann.id] || ''}
                                      onChange={(e) => setCommentContents(prev => ({ ...prev, [ann.id]: e.target.value }))}
                                    />
                                    <button
                                      type="button"
                                      onClick={() => handlePostComment(ann.id)}
                                      className="rounded-lg bg-brand-orange/10 text-brand-orange hover:bg-brand-orange hover:text-white border border-brand-orange/20 px-3.5 py-1.5 text-xs font-bold transition select-none cursor-pointer"
                                    >
                                      Send
                                    </button>
                                  </div>
                                </div>
                              </div>
                            ))
                          )}
                        </div>
                      </div>
                    )}

                    {/* SUB-view: ASSIGNMENTS / SUBMISSIONS */}
                    {classActiveTab === 'assignments' && (
                      <div className="space-y-4" id="student-assignments-pane">
                        <StudentAssignmentSection 
                          classroomId={selectedClass.id} 
                          studentId={currentUser.id}
                          studentSubmissions={studentSubmissions}
                          onTriggerSubmit={(asg) => setSubmittingAssignment(asg)}
                        />
                      </div>
                    )}

                    {/* SUB-view: MATERIALS RESOURCES */}
                    {classActiveTab === 'resources' && (
                      <div className="space-y-4 select-none" id="student-resources-pane">
                        <StudentResourceSection classroomId={selectedClass.id} />
                      </div>
                    )}
                  </div>
                </>
              ) : (
                <div className="space-y-3 text-left">
                  <h3 className="text-sm font-bold text-brand-navy uppercase tracking-wider pl-1 mb-2">My Enrolled Rooms</h3>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {classrooms.map((c) => (
                      <div 
                        key={c.id} 
                        onClick={() => setSelectedClass(c)}
                        className="rounded-xl border border-slate-200 bg-white p-5 cursor-pointer hover:border-brand-orange hover:shadow-md select-none text-left group flex flex-col justify-between min-h-[160px] shadow-sm"
                      >
                        <div>
                          <span className="text-[10px] font-mono tracking-wider bg-slate-50 border border-slate-200 p-2 py-0.5 rounded-full text-slate-500 uppercase font-bold">
                            {c.subject}
                          </span>
                          <h4 className="text-md font-bold text-brand-navy uppercase mt-3 group-hover:text-brand-orange leading-snug">
                            {c.name}
                          </h4>
                          <p className="text-slate-500 text-xs mt-1 font-medium">Dr. {c.lecturerName}</p>
                        </div>
                        <div className="mt-4 flex items-center justify-between text-xs border-t border-slate-100 pt-3 text-brand-orange font-bold">
                          <span>Enter classroom workspace</span>
                          <ChevronRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* CAMPUS CHAT HUB EMBED */}
          {activeTab === 'chat' && (
            <div id="full-chat-embed-block" className="animate-fade-in text-left">
              <h3 className="text-sm font-black text-brand-navy uppercase tracking-wider mb-4">Campus Forums & Messaging</h3>
              <ChatHub currentUser={currentUser} classrooms={classrooms} />
            </div>
          )}

          {/* NOTIFICATIONS CONTAINER VIEW */}
          {activeTab === 'notifications' && (
            <div className="bg-white rounded-2xl border border-slate-200 p-6 md:p-8 max-w-4xl text-left shadow-sm animate-fade-in" id="notifications-viewport">
              <div className="flex items-center justify-between border-b border-slate-100 pb-4 mb-6">
                <div>
                  <h3 className="text-sm font-black text-brand-navy uppercase tracking-wider">Notifications Hub</h3>
                  <p className="text-[10px] text-slate-400 font-semibold mt-0.5">Real-time classroom updates, submission evaluations, and direct chat pings.</p>
                </div>
                {unreadNotificationsCount > 0 && (
                  <button 
                    onClick={clearNotifications} 
                    className="text-xs bg-slate-50 hover:bg-slate-100 border border-slate-200 text-brand-orange px-3.5 py-1.5 rounded-lg font-bold transition uppercase cursor-pointer flex items-center gap-1.5 animate-none"
                  >
                    <Check className="h-3.5 w-3.5" />
                    <span>Clear All Alerts</span>
                  </button>
                )}
              </div>

              {notifications.length === 0 ? (
                <div className="py-16 text-center select-none text-slate-400 border border-dashed border-slate-100 rounded-xl">
                  <Bell className="h-10 w-10 text-slate-300 mx-auto mb-3" />
                  <p className="text-xs font-bold text-slate-500">No notifications available.</p>
                  <p className="text-[10px] text-slate-400 max-w-xs mx-auto mt-1">There are no pending alerts in your current academic timeline.</p>
                </div>
              ) : (
                <div className="space-y-3">
                  {notifications.map((n) => (
                    <div 
                      key={n.id} 
                      className={`p-4 rounded-xl border text-left text-xs transition flex justify-between items-start gap-4 hover:shadow-xs ${
                        n.isRead ? 'border-slate-100 bg-slate-50/50 text-slate-600' : 'border-brand-orange/20 bg-brand-orange/5 text-slate-800 font-medium'
                      }`}
                    >
                      <div className="space-y-1">
                        <div className="flex items-center gap-2">
                          <h4 className="font-bold text-brand-navy text-xs">{n.title}</h4>
                          <span className={`text-[8px] uppercase tracking-wider font-extrabold px-1.5 py-0.5 rounded border ${
                            n.type === 'message' || n.type === 'announcement'
                              ? 'bg-brand-orange/10 text-brand-orange border-brand-orange/20'
                              : 'bg-brand-navy/10 text-brand-navy border-brand-navy/20'
                          }`}>
                            {n.type}
                          </span>
                        </div>
                        <p className="text-[11px] leading-relaxed mt-1">{n.description}</p>
                        <span className="text-[9px] text-slate-400 font-mono block pt-1">
                          {new Date(n.createdAt).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' })}
                        </span>
                      </div>
                      
                      {!n.isRead && (
                        <div className="h-2 w-2 rounded-full bg-brand-orange animate-ping flex-shrink-0 mt-1.5" />
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* PROFILE NEW RESPONSIVE VIEW */}
          {activeTab === 'profile' && (
            <ProfilePage currentUser={currentUser} onProfileUpdate={onProfileUpdate} />
          )}


        </section>
      </main>

      {/* MODAL: SUBMISSION SUBMIT SHEET */}
      {submittingAssignment && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4 z-50 animate-fade-in" id="submission-submit-sheet bg-slate-950">
          <div className="w-full max-w-sm rounded-2xl border border-slate-200 bg-white p-6 space-y-4 shadow-2xl relative text-left">
            <h4 className="text-xs font-black text-brand-navy uppercase tracking-wider mb-2 border-b border-slate-100 pb-2">Upload Assignment Submission</h4>
            
            <form onSubmit={handleUploadSubmission} className="space-y-4" id="asg-submission-form">
              <div className="space-y-1 text-xs text-slate-600 font-medium">
                <p>Assignment: <span className="text-brand-navy font-bold">{submittingAssignment.title}</span></p>
                <p className="font-mono text-[10px]">Due Date: <span className="text-brand-orange font-bold">{new Date(submittingAssignment.deadline).toLocaleString()}</span></p>
              </div>

              <div>
                <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1.5">Select Solutions File</label>
                <div className="flex items-center space-x-2.5">
                  <label className="flex items-center space-x-2 rounded-lg border border-slate-200 bg-slate-50 px-4 py-2.5 text-xs font-semibold text-slate-600 cursor-pointer hover:bg-slate-100 transition flex-1 justify-center">
                    <Paperclip className="h-4 w-4 text-brand-orange" />
                    <span className="truncate">{submittedFile ? submittedFile.name : 'Choose File to Submit'}</span>
                    <input type="file" required className="hidden" onChange={handleSubmissionFile} />
                  </label>
                  {submittedFile && <span className="text-[9px] font-mono text-slate-450">{submittedFile.size}</span>}
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => { setSubmittedFile(null); setSubmittingAssignment(null); }}
                  className="rounded-lg border border-slate-250 border-slate-205 border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-500 hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={!submittedFile}
                  className="rounded-lg bg-brand-orange px-4 py-2 text-xs font-bold text-white hover:bg-brand-orange/95 uppercase tracking-wider disabled:opacity-50 cursor-pointer"
                >
                  Publish Deliverable
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: JOIN CLASS MODAL */}
      {showJoinClass && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4 z-50 animate-fade-in" id="join-class-modalbg-slate-950">
          <div className="w-full max-w-sm rounded-2xl border border-slate-200 bg-white p-6 space-y-4 shadow-2xl relative text-left" id="student-join-class-card">
            <h4 className="text-xs font-black text-brand-navy uppercase tracking-wider mb-2 border-b border-slate-100 pb-2">Join University Classroom</h4>
            
            <form onSubmit={handleJoinClass} className="space-y-4" id="student-join-form">
              {joinError && (
                <div className="rounded-lg border border-red-200 bg-red-50 p-3 text-xs text-red-800 font-bold">
                  {joinError}
                </div>
              )}
              {joinSuccess && (
                <div className="rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-xs text-emerald-800 font-bold">
                  {joinSuccess}
                </div>
              )}

              <div>
                <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1.5">Classroom Invite Code</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. JIT-ASE202"
                  className="w-full rounded-lg border border-slate-200 bg-slate-50 py-2.5 px-3 text-xs text-brand-black outline-none placeholder-slate-400 focus:border-brand-orange uppercase tracking-widest font-mono"
                  value={inviteCode}
                  onChange={(e) => setInviteCode(e.target.value)}
                  id="invite-code-input"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => { setShowJoinClass(false); setInviteCode(''); setJoinError(''); }}
                  className="rounded-lg border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-500 hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="rounded-lg bg-brand-orange px-4 py-2 text-xs font-bold text-white hover:bg-brand-orange/95 uppercase tracking-wider cursor-pointer"
                  id="join-submit"
                >
                  Join Classroom
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* FOOTER SECTION */}
      <footer className="w-full border-t border-brand-navy bg-brand-navy py-6 text-slate-300 mt-20" id="student-footer">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between px-6 md:flex-row">
          <div className="flex items-center space-x-2">
            <span className="text-sm font-black tracking-wider text-white uppercase">
              JIT <span className="text-brand-orange font-black">Connect</span>
            </span>
            <span className="text-white/20">|</span>
            <p className="text-xs text-white/70">© 2026 Academic Portal. All Rights Reserved.</p>
          </div>
          <div className="mt-3 md:mt-0">
            <p className="text-center text-xs font-semibold tracking-wide text-white/80 animate-none">
              Designed by <span className="font-bold text-brand-orange">Fedrick Faustine</span> and <span className="font-bold text-brand-orange">Emmanuel Tyson</span>
            </p>
          </div>
        </div>
      </footer>
    </div>
  );
}

// -------------------------------------------------------------
// CHILD COMPONENT FOR SCALABLE CLIENT RENDERS
// -------------------------------------------------------------

function StudentAssignmentSection({ 
  classroomId, 
  studentId, 
  studentSubmissions, 
  onTriggerSubmit 
}: { 
  classroomId: string; 
  studentId: string; 
  studentSubmissions: Submission[];
  onTriggerSubmit: (asg: Assignment) => void; 
}) {
  const [asgList, setAsgList] = useState<Assignment[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchAsgs = async () => {
      try {
        const res = await fetch(`/api/classrooms/${classroomId}/assignments`);
        const data = await res.json();
        setAsgList(data);
      } catch (e) {
        console.error(e);
      } finally {
        setLoading(false);
      }
    };
    fetchAsgs();
  }, [classroomId, studentSubmissions]);

  if (loading) return <div className="text-center py-6 text-xs text-slate-400 font-mono">Loading assignments...</div>;

  return (
    <>
      <div className="text-left mb-2.5 select-none">
        <h3 className="text-xs font-black text-brand-navy uppercase tracking-widest pl-1">Coursework Deliverables</h3>
        <p className="text-[10px] text-slate-405 font-medium">Review worksheets and slide attachments before publishing your answers.</p>
      </div>

      {asgList.length === 0 ? (
        <div className="rounded-xl border border-dashed border-slate-200 bg-white p-12 text-center text-slate-400 shadow-sm animate-fade-in">
          <Notebook className="h-10 w-10 text-slate-300 mx-auto mb-3" />
          <p className="text-xs font-bold text-slate-500">No assignments available.</p>
          <p className="text-[11px] text-slate-400 max-w-xs mx-auto mt-1 font-medium">No tasks have been published under this calendar timeline.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 text-left animate-fade-in">
          {asgList.map((asg) => {
            const mySub = studentSubmissions.find(s => s.assignmentId === asg.id && s.studentId === studentId);
            return (
              <div key={asg.id} className="rounded-xl border border-slate-200 bg-white p-5 relative space-y-4 shadow-sm" id={`stud-asg-card-${asg.id}`}>
                <div className="flex flex-col md:flex-row justify-between items-start gap-4">
                  <div className="min-w-0 flex-1">
                    <h4 className="text-xs font-bold text-brand-navy uppercase">{asg.title}</h4>
                    <p className="text-slate-500 text-[11px] mt-1 whitespace-pre-wrap leading-relaxed font-semibold">{asg.description}</p>
                  </div>
                  <div className="rounded border border-brand-orange/20 bg-brand-orange/10 px-2.5 py-1 text-[10px] font-bold font-mono text-brand-orange self-start select-none flex-shrink-0">
                    Max Score: {asg.maxPoints} pts
                  </div>
                </div>

                {asg.resources && asg.resources.length > 0 && (
                  <div className="flex flex-wrap gap-2 pt-1">
                    {asg.resources.map((r, ri) => (
                      <div key={ri} className="flex items-center space-x-2 rounded bg-slate-50 px-2 py-1 text-[10px] border border-slate-200 text-slate-505 text-slate-500 font-bold">
                        <Bookmark className="h-3 w-3 text-brand-orange" />
                        <a href={r.url} download={r.name} className="underline hover:text-brand-orange truncate max-w-[150px]">{r.name}</a>
                        <span className="text-[8px] text-slate-400">({r.size})</span>
                      </div>
                    ))}
                  </div>
                )}

                <div className="border-t border-slate-100 pt-3 flex flex-col md:flex-row justify-between items-start md:items-center gap-3">
                  <div className="text-[10px] text-slate-400 font-mono flex items-center">
                    <Calendar className="h-3.5 w-3.5 text-slate-405 text-slate-405 text-slate-400 mr-1" />
                    <span>Due Date: <span className="text-brand-navy font-bold">{new Date(asg.deadline).toLocaleString()}</span></span>
                  </div>

                  <div className="flex items-center space-x-3 w-full md:w-auto justify-end">
                    {mySub ? (
                      mySub.status === 'graded' ? (
                        <div className="w-full md:w-auto p-4 rounded-xl border border-emerald-250 border-emerald-200 bg-emerald-50 space-y-2 text-left">
                          <div className="flex items-center space-x-1.5 text-xs text-emerald-800 font-bold">
                            <FileCheck className="h-4 w-4 text-emerald-600" />
                            <span>Graded: <span className="font-mono text-sm">{mySub.grade} / {asg.maxPoints} pts</span></span>
                          </div>
                          {mySub.feedback && (
                            <div className="bg-white/90 p-2.5 border border-emerald-100 rounded text-[11px] text-slate-600 font-medium leading-relaxed">
                              <span className="font-bold text-brand-navy block mb-0.5">Professor Feedback:</span>
                              "{mySub.feedback}"
                            </div>
                          )}
                        </div>
                      ) : (
                        <div className="flex items-center space-x-2 rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs text-slate-500 font-bold">
                          <Clock className="h-3.5 w-3.5 animate-pulse text-brand-orange" />
                          <span>Submitted (Pending Evaluation)</span>
                        </div>
                      )
                    ) : (
                      <button
                        onClick={() => onTriggerSubmit(asg)}
                        className="rounded-lg bg-brand-orange px-4 py-1.5 text-xs font-bold text-white hover:bg-brand-orange/95 uppercase transition tracking-wider cursor-pointer"
                      >
                        Submit Response
                      </button>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </>
  );
}

function StudentResourceSection({ classroomId }: { classroomId: string }) {
  const [resList, setResList] = useState<Resource[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchRes = async () => {
      try {
        const res = await fetch(`/api/classrooms/${classroomId}/resources`);
        const data = await res.json();
        setResList(data);
      } catch (e) {
        console.error(e);
      } finally {
        setLoading(false);
      }
    };
    fetchRes();
  }, [classroomId]);

  if (loading) return <div className="text-center py-6 text-xs text-slate-400 font-mono">Loading resources...</div>;

  return (
    <>
      <div className="text-left mb-2.5 select-none text-left">
        <h3 className="text-xs font-black text-brand-navy uppercase tracking-widest pl-1">Materials Shared</h3>
        <p className="text-[10px] text-slate-400 font-medium">Download syllabus guides and lecture slide decks posted by your professor.</p>
      </div>

      {resList.length === 0 ? (
        <div className="rounded-xl border border-dashed border-slate-200 bg-white p-12 text-center text-slate-400 shadow-sm animate-fade-in">
          <Globe className="h-10 w-10 text-slate-300 mx-auto mb-3" />
          <p className="text-xs font-bold text-slate-500">Resource shelf is clean.</p>
          <p className="text-[11px] text-slate-400 max-w-xs mx-auto mt-1 font-medium">Professors have not shared syllabus or lectures guides here yet.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-left animate-fade-in">
          {resList.map((res) => (
            <div key={res.id} className="rounded-xl border border-slate-200 bg-white p-4 flex justify-between items-center shadow-sm hover:border-brand-orange/40 transition-colors" id={`res-download-${res.id}`}>
              <div className="min-w-0 pr-4">
                <span className="text-[8px] font-bold text-brand-orange capitalize px-2 py-0.5 rounded bg-brand-orange/10 border border-brand-orange/20 font-mono">
                  {res.category}
                </span>
                <h4 className="text-xs font-bold text-brand-navy truncate mt-2">{res.title}</h4>
                <div className="flex items-center space-x-2 text-[9px] text-slate-400 mt-1 font-mono">
                  <span>Size: {res.fileSize}</span>
                  <span>•</span>
                  <span>Professor: {res.uploaderName}</span>
                </div>
              </div>

              <a 
                href={res.fileUrl} 
                download={res.fileName}
                className="flex h-9 w-9 items-center justify-center rounded-lg bg-slate-50 hover:bg-slate-100 border border-slate-200 text-slate-600 transition flex-shrink-0 cursor-pointer"
              >
                <Download className="h-4 w-4 text-brand-navy" />
              </a>
            </div>
          ))}
        </div>
      )}
    </>
  );
}
