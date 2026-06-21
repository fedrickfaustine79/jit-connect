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
  User as UserIcon,
  Check
} from 'lucide-react';
import ProfilePage from './ProfilePage';

interface LecturerDashboardProps {
  currentUser: User;
  onLogout: () => void;
  onProfileUpdate?: (user: User) => void;
}

export default function LecturerDashboard({ currentUser, onLogout, onProfileUpdate }: LecturerDashboardProps) {
  const [activeTab, setActiveTab] = useState<'dashboard' | 'classrooms' | 'chat' | 'notifications' | 'profile' | 'settings'>('dashboard');
  const [classrooms, setClassrooms] = useState<Classroom[]>([]);
  const [selectedClass, setSelectedClass] = useState<Classroom | null>(null);
  const [stats, setStats] = useState<JITStats | null>(null);

  // Notifications state
  const [notifications, setNotifications] = useState<any[]>([]);
  const [showNotifications, setShowNotifications] = useState(false);

  // Core Form Modals/Inputs
  const [showCreateClass, setShowCreateClass] = useState(false);
  const [newClassName, setNewClassName] = useState('');
  const [newClassSubject, setNewClassSubject] = useState('');
  const [newClassRoom, setNewClassRoom] = useState('');
  const [newClassInviteCode, setNewClassInviteCode] = useState('');
  const [newClassError, setNewClassError] = useState('');

  // Classroom Active Tab (for detailed class view)
  const [classActiveTab, setClassActiveTab] = useState<'stream' | 'assignments' | 'resources' | 'grading' | 'students'>('stream');

  // Stream States
  const [announcements, setAnnouncements] = useState<Announcement[]>([]);
  const [newAnnContent, setNewAnnContent] = useState('');
  const [commentContents, setCommentContents] = useState<{ [key: string]: string }>({});

  // Assignment Creation States
  const [showCreateAssignment, setShowCreateAssignment] = useState(false);
  const [newAsgTitle, setNewAsgTitle] = useState('');
  const [newAsgDesc, setNewAsgDesc] = useState('');
  const [newAsgDeadline, setNewAsgDeadline] = useState('');
  const [newAsgMaxPoints, setNewAsgMaxPoints] = useState('100');
  const [asgFile, setAsgFile] = useState<any>(null);

  // Resource Upload States
  const [showUploadResource, setShowUploadResource] = useState(false);
  const [resTitle, setResTitle] = useState('');
  const [resCategory, setResCategory] = useState<'syllabus' | 'lecture' | 'textbook' | 'other'>('lecture');
  const [resFile, setResFile] = useState<any>(null);

  // Roster State
  const [roster, setRoster] = useState<User[]>([]);

  // Grading Queue State
  const [classSubmissions, setClassSubmissions] = useState<Submission[]>([]);
  const [selectedSubmission, setSelectedSubmission] = useState<Submission | null>(null);
  const [asgGrades, setAsgGrades] = useState<{ [key: string]: string }>({});
  const [asgFeedback, setAsgFeedback] = useState<{ [key: string]: string }>({});

  // User profile edit state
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

  // Load classrooms & stats
  const refreshClassroomsAndStats = async () => {
    try {
      // Fetch classes
      const classRes = await fetch(`/api/classrooms/${currentUser.id}`);
      const classData = await classRes.json();
      setClassrooms(Array.isArray(classData) ? classData : []);

      // Fetch analytics metrics
      const statsRes = await fetch(`/api/analytics/${currentUser.id}`);
      const statsData = await statsRes.json();
      setStats(statsData);
    } catch (e) {
      console.error('Error refreshing metrics:', e);
      setClassrooms([]);
    }
  };

  // Poll notifications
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
    refreshClassroomsAndStats();
    refreshNotifications();
    const interval = setInterval(() => {
      refreshNotifications();
    }, 5000);
    return () => clearInterval(interval);
  }, [currentUser]);

  // Load Classroom Content once selection triggers
  useEffect(() => {
    if (!selectedClass) return;
    loadClassroomStream();
    loadClassroomRoster();
    loadClassroomSubmissions();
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

  const loadClassroomRoster = async () => {
    if (!selectedClass) return;
    try {
      const res = await fetch(`/api/classrooms/${selectedClass.id}/students`);
      const data = await res.json();
      setRoster(data);
    } catch (e) {
      console.error(e);
    }
  };

  const loadClassroomSubmissions = async () => {
    if (!selectedClass) return;
    try {
      // Get all assignments of this room
      const asgRes = await fetch(`/api/classrooms/${selectedClass.id}/assignments`);
      const asgData: Assignment[] = await asgRes.json();
      
      // Fetch all submissions for those assignments
      const subPromises = asgData.map(asg => fetch(`/api/assignments/${asg.id}/submissions`).then(r => r.json()));
      const subResults = await Promise.all(subPromises);
      const unifiedSubs = subResults.flat();
      setClassSubmissions(unifiedSubs);
    } catch (e) {
      console.error(e);
    }
  };

  // Actions
  const handleCreateClass = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newClassName || !newClassSubject || !newClassInviteCode.trim()) {
      setNewClassError('All primary fields, including Course Code, are required.');
      return;
    }

    try {
      setNewClassError('');
      const res = await fetch('/api/classrooms/create', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: newClassName,
          subject: newClassSubject,
          room: newClassRoom,
          inviteCode: newClassInviteCode.trim(),
          lecturerId: currentUser.id
        })
      });
      const data = await res.json();
      if (res.ok) {
        setNewClassName('');
        setNewClassSubject('');
        setNewClassRoom('');
        setNewClassInviteCode('');
        setNewClassError('');
        setShowCreateClass(false);
        await refreshClassroomsAndStats();
      } else {
        setNewClassError(data.error || 'Failed to establish classroom.');
      }
    } catch (e) {
      console.error(e);
      setNewClassError('A network error occurred while establishing classroom.');
    }
  };

  const handleCreateAnnouncement = async (e: React.FormEvent) => {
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
    const commentText = commentContents[announcementId];
    if (!commentText || !commentText.trim()) return;

    try {
      const res = await fetch(`/api/announcements/${announcementId}/comments`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          authorName: currentUser.name,
          authorRole: currentUser.role,
          content: commentText.trim()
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

  // Convert files to base64
  const handleAsgFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onloadend = () => {
      setAsgFile({
        name: file.name,
        size: (file.size / (1024 * 1024)).toFixed(1) + ' MB',
        mimeType: file.type,
        base64Content: (reader.result as string).split(',')[1]
      });
    };
    reader.readAsDataURL(file);
  };

  const handleCreateAssignment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newAsgTitle || !newAsgDeadline || !selectedClass) return;

    try {
      const res = await fetch('/api/assignments/create', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          classroomId: selectedClass.id,
          title: newAsgTitle,
          description: newAsgDesc,
          deadline: new Date(newAsgDeadline).toISOString(),
          maxPoints: newAsgMaxPoints,
          fileData: asgFile || undefined
        })
      });
      if (res.ok) {
        setNewAsgTitle('');
        setNewAsgDesc('');
        setNewAsgDeadline('');
        setAsgFile(null);
        setShowCreateAssignment(false);
        refreshClassroomsAndStats();
        loadClassroomSubmissions();
      }
    } catch (e) {
      console.error(e);
    }
  };

  const handleResourceFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onloadend = () => {
      setResFile({
        name: file.name,
        size: (file.size / (1024 * 1024)).toFixed(1) + ' MB',
        mimeType: file.type,
        base64Content: (reader.result as string).split(',')[1]
      });
    };
    reader.readAsDataURL(file);
  };

  const handleUploadResource = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!resTitle || !resFile || !selectedClass) return;

    try {
      const res = await fetch('/api/resources/create', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          classroomId: selectedClass.id,
          title: resTitle,
          category: resCategory,
          uploaderName: currentUser.name,
          fileData: resFile
        })
      });
      if (res.ok) {
        setResTitle('');
        setResFile(null);
        setShowUploadResource(false);
      }
    } catch (e) {
      console.error(e);
    }
  };

  const submitGrade = async (submissionId: string) => {
    const score = asgGrades[submissionId];
    const feedbackText = asgFeedback[submissionId];
    if (score === undefined) return;

    try {
      const res = await fetch('/api/submissions/grade', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          submissionId,
          grade: score,
          feedback: feedbackText || ''
        })
      });
      if (res.ok) {
        setSelectedSubmission(null);
        loadClassroomSubmissions();
        refreshClassroomsAndStats();
      }
    } catch (e) {
      console.error(e);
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
    <div className="min-h-screen bg-brand-gray text-brand-black flex flex-col justify-between" id="jit-lecturer-dashboard">
      
      {/* HEADER NAVBAR */}
      <header className="sticky top-0 z-40 border-b border-[#1F2466]/40 bg-brand-navy text-white shadow-sm" id="lecturer-main-nav">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-6">
          <div className="flex items-center space-x-3 cursor-pointer select-none" onClick={() => { setActiveTab('dashboard'); setSelectedClass(null); }}>
            <JITLogo size={42} showText={false} light={true} />
            <div>
              <span className="font-mono text-[10px] uppercase text-[#F16422] font-semibold tracking-widest leading-none">JIT Portal</span>
              <h2 className="text-md font-bold text-white tracking-tight leading-none">JIT Connect</h2>
            </div>
          </div>

          <div className="flex items-center space-x-4">
            {/* Notification system block */}
            <div className="relative">
              <button 
                onClick={() => setShowNotifications(!showNotifications)}
                className="relative flex h-10 w-10 items-center justify-center rounded-lg border border-white/10 bg-white/5 text-slate-250 hover:text-white transition cursor-pointer"
                id="noti-bell-btn"
              >
                <Bell className="h-4.5 w-4.5 text-brand-orange" />
                {unreadNotificationsCount > 0 && (
                  <span className="absolute -top-1 -right-1 flex h-4 w-4 items-center justify-center rounded-full bg-brand-orange text-[9px] font-bold text-white select-none">
                    {unreadNotificationsCount}
                  </span>
                )}
              </button>

              {showNotifications && (
                <div className="absolute right-0 mt-2 w-80 rounded-xl border border-slate-200 bg-white p-4 shadow-xl z-50 max-h-[400px] overflow-y-auto text-brand-black" id="noti-dropdown-view">
                  <div className="flex items-center justify-between border-b border-slate-100 pb-2 mb-2">
                    <span className="text-xs font-black text-brand-navy uppercase tracking-widest">Global Board</span>
                    {unreadNotificationsCount > 0 && (
                      <button onClick={clearNotifications} className="text-[10px] font-bold text-brand-orange hover:text-brand-orange/80 transition uppercase cursor-pointer">
                        Clear All
                      </button>
                    )}
                  </div>
                  {notifications.length === 0 ? (
                    <div className="py-8 text-center text-xs text-slate-400 font-medium">Inbox is empty.</div>
                  ) : (
                    <div className="space-y-2.5">
                      {notifications.map((n) => (
                        <div key={n.id} className={`p-2 rounded-lg border text-left text-xs transition ${
                          n.isRead ? 'border-slate-100 bg-slate-50' : 'border-brand-orange/10 bg-brand-orange/5'
                        }`}>
                          <h4 className="font-bold text-brand-navy">{n.title}</h4>
                          <p className="text-[11px] text-slate-500 mt-0.5 leading-snug font-semibold">{n.description}</p>
                          <span className="text-[9px] text-slate-400 block mt-1 font-mono">
                            {new Date(n.createdAt).toLocaleDateString()} at {new Date(n.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* User Profile Meta */}
            <div className="flex items-center space-x-2.5 border-l border-white/10 pl-4">
              {currentUser.avatar && currentUser.avatar.trim() !== "" ? (
                <img 
                  src={currentUser.avatar} 
                  alt={currentUser.name} 
                  className="h-8.5 w-8.5 rounded-full object-cover border border-white/20 shadow-xs"
                />
              ) : (
                <div className="h-8.5 w-8.5 rounded-full bg-brand-orange flex items-center justify-center font-bold text-xs text-white uppercase tracking-tight border border-white/20 select-none shadow-xs">
                  {currentUser.name ? currentUser.name.split(' ').map(n => n[0]).slice(0, 2).join('').toUpperCase() : 'L'}
                </div>
              )}
              <div className="hidden md:block text-left select-none">
                <span className="block text-xs font-bold text-white max-w-[120px] truncate">{currentUser.name}</span>
                <span className="block text-[9px] text-brand-orange uppercase tracking-wider leading-none font-black">Lecturer</span>
              </div>
            </div>
          </div>
        </div>
      </header>

      {/* WORKSPACE AREA CONTAINER */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-6 py-8 flex flex-col md:flex-row gap-6" id="lecturer-workspace-grid">
        {/* LEFTSIDEBAR COMPONENT */}
        <nav className="w-full md:w-56 flex-shrink-0 flex flex-col gap-1.5 bg-white rounded-2xl border border-slate-200 p-4 shadow-sm md:min-h-[650px] md:self-stretch" id="lecturer-sidebar text-none">
          <button
            onClick={() => { setActiveTab('dashboard'); setSelectedClass(null); }}
            className={`w-full flex items-center space-x-3 rounded-lg px-4 py-3 text-xs font-bold tracking-wide transition leading-none justify-start select-none cursor-pointer ${
              activeTab === 'dashboard' && !selectedClass
                ? 'bg-brand-navy text-white shadow-sm'
                : 'text-slate-500 hover:bg-slate-50 hover:text-brand-navy'
            }`}
            id="sidebar-item-overview"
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
            id="sidebar-item-classrooms"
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
            id="sidebar-item-chat"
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
            id="sidebar-item-notifications"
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
            id="sidebar-item-profile"
          >
            <UserIcon className="h-4.5 w-4.5" />
            <span>Profile</span>
          </button>

          <div className="my-4 border-t border-slate-100" />

          {/* Classroom shortcuts listing */}
          <div className="px-4 text-[9px] font-black text-slate-400 uppercase tracking-widest leading-none mb-1.5">My Classrooms</div>
          {classrooms.map(c => (
            <button
              key={c.id}
              onClick={() => { setSelectedClass(c); setActiveTab('classrooms'); }}
              className={`w-full flex items-center justify-between rounded-lg px-4 py-2 text-xs font-bold transition leading-none select-none cursor-pointer ${
                selectedClass?.id === c.id 
                  ? 'bg-brand-orange/10 text-brand-orange'
                  : 'text-slate-500 hover:bg-slate-50 hover:text-brand-navy'
              }`}
            >
              <span className="truncate max-w-[120px]">{c.name}</span>
              <ChevronRight className="h-3.5 w-3.5 opacity-60 flex-shrink-0" />
            </button>
          ))}

          <button
            onClick={onLogout}
            className="w-full flex items-center space-x-3 rounded-lg px-4 py-3 text-xs font-bold text-red-650 text-red-600 transition hover:bg-red-50 hover:text-red-700 mt-auto select-none cursor-pointer"
            id="sidebar-logout"
          >
            <LogOut className="h-4.5 w-4.5" />
            <span>Leave Portal</span>
          </button>
        </nav>

        {/* ===================== VIEW WORKSPACE ===================== */}
        <section className="flex-1 min-w-0" id="lecturer-workspace-body animate-fade-in">
          
          {/* CONTROL BOARD VIEW (DASHBOARD SUMMARY) */}
          {activeTab === 'dashboard' && !selectedClass && (
            <div className="space-y-6" id="lecturer-dashboard-panel">
              {/* Dynamic Welcome Heading */}
              <div className="rounded-2xl border border-slate-200 bg-white p-6 md:p-8 relative overflow-hidden shadow-sm text-left" id="lecturer-hero-card">
                <div className="absolute top-0 right-0 h-40 w-40 rounded-full bg-brand-orange/5 blur-[80px]" />
                <span className="font-mono text-[9px] font-bold text-brand-orange uppercase tracking-widest">{currentUser.department}</span>
                <h1 className="text-xl md:text-2xl font-black tracking-tight text-brand-navy mt-1">
                  Welcome Back, {currentUser.name}!
                </h1>
                <p className="text-xs text-slate-500 leading-relaxed mt-1 max-w-xl font-semibold">
                  Construct and administer interactive coursework. Use the Chat Hub to assist students synchronously. Grade assignments and submissions below.
                </p>
                <div className="flex flex-wrap gap-2 mt-4">
                  <button 
                    onClick={() => setShowCreateClass(true)}
                    className="flex items-center space-x-2 rounded-lg bg-brand-orange px-4 py-2.5 text-xs font-bold text-white shadow-sm hover:bg-brand-orange/95 transition uppercase tracking-wider cursor-pointer"
                  >
                    <Plus className="h-4 w-4" />
                    <span>Create Classroom</span>
                  </button>
                </div>
              </div>

              {/* BENTO ANALYTICS DISPLAY */}
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-4" id="lecturer-bento-metrics">
                <div className="rounded-xl border border-slate-200 bg-white p-5 text-left transition hover:border-brand-orange/40 shadow-sm">
                  <div className="flex items-center justify-between text-slate-400">
                    <span className="text-[10px] font-bold uppercase tracking-wider">Enrolled Rooms</span>
                    <BookOpen className="h-4.5 w-4.5 text-brand-navy" />
                  </div>
                  <h3 className="text-2xl font-black text-brand-navy mt-2 font-mono">{stats?.classroomsCount || 0}</h3>
                  <p className="text-[10px] text-slate-400 font-medium mt-1">Active classes</p>
                </div>

                <div className="rounded-xl border border-slate-200 bg-white p-5 text-left transition hover:border-brand-orange/40 shadow-sm">
                  <div className="flex items-center justify-between text-slate-400">
                    <span className="text-[10px] font-bold uppercase tracking-wider">Total Students</span>
                    <Users className="h-4.5 w-4.5 text-brand-orange" />
                  </div>
                  <h3 className="text-2xl font-black text-brand-navy mt-2 font-mono">{stats?.studentsCount || 0}</h3>
                  <p className="text-[10px] text-slate-400 font-medium mt-1">Total students joined</p>
                </div>

                <div className="rounded-xl border border-slate-200 bg-white p-5 text-left transition hover:border-brand-orange/40 shadow-sm">
                  <div className="flex items-center justify-between text-slate-400">
                    <span className="text-[10px] font-bold uppercase tracking-wider">Assigned Tasks</span>
                    <FileSpreadsheet className="h-4.5 w-4.5 text-indigo-400" />
                  </div>
                  <h3 className="text-2xl font-black text-brand-navy mt-2 font-mono">{stats?.assignmentsCount || 0}</h3>
                  <p className="text-[10px] text-slate-400 font-medium mt-1">Assignments posted</p>
                </div>

                <div className="rounded-xl border border-slate-200 bg-white p-5 text-left transition hover:border-brand-orange/40 shadow-sm">
                  <div className="flex items-center justify-between text-slate-400">
                    <span className="text-[10px] font-bold uppercase tracking-wider">Assessments Queue</span>
                    <CheckSquare className="h-4.5 w-4.5 text-emerald-500" />
                  </div>
                  <h3 className="text-2xl font-black text-brand-navy mt-2 font-mono">{stats?.pendingSubmissionsCount || 0}</h3>
                  <p className="text-[10px] text-slate-400 font-medium mt-1 leading-tight">Awaiting grade evaluations</p>
                </div>
              </div>

              {/* CLASSROOM BLOCK LIST */}
              <div className="space-y-3" id="lecturer-classwork-overview">
                <div className="flex items-center justify-between select-none">
                  <h3 className="text-sm font-black text-brand-navy uppercase tracking-wider pl-1 font-extrabold pb-1">My Active Classrooms</h3>
                  <button onClick={() => setShowCreateClass(true)} className="flex items-center space-x-1 text-xs font-bold text-brand-orange hover:text-brand-orange/85 transition cursor-pointer">
                    <Plus className="h-4 w-4" />
                    <span>Create Class</span>
                  </button>
                </div>

                {classrooms.length === 0 ? (
                  <div className="rounded-xl border border-dashed border-slate-200 bg-white p-12 text-center text-slate-400 shadow-sm">
                    <BookOpen className="h-10 w-10 text-slate-300 mx-auto mb-3" />
                    <p className="text-xs font-bold text-slate-500">No classrooms created yet.</p>
                    <p className="text-[11px] text-slate-400 max-w-xs mx-auto mt-1 font-medium">Get started by provisioning your initial physical or virtual classroom workspace.</p>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-left">
                    {classrooms.map((c) => (
                      <div 
                        key={c.id}
                        onClick={() => setSelectedClass(c)}
                        className="rounded-xl border border-slate-200 bg-white p-5 transition cursor-pointer flex flex-col justify-between hover:border-brand-orange hover:shadow-md select-none text-left group min-h-[160px] shadow-sm"
                      >
                        <div>
                          <div className="flex justify-between items-start">
                            <span className="text-[10px] font-mono tracking-wider bg-slate-50 border border-slate-200 px-2.5 py-1 rounded-full text-slate-505 text-slate-500 font-bold uppercase">
                              {c.subject}
                            </span>
                            <div className="flex items-center text-slate-400 text-[10px] space-x-1 font-bold group-hover:text-brand-orange">
                              <Users className="h-3 w-3" />
                              <span>{c.studentCount} Students</span>
                            </div>
                          </div>
                          <h4 className="text-md font-bold text-brand-navy leading-snug mt-3 group-hover:text-brand-orange transition-colors uppercase">
                            {c.name}
                          </h4>
                          <p className="text-slate-500 text-xs mt-1 font-semibold">{c.room}</p>
                        </div>

                        <div className="mt-6 border-t border-slate-100 pt-3 flex items-center justify-between text-[11px]">
                          <div className="flex items-center space-x-1.5 text-slate-400 font-medium">
                            <Share2 className="h-3.5 w-3.5 text-slate-400" />
                            <span className="font-mono">Code: <span className="text-brand-navy font-bold">{c.inviteCode}</span></span>
                          </div>
                          <span className="text-brand-orange font-bold flex items-center space-x-1 text-xs">
                            <span>Open Classroom</span>
                            <ChevronRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-1" />
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* CLASSROOM DETAILED WORKSPACE */}
          {activeTab === 'classrooms' && (
            <div className="space-y-6 animate-fade-in" id="classroom-detail-workspace">
              {selectedClass ? (
                <>
                  {/* Classroom Hero Header */}
                  <div className={`rounded-2xl border border-slate-200 ${selectedClass.bannerColor} p-6 md:p-8 flex flex-col justify-between relative overflow-hidden text-left shadow-sm`} id="class-room-detail-banner">
                    <div className="absolute top-0 right-0 h-40 w-40 rounded-full bg-white/5 blur-[80px]" />
                    <button 
                      onClick={() => setSelectedClass(null)}
                      className="absolute top-4 right-4 rounded-lg bg-black/40 border border-white/20 px-3 py-1 text-[10px] font-bold tracking-wider hover:bg-black/60 text-white transition uppercase cursor-pointer"
                    >
                      Exit Room
                    </button>
                    <div>
                      <span className="font-mono text-[10px] font-bold text-white uppercase bg-black/20 border border-white/10 p-2 py-0.5 rounded-full tracking-widest">{selectedClass.subject}</span>
                      <h1 className="text-xl md:text-2xl font-black tracking-tight text-white uppercase mt-3">
                        {selectedClass.name}
                      </h1>
                      <p className="text-xs text-white/90 font-bold">{selectedClass.room}</p>
                    </div>

                    <div className="mt-8 flex flex-wrap gap-4 items-center justify-between text-xs border-t border-white/10 pt-4">
                      <div className="flex items-center space-x-4">
                        <span className="font-mono text-white/90 font-bold">Classroom Code: <span className="bg-black/30 border border-white/10 rounded px-2.5 py-0.5 font-bold text-white uppercase">{selectedClass.inviteCode}</span></span>
                        <span className="text-white/20">•</span>
                        <span className="text-white/90 font-bold flex items-center space-x-1">
                          <Users className="h-3.5 w-3.5 text-white/80" />
                          <span>{roster.length} Joined Rosters</span>
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Class Subnavigation Tabs */}
                  <div className="flex items-center space-x-1 border-b border-slate-200" id="classroom-sub-tabs">
                    {(['stream', 'assignments', 'resources', 'grading', 'students'] as const).map(tab => (
                      <button
                        key={tab}
                        onClick={() => setClassActiveTab(tab)}
                        className={`px-4 py-2.5 text-xs font-black tracking-wider border-b-2 capitalize transition-all select-none cursor-pointer ${
                          classActiveTab === tab
                            ? 'border-brand-orange text-brand-orange font-bold font-black bg-brand-orange/5 rounded-t-lg'
                            : 'border-transparent text-slate-500 hover:text-brand-navy'
                        }`}
                      >
                        {tab}
                      </button>
                    ))}
                  </div>

                  {/* Sub-tab viewport panels */}
                  <div className="min-h-[400px]" id="classroom-subtab-viewport">
                    
                    {/* TABS: STREAM */}
                    {classActiveTab === 'stream' && (
                      <div className="space-y-6" id="class-stream-pane">
                        <form onSubmit={handleCreateAnnouncement} className="rounded-xl border border-slate-200 bg-white p-4 space-y-3 shadow-sm text-left" id="composer-stream">
                          <textarea
                            placeholder="Announce academic directives or notices to your class stream..."
                            required
                            rows={3}
                            className="w-full resize-none rounded-lg border border-slate-200 bg-slate-50 p-3 text-xs text-brand-navy outline-none placeholder-slate-400 focus:border-brand-orange font-medium"
                            value={newAnnContent}
                            onChange={(e) => setNewAnnContent(e.target.value)}
                            id="announcement-composer-area"
                          />
                          <div className="flex items-center justify-between">
                            <span className="text-[10px] text-slate-400 font-mono font-medium">Comments are automatically enabled for nested queries.</span>
                            <button
                              type="submit"
                              className="flex items-center space-x-1.5 rounded-lg bg-brand-orange px-4 py-2 text-xs font-bold text-white hover:bg-brand-orange/95 uppercase transition tracking-wider cursor-pointer shadow-sm"
                              id="post-announcement-btn"
                            >
                              <Send className="h-3.5 w-3.5" />
                              <span>Pin Stream</span>
                            </button>
                          </div>
                        </form>

                        {/* Stream Feeds */}
                        <div className="space-y-4" id="stream-feed-list">
                          {announcements.length === 0 ? (
                            <div className="rounded-xl border border-dashed border-slate-200 bg-white p-12 text-center text-slate-400 shadow-sm">
                              <MessageSquare className="h-10 w-10 text-slate-300 mx-auto mb-3" />
                              <p className="text-xs font-bold text-slate-500">Class board stream ledger is empty.</p>
                              <p className="text-[11px] text-slate-400 max-w-xs mx-auto mt-1 font-medium">Communicate with your students by pinning announcements here.</p>
                            </div>
                          ) : (
                            announcements.map((ann) => (
                              <div key={ann.id} className="rounded-xl border border-slate-200 bg-white p-5 space-y-4 text-left shadow-sm" id={`ann-card-${ann.id}`}>
                                <div className="flex items-center justify-between">
                                  <div className="flex items-center space-x-2.5">
                                    <div className="h-8.5 w-8.5 rounded-lg bg-brand-orange/10 border border-brand-orange/20 text-brand-orange font-black flex items-center justify-center text-xs font-mono">
                                      L
                                    </div>
                                    <div>
                                      <h4 className="text-xs font-bold text-brand-navy">{ann.authorName}</h4>
                                      <span className="text-[9px] text-slate-400 capitalize font-bold">{ann.authorRole}</span>
                                    </div>
                                  </div>
                                  <span className="text-[10px] text-slate-400 font-mono font-medium">{new Date(ann.createdAt).toLocaleDateString()}</span>
                                </div>

                                <p className="text-xs text-slate-600 leading-relaxed font-semibold whitespace-pre-wrap">{ann.content}</p>

                                {/* Comments nested block */}
                                <div className="border-t border-slate-100 pt-4 space-y-3" id="nested-comments-block">
                                  <h5 className="text-[10px] font-black text-brand-navy uppercase tracking-widest pl-1">Forum Queries ({ann.comments?.length || 0})</h5>
                                  
                                  {ann.comments?.map(c => (
                                    <div key={c.id} className="bg-slate-50 border border-slate-100 p-3 rounded-lg text-xs text-left" id={`comment-card-${c.id}`}>
                                      <div className="flex items-center justify-between mb-1">
                                        <span className="font-bold text-brand-navy">{c.authorName} <span className="text-[9px] font-medium text-slate-400 capitalize">({c.authorRole})</span></span>
                                        <span className="text-[9px] font-mono text-slate-400">{new Date(c.createdAt).toLocaleDateString()}</span>
                                      </div>
                                      <p className="text-slate-600 font-medium">{c.content}</p>
                                    </div>
                                  ))}

                                  {/* Comment Posting fields */}
                                  <div className="flex items-center space-x-2 mt-2" id="comment-composer-row">
                                    <input 
                                      type="text"
                                      placeholder="Reply or answer queries in stream thread..."
                                      className="flex-1 rounded-lg border border-slate-200 bg-slate-50 py-2 px-3 text-xs text-brand-navy outline-none placeholder-slate-400 focus:border-brand-orange font-medium"
                                      value={commentContents[ann.id] || ''}
                                      onChange={(e) => setCommentContents(prev => ({ ...prev, [ann.id]: e.target.value }))}
                                      id={`comment-input-${ann.id}`}
                                    />
                                    <button
                                      type="button"
                                      onClick={() => handlePostComment(ann.id)}
                                      className="rounded-lg bg-brand-orange text-white hover:bg-brand-orange/95 px-4 py-2 text-xs font-bold transition select-none cursor-pointer shadow-xs"
                                      id="comment-submit"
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

                    {/* TABS: CLASSWORK/ASSIGNMENTS */}
                    {classActiveTab === 'assignments' && (
                      <div className="space-y-6 animate-fade-in" id="classwork-pane">
                        <div className="flex items-center justify-between">
                          <h3 className="text-xs font-black text-brand-navy uppercase tracking-widest pl-1">Active Class Assignments</h3>
                          <button
                            onClick={() => setShowCreateAssignment(!showCreateAssignment)}
                            className="flex items-center space-x-1 border border-brand-orange/20 bg-brand-orange/10 hover:bg-brand-orange/20 px-4 py-2 rounded-lg text-xs font-bold text-brand-orange transition select-none cursor-pointer"
                            id="create-assignment-toggle"
                          >
                            <Plus className="h-4 w-4" />
                            <span>Post New Assignment</span>
                          </button>
                        </div>

                        {showCreateAssignment && (
                          <form onSubmit={handleCreateAssignment} className="rounded-xl border border-slate-200 bg-white p-5 space-y-4 text-left shadow-sm animate-fade-in" id="create-assignment-panel">
                            <h4 className="text-xs font-black text-brand-navy uppercase tracking-wider mb-2">Publish Assignment Details</h4>
                            
                            <div>
                              <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1.5">Assignment Title</label>
                              <input
                                type="text"
                                required
                                placeholder="e.g. Lab 2: Developing REST Endpoints"
                                className="w-full rounded-lg border border-slate-200 bg-slate-50 py-2 px-3 text-xs text-brand-navy outline-none placeholder-slate-400 focus:border-brand-orange font-medium"
                                value={newAsgTitle}
                                onChange={(e) => setNewAsgTitle(e.target.value)}
                                id="asg-title-input"
                              />
                            </div>

                            <div>
                              <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1.5">Description & Criteria</label>
                              <textarea
                                rows={4}
                                placeholder="Describe the assignment parameters, instructions, required frameworks, and formatting criteria clearly."
                                className="w-full resize-none rounded-lg border border-slate-200 bg-slate-50 p-3 text-xs text-brand-navy outline-none placeholder-slate-400 focus:border-brand-orange font-medium"
                                value={newAsgDesc}
                                onChange={(e) => setNewAsgDesc(e.target.value)}
                                id="asg-desc-area"
                              />
                            </div>

                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                              <div>
                                <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1.5">Deadline Calendar Date</label>
                                <input
                                  type="datetime-local"
                                  required
                                  className="w-full rounded-lg border border-slate-200 bg-slate-50 py-2 px-3 text-xs text-brand-navy outline-none focus:border-brand-orange font-medium"
                                  value={newAsgDeadline}
                                  onChange={(e) => setNewAsgDeadline(e.target.value)}
                                  id="asg-deadline-input"
                                />
                              </div>

                              <div>
                                <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1.5">Max Grading Points</label>
                                <input
                                  type="number"
                                  required
                                  className="w-full rounded-lg border border-slate-200 bg-slate-50 py-2 px-3 text-xs text-brand-navy outline-none focus:border-brand-orange font-medium animate-none"
                                  value={newAsgMaxPoints}
                                  onChange={(e) => setNewAsgMaxPoints(e.target.value)}
                                  id="asg-maxpoints-input"
                                />
                              </div>
                            </div>

                            <div>
                              <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1.5">Worksheets Attachment (Optional)</label>
                              <div className="flex items-center space-x-2.5">
                                <label className="flex items-center space-x-2 rounded-lg border border-slate-200 bg-slate-50 px-4 py-2 text-xs font-bold text-slate-600 cursor-pointer hover:bg-slate-100 transition">
                                  <Paperclip className="h-4 w-4 text-brand-navy" />
                                  <span>{asgFile ? asgFile.name : 'Select Lab Attachment'}</span>
                                  <input type="file" className="hidden" onChange={handleAsgFileChange} />
                                </label>
                                {asgFile && (
                                  <span className="text-[10px] font-mono text-slate-400">{asgFile.size}</span>
                                )}
                              </div>
                            </div>

                            <div className="flex justify-end gap-2 pt-2">
                              <button
                                type="button"
                                onClick={() => setShowCreateAssignment(false)}
                                className="rounded-lg border border-slate-200 bg-slate-50 px-4 py-2.5 text-xs font-bold text-slate-500 hover:text-brand-navy cursor-pointer"
                                id="asg-cancel-btn"
                              >
                                Cancel
                              </button>
                              <button
                                type="submit"
                                className="rounded-lg bg-brand-orange px-4 py-2.5 text-xs font-bold text-white hover:bg-brand-orange/95 uppercase tracking-wider cursor-pointer shadow-sm"
                                id="asg-publish-btn"
                              >
                                Publish Assignment
                              </button>
                            </div>
                          </form>
                        )}

                        {/* Rendering Class Materials assignments */}
                        <div className="space-y-4 animate-fade-in" id="classroom-syllabus-queue">
                          <AssignmentListSection classroomId={selectedClass.id} refreshTrigger={showCreateAssignment} />
                        </div>
                      </div>
                    )}

                    {/* TABS: GRADING QUEUE */}
                    {classActiveTab === 'grading' && (
                      <div className="space-y-6 animate-fade-in" id="grading-pane-main">
                        <div className="text-left select-none">
                          <h3 className="text-xs font-black text-brand-navy uppercase tracking-widest pl-1 mb-1 font-extrabold text-brand-navy">Assignment Submissions List</h3>
                          <p className="text-[10px] text-slate-400 font-medium">Grading queues for student work submissions. Click to assess credentials.</p>
                        </div>

                        {classSubmissions.length === 0 ? (
                          <div className="rounded-xl border border-dashed border-slate-200 bg-white p-12 text-center text-slate-450 shadow-sm">
                            <Inbox className="h-10 w-10 text-slate-300 mx-auto mb-3" />
                            <p className="text-xs font-bold text-slate-500">Submissions folder is empty.</p>
                            <p className="text-[11px] text-slate-400 max-w-xs mx-auto mt-1 font-medium">Students will publish responses into the classroom assignment folder shortly.</p>
                          </div>
                        ) : (
                          <div className="grid grid-cols-1 gap-3 text-left">
                            {classSubmissions.map((sub) => (
                              <div key={sub.id} className="rounded-xl border border-slate-200 bg-white p-4 flex flex-col md:flex-row justify-between items-start md:items-center gap-4 shadow-sm hover:border-brand-orange/30 transition-colors">
                                <div>
                                  <div className="flex items-center space-x-2">
                                    <span className="font-bold text-brand-navy text-xs">{sub.studentName}</span>
                                    <span className="text-slate-300 font-bold text-xs">•</span>
                                    <span className="text-slate-500 text-xs font-semibold">{sub.assignmentTitle}</span>
                                  </div>

                                  <div className="flex items-center space-x-3 text-[10px] text-slate-400 mt-1 font-mono">
                                    <span className="flex items-center space-x-1 font-medium">
                                      <Clock className="h-3 w-3 text-slate-400" />
                                      <span>Submitted {new Date(sub.submittedAt).toLocaleDateString()}</span>
                                    </span>
                                    <span>•</span>
                                    <span className="text-brand-navy font-bold flex items-center space-x-1">
                                      <Paperclip className="h-3 w-3 text-brand-orange" />
                                      <a href={sub.fileUrl} download={sub.fileName} className="underline hover:text-brand-orange transition cursor-pointer">
                                        {sub.fileName} ({sub.fileSize})
                                      </a>
                                    </span>
                                  </div>
                                </div>

                                <div className="flex items-center space-x-3 w-full md:w-auto justify-end">
                                  {sub.status === 'graded' ? (
                                    <div className="flex items-center space-x-2 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-xs text-emerald-600 font-bold font-mono shadow-xs">
                                      <Award className="h-3.5 w-3.5" />
                                      <span>Graded ({sub.grade} pts)</span>
                                    </div>
                                  ) : (
                                    <button
                                      onClick={() => setSelectedSubmission(sub)}
                                      className="rounded-lg bg-brand-orange px-4 py-1.5 text-xs font-bold text-white hover:bg-brand-orange/95 uppercase transition cursor-pointer shadow-xs"
                                    >
                                      Assess & Grade
                                    </button>
                                  )}
                                </div>
                              </div>
                            ))}
                          </div>
                        )}

                        {/* SUBMISSION GRADING MODAL PANEL */}
                        {selectedSubmission && (
                          <div className="fixed inset-0 bg-brand-navy/60 backdrop-blur-xs flex items-center justify-center p-4 z-50 animate-fade-in" id="submission-grader-card">
                            <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 space-y-4 shadow-2xl relative text-left">
                              <h4 className="text-xs font-black text-brand-navy uppercase tracking-wider mb-2 border-b border-slate-100 pb-2">Assignment Assessment Form</h4>
                              
                              <div className="space-y-1.5 text-xs">
                                <p className="text-slate-500 font-semibold mb-0.5">Student Name: <span className="text-brand-navy font-bold">{selectedSubmission.studentName}</span></p>
                                <p className="text-slate-500 font-semibold mb-0.5">Assignment: <span className="text-brand-navy font-bold">{selectedSubmission.assignmentTitle}</span></p>
                                <p className="text-slate-500 font-semibold">Attachment File: <a href={selectedSubmission.fileUrl} download={selectedSubmission.fileName} className="text-brand-orange font-bold underline hover:text-brand-orange/80 cursor-pointer">{selectedSubmission.fileName} ({selectedSubmission.fileSize})</a></p>
                              </div>

                              <div className="space-y-3">
                                <div>
                                  <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1">Assign Numerical Score</label>
                                  <input
                                    type="number"
                                    placeholder="e.g. 95 (Max 100)"
                                    className="w-full rounded-lg border border-slate-200 bg-slate-50 py-2 px-3 text-xs text-brand-navy outline-none focus:border-brand-orange font-medium"
                                    value={asgGrades[selectedSubmission.id] || ''}
                                    onChange={(e) => setAsgGrades(prev => ({ ...prev, [selectedSubmission.id]: e.target.value }))}
                                    id="grade-input"
                                  />
                                </div>

                                <div>
                                  <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1">Written Feedback Report</label>
                                  <textarea
                                    rows={3}
                                    placeholder="Write qualitative critiques or improvement objectives for the student work..."
                                    className="w-full resize-none rounded-lg border border-slate-200 bg-slate-50 p-3 text-xs text-brand-navy outline-none focus:border-brand-orange font-medium"
                                    value={asgFeedback[selectedSubmission.id] || ''}
                                    onChange={(e) => setAsgFeedback(prev => ({ ...prev, [selectedSubmission.id]: e.target.value }))}
                                    id="grade-feedback-area"
                                  />
                                </div>
                              </div>

                              <div className="flex justify-end gap-2 pt-2">
                                <button
                                  type="button"
                                  onClick={() => setSelectedSubmission(null)}
                                  className="rounded-lg border border-slate-200 bg-slate-50 px-4 py-2 text-xs font-bold text-slate-500 hover:text-brand-navy cursor-pointer"
                                >
                                  Close
                                </button>
                                <button
                                  type="button"
                                  onClick={() => submitGrade(selectedSubmission.id)}
                                  className="rounded-lg bg-brand-orange px-4 py-2 text-xs font-bold text-white hover:bg-brand-orange/95 uppercase tracking-wider cursor-pointer shadow-sm"
                                >
                                  Submit Assessment
                                </button>
                              </div>
                            </div>
                          </div>
                        )}
                      </div>
                    )}

                    {/* TABS: SHARED RESOURCES */}
                    {classActiveTab === 'resources' && (
                      <div className="space-y-6 animate-fade-in" id="resources-pane">
                        <div className="flex items-center justify-between">
                          <h3 className="text-xs font-black text-brand-navy uppercase tracking-widest pl-1">Materials & Resource Shelf</h3>
                          <button
                            onClick={() => setShowUploadResource(!showUploadResource)}
                            className="flex items-center space-x-1 border border-brand-orange/20 bg-brand-orange/10 hover:bg-brand-orange/20 px-4 py-2 rounded-lg text-xs font-bold text-brand-orange transition select-none cursor-pointer"
                            id="upload-resource-toggle"
                          >
                            <Plus className="h-4 w-4" />
                            <span>Share Material File</span>
                          </button>
                        </div>

                        {showUploadResource && (
                          <form onSubmit={handleUploadResource} className="rounded-xl border border-slate-200 bg-white p-5 space-y-4 text-left shadow-sm animate-fade-in" id="upload-resource-panel">
                            <h4 className="text-xs font-black text-brand-navy uppercase tracking-wider mb-2">Publish Class Resources Description</h4>
                            
                            <div>
                              <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1.5">Resource Description Name</label>
                              <input
                                type="text"
                                required
                                placeholder="e.g. Microservices Architecture Lecture Slide 2"
                                className="w-full rounded-lg border border-slate-200 bg-slate-50 py-2 px-3 text-xs text-brand-navy outline-none placeholder-slate-400 focus:border-brand-orange font-medium"
                                value={resTitle}
                                onChange={(e) => setResTitle(e.target.value)}
                                id="classwork-res-name"
                              />
                            </div>

                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                              <div>
                                <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1.5">Material Catalog Tag</label>
                                <select
                                  className="w-full rounded-lg border border-slate-200 bg-slate-50 py-2 px-3 text-xs text-brand-navy outline-none focus:border-brand-orange font-medium"
                                  value={resCategory}
                                  onChange={(e: any) => setResCategory(e.target.value)}
                                  id="classwork-tag-select"
                                >
                                  <option value="syllabus">Syllabus Guide</option>
                                  <option value="lecture">Lecture Outlines</option>
                                  <option value="textbook">Textbook Sources</option>
                                  <option value="other">Miscellaneous Assets</option>
                                </select>
                              </div>

                              <div>
                                <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1.5">Choose Static File</label>
                                <div className="flex items-center space-x-2.5">
                                  <label className="flex items-center space-x-2 rounded-lg border border-slate-200 bg-slate-50 px-4 py-2 text-xs font-bold text-slate-600 cursor-pointer hover:bg-slate-100 transition">
                                    <Paperclip className="h-4 w-4 text-brand-navy" />
                                    <span>{resFile ? resFile.name : 'Select File'}</span>
                                    <input type="file" className="hidden" onChange={handleResourceFileChange} />
                                  </label>
                                  {resFile && <span className="text-[10px] font-mono text-slate-400">{resFile.size}</span>}
                                </div>
                              </div>
                            </div>

                            <div className="flex justify-end gap-2 pt-2">
                              <button
                                type="button"
                                onClick={() => setShowUploadResource(false)}
                                className="rounded-lg border border-slate-200 bg-slate-50 px-4 py-2.5 text-xs font-bold text-slate-500 hover:text-brand-navy cursor-pointer"
                              >
                                Cancel
                              </button>
                              <button
                                type="submit"
                                className="rounded-lg bg-brand-orange px-4 py-2.5 text-xs font-bold text-white hover:bg-brand-orange/95 uppercase tracking-wider cursor-pointer shadow-sm"
                              >
                                Share Material File
                              </button>
                            </div>
                          </form>
                        )}

                        <div className="space-y-4 animate-fade-in" id="classroom-syllabus-queue">
                          <ResourceListSection classroomId={selectedClass.id} refreshTrigger={showUploadResource} />
                        </div>
                      </div>
                    )}

                    {/* TABS: STUDENTS ROSTER */}
                    {classActiveTab === 'students' && (
                      <div className="space-y-4 animate-fade-in" id="roster-pane">
                        <div className="text-left mb-2 select-none">
                          <h3 className="text-xs font-black text-brand-navy uppercase tracking-widest pl-1">Joined Class Roster ({roster.length})</h3>
                          <p className="text-[10px] text-slate-400 font-medium"> Roster index of students registered under classroom code.</p>
                        </div>

                        {roster.length === 0 ? (
                          <div className="rounded-xl border border-dashed border-slate-200 bg-white p-12 text-center text-slate-450 shadow-sm">
                            <Users className="h-10 w-10 text-slate-300 mx-auto mb-3" />
                            <p className="text-xs font-bold text-slate-500">Classroom roster is empty.</p>
                            <p className="text-[11px] text-slate-400 max-w-xs mx-auto mt-1 font-medium">Students will register using classroom invite sequence key shortly.</p>
                          </div>
                        ) : (
                          <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-left" id="roster-list-grid">
                            {roster.map((stu) => (
                              <div key={stu.id} className="rounded-xl border border-slate-200 bg-white p-4 flex items-center space-x-3.5 shadow-sm border-l-3 border-l-brand-orange" id={`roster-user-${stu.id}`}>
                                {stu.avatar && stu.avatar.trim() !== "" ? (
                                  <img 
                                    src={stu.avatar} 
                                    alt={stu.name} 
                                    className="h-11 w-11 rounded-full object-cover border border-slate-200 shadow-xs"
                                  />
                                ) : (
                                  <div className="h-11 w-11 rounded-full bg-brand-orange text-white flex items-center justify-center font-bold text-xs uppercase shadow-xs flex-shrink-0 select-none">
                                    {stu.name ? stu.name.split(' ').map(n => n[0]).slice(0, 2).join('').toUpperCase() : 'S'}
                                  </div>
                                )}
                                <div>
                                  <h4 className="text-xs font-bold text-brand-navy">{stu.name}</h4>
                                  <p className="text-[9px] text-brand-orange uppercase tracking-wider mt-0.5 font-bold">{stu.department}</p>
                                  {stu.bio && <p className="text-[9px] text-slate-400 line-clamp-1 mt-1 leading-snug font-medium">{stu.bio}</p>}
                                </div>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                </>
              ) : (
                <div className="space-y-3 text-left">
                  <h3 className="text-sm font-bold text-white uppercase tracking-wider pl-1 mb-2">Select Study Classroom</h3>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {classrooms.map((c) => (
                      <div 
                        key={c.id} 
                        onClick={() => setSelectedClass(c)}
                        className="rounded-xl border border-slate-200 bg-white p-5 cursor-pointer hover:border-brand-orange hover:shadow-md select-none text-left group flex flex-col justify-between min-h-[160px] shadow-xs transition"
                      >
                        <div>
                          <span className="text-[10px] font-mono tracking-wider bg-brand-navy/5 border border-brand-navy/10 p-2 py-0.5 rounded-full text-brand-navy font-bold capitalize">
                            {c.subject}
                          </span>
                          <h4 className="text-sm font-black text-brand-navy uppercase mt-3 group-hover:text-brand-orange leading-snug transition-colors">
                            {c.name}
                          </h4>
                          <p className="text-slate-400 text-[10px] font-bold mt-1 uppercase tracking-wider">{c.room}</p>
                        </div>
                        <div className="mt-4 flex items-center justify-between text-xs border-t border-slate-100 pt-2 text-brand-orange font-black">
                          <span>Open Management Room</span>
                          <ChevronRight className="h-4 w-4" />
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* COOPERATIVE CHAT EMBED WORKSPACE */}
          {activeTab === 'chat' && (
            <div id="full-chat-embed-block" className="animate-fade-in text-left">
              <h3 className="text-xs font-black text-brand-navy uppercase tracking-widest pl-1 mb-4">Academic Chat Hub</h3>
              <ChatHub currentUser={currentUser} classrooms={classrooms} />
            </div>
          )}

          {/* NOTIFICATIONS HUB FOR LECTURER */}
          {activeTab === 'notifications' && (
            <div className="bg-white rounded-2xl border border-slate-200 p-6 md:p-8 max-w-4xl text-left shadow-sm animate-fade-in" id="notifications-viewport">
              <div className="flex items-center justify-between border-b border-slate-100 pb-4 mb-6">
                <div>
                  <h3 className="text-sm font-black text-brand-navy uppercase tracking-wider">Notifications Hub</h3>
                  <p className="text-[10px] text-slate-400 font-semibold mt-0.5">Academic updates, peer discussions and administrative activity logs.</p>
                </div>
                {unreadNotificationsCount > 0 && (
                  <button 
                    onClick={() => {
                      fetch('/api/notifications/read', {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify({ userId: currentUser.id })
                      }).then(() => {
                        setNotifications(prev => prev.map(n => ({ ...n, isRead: true })));
                      });
                    }} 
                    className="text-xs bg-slate-50 hover:bg-slate-100 border border-slate-200 text-brand-orange px-3.5 py-1.5 rounded-lg font-bold transition uppercase cursor-pointer flex items-center gap-1.5"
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

          {/* PROFILE VIEWPORT */}
          {activeTab === 'profile' && (
            <ProfilePage currentUser={currentUser} onProfileUpdate={onProfileUpdate} />
            )}
        </section>
      </main>

      {/* CLASSROOM CREATE MODAL */}
      {showCreateClass && (
        <div className="fixed inset-0 bg-brand-navy/60 backdrop-blur-xs flex items-center justify-center p-4 z-50 animate-fade-in" id="class-creator-modal-container">
          <div className="w-full max-w-sm rounded-2xl border border-slate-200 bg-white p-6 space-y-4 shadow-2xl relative text-left">
            <h4 className="text-xs font-black text-brand-navy uppercase tracking-wider mb-2 border-b border-slate-100 pb-2">Establish New Classroom</h4>
            
            {newClassError && (
              <div className="rounded-lg border border-red-200 bg-red-50 p-2.5 text-xs text-red-700 font-semibold shadow-xs" id="class-creation-error-log">
                {newClassError}
              </div>
            )}

            <form onSubmit={handleCreateClass} className="space-y-4" id="class-creator-form">
              <div>
                <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1.5">Classroom Course Title</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Advanced Software Engineering"
                  className="w-full rounded-lg border border-slate-200 bg-slate-50 py-2.5 px-3 text-xs text-brand-navy outline-none placeholder-slate-400 focus:border-brand-orange font-medium"
                  value={newClassName}
                  onChange={(e) => setNewClassName(e.target.value)}
                  id="class-name-input"
                />
              </div>

              <div>
                <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1.5">Subject Catalog Code</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. SE-302"
                  className="w-full rounded-lg border border-slate-200 bg-slate-50 py-2.5 px-3 text-xs text-brand-navy outline-none placeholder-slate-400 focus:border-brand-orange font-medium"
                  value={newClassSubject}
                  onChange={(e) => setNewClassSubject(e.target.value)}
                  id="class-subj-input"
                />
              </div>

              <div>
                <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1.5">Custom Classroom Invite Code (Must Be Unique)</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. SE-302-LAB"
                  className="w-full rounded-lg border border-slate-200 bg-slate-50 py-2.5 px-3 text-xs text-brand-navy outline-none placeholder-slate-400 focus:border-brand-orange font-bold font-mono"
                  value={newClassInviteCode}
                  onChange={(e) => {
                    setNewClassInviteCode(e.target.value.toUpperCase().replace(/\s+/g, ''));
                    setNewClassError('');
                  }}
                  id="class-invite-code-input"
                />
                <span className="text-[9px] text-slate-400 mt-1 block leading-snug">Specify your own custom code. Students will use this exact code to join. No spaces, auto-uppercased.</span>
              </div>

              <div>
                <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1.5">Lecture Room / Venue</label>
                <input
                  type="text"
                  placeholder="e.g. Lab 4 - CSE Block"
                  className="w-full rounded-lg border border-slate-200 bg-slate-50 py-2.5 px-3 text-xs text-brand-navy outline-none placeholder-slate-400 focus:border-brand-orange font-medium"
                  value={newClassRoom}
                  onChange={(e) => setNewClassRoom(e.target.value)}
                  id="class-room-input"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => {
                    setShowCreateClass(false);
                    setNewClassError('');
                  }}
                  className="rounded-lg border border-slate-200 bg-slate-50 px-4 py-2.5 text-xs font-bold text-slate-500 hover:text-brand-navy cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="rounded-lg bg-brand-orange px-4 py-2.5 text-xs font-bold text-white hover:bg-brand-orange/95 uppercase tracking-wider cursor-pointer shadow-sm"
                  id="class-submit-btn"
                >
                  Build Room
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* FOOTER SECTION */}
      <footer className="w-full border-t border-brand-navy/10 bg-brand-navy py-8 text-slate-300 mt-20" id="lecturer-footer">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between px-6 md:flex-row gap-4">
          <div className="flex items-center space-x-2">
            <span className="text-sm font-black tracking-wider text-white uppercase">
              JIT <span className="text-brand-orange">Connect</span>
            </span>
            <span className="text-slate-500">|</span>
            <p className="text-xs text-slate-400">© 2026 Academic Portal. All Rights Reserved.</p>
          </div>
          <div className="mt-3 md:mt-0">
            <p className="text-center text-xs font-medium tracking-wide text-white/95">
              Designed by <span className="font-bold text-brand-orange">Fedrick Faustine</span> and <span className="font-bold text-brand-orange">Emmanuel Tyson</span>
            </p>
          </div>
        </div>
      </footer>
    </div>
  );
}

// -------------------------------------------------------------
// CHILD COMPONENT FOR RENDER-SIDE DYNAMIC LISTS TO BE SCALABLE
// -------------------------------------------------------------

function AssignmentListSection({ classroomId, refreshTrigger }: { classroomId: string; refreshTrigger: any }) {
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
  }, [classroomId, refreshTrigger]);

  if (loading) return <div className="text-center py-6 text-xs text-slate-400 font-mono font-bold leading-wider">Verifying class records...</div>;

  return (
    <>
      {asgList.length === 0 ? (
        <div className="rounded-xl border border-dashed border-slate-200 bg-white p-12 text-center text-slate-450 shadow-sm">
          <Notebook className="h-10 w-10 text-slate-300 mx-auto mb-3" />
          <p className="text-xs font-bold text-slate-500">No assignments available.</p>
          <p className="text-[11px] text-slate-400 max-w-xs mx-auto mt-1 font-medium">Submit dynamic materials or syllabus work tasks here.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-3 text-left">
          {asgList.map((asg) => (
            <div key={asg.id} className="rounded-xl border border-slate-200 bg-white p-5 relative shadow-sm border-l-4 border-l-brand-orange hover:shadow-xs transition" id={`asg-card-${asg.id}`}>
              <div className="flex justify-between items-start gap-4">
                <div>
                  <h4 className="text-xs font-bold text-brand-navy uppercase">{asg.title}</h4>
                  <p className="text-slate-500 text-[11px] mt-1 whitespace-pre-wrap leading-relaxed font-semibold">{asg.description}</p>
                </div>
                <div className="rounded border border-brand-orange/20 bg-brand-orange/10 px-2.5 py-1 text-[10px] font-bold font-mono text-brand-orange select-none flex-shrink-0 animate-none">
                  {asg.maxPoints} pts Max
                </div>
              </div>

              {asg.resources && asg.resources.length > 0 && (
                <div className="mt-3 flex flex-wrap gap-2">
                  {asg.resources.map((r, ri) => (
                    <div key={ri} className="flex items-center space-x-2 rounded-lg border border-slate-100 bg-slate-50 p-1.5 text-[10px] text-stone-500 font-semibold" id={`res-child-${ri}`}>
                      <Bookmark className="h-3 w-3 text-brand-orange" />
                      <a href={r.url} download={r.name} className="underline hover:text-brand-orange truncate max-w-[150px] font-bold cursor-pointer">{r.name}</a>
                      <span className="text-[9px] text-slate-400 font-bold">({r.size})</span>
                    </div>
                  ))}
                </div>
              )}

              <div className="mt-4 border-t border-slate-100 pt-2.5 flex items-center text-[10px] text-slate-400 font-mono font-medium">
                <Calendar className="h-3.5 w-3.5 text-brand-navy mr-1" />
                <span>Due Date: <span className="text-brand-navy font-bold">{new Date(asg.deadline).toLocaleString()}</span></span>
              </div>
            </div>
          ))}
        </div>
      )}
    </>
  );
}

function ResourceListSection({ classroomId, refreshTrigger }: { classroomId: string; refreshTrigger: any }) {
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
  }, [classroomId, refreshTrigger]);

  if (loading) return <div className="text-center py-6 text-xs text-slate-400 font-mono font-bold leading-wider">Verifying class records...</div>;

  return (
    <>
      {resList.length === 0 ? (
        <div className="rounded-xl border border-dashed border-slate-200 bg-white p-12 text-center text-slate-450 shadow-sm">
          <Globe className="h-10 w-10 text-slate-300 mx-auto mb-3" />
          <p className="text-xs font-bold text-slate-500">Shelf catalog index is clean.</p>
          <p className="text-[11px] text-slate-400 max-w-xs mx-auto mt-1 font-medium">Upload files on syllabus, guidelines or lecture materials.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-left">
          {resList.map((res) => (
            <div key={res.id} className="rounded-xl border border-slate-200 bg-white p-4 flex justify-between items-center shadow-sm hover:border-brand-orange/30 transition-colors" id={`res-id-${res.id}`}>
              <div className="min-w-0 pr-4">
                <span className="text-[8px] font-bold text-brand-orange capitalize px-2 py-0.5 rounded bg-brand-orange/10 border border-brand-orange/20 font-mono select-none">
                  {res.category}
                </span>
                <h4 className="text-xs font-bold text-brand-navy truncate mt-2">{res.title}</h4>
                <div className="flex items-center space-x-2 text-[9px] text-slate-400 mt-1 font-mono font-semibold">
                  <span>Size: {res.fileSize}</span>
                  <span>•</span>
                  <span>By {res.uploaderName}</span>
                </div>
              </div>

              <a 
                href={res.fileUrl} 
                download={res.fileName}
                className="flex h-9 w-9 items-center justify-center rounded-lg bg-slate-55 bg-slate-50 hover:bg-brand-orange/10 border border-slate-100 hover:border-brand-orange/20 text-slate-500 hover:text-brand-orange transition flex-shrink-0 cursor-pointer shadow-xs"
              >
                <Download className="h-4 w-4" />
              </a>
            </div>
          ))}
        </div>
      )}
    </>
  );
}
