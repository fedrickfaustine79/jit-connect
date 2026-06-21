/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { User, Classroom, Assignment, Message } from '../types';
import JITLogo from './JITLogo';
import ProfilePage from './ProfilePage';
import { 
  LayoutDashboard, 
  Users, 
  UserSquare2, 
  FolderLock, 
  BookOpen, 
  FileSpreadsheet, 
  MessageSquare, 
  Megaphone, 
  Settings, 
  LogOut,
  Search,
  Plus,
  Trash2,
  Edit3,
  CheckCircle,
  AlertTriangle,
  Radio,
  FileCode,
  Calendar,
  Layers,
  ChevronLeft,
  ChevronRight,
  Send,
  Lock,
  Unlock,
  Activity,
  HeartHandshake,
  Mail,
  ShieldAlert,
  Copy,
  Check
} from 'lucide-react';

interface AdminDashboardProps {
  currentUser: User;
  onLogout: () => void;
  onProfileUpdate: (user: User) => void;
}

export default function AdminDashboard({ currentUser, onLogout, onProfileUpdate }: AdminDashboardProps) {
  // Navigation State
  const [activeTab, setActiveTab] = useState<
    | 'dashboard'
    | 'students'
    | 'lecturers'
    | 'classrooms'
    | 'assignments'
    | 'moderation'
    | 'broadcast'
    | 'profile'
    | 'settings'
    | 'audit_logs'
    | 'smtp_settings'
  >('dashboard');
  const [isMobileSidebarOpen, setIsMobileSidebarOpen] = useState(false);

  // Administrative State Databases
  const [metrics, setMetrics] = useState<any>(null);
  const [usersList, setUsersList] = useState<User[]>([]);
  const [classroomsList, setClassroomsList] = useState<Classroom[]>([]);
  const [assignmentsList, setAssignmentsList] = useState<any[]>([]);
  const [messagesList, setMessagesList] = useState<Message[]>([]);
  const [loading, setLoading] = useState(true);

  // Search & Filters state
  const [studentSearch, setStudentSearch] = useState('');
  const [studentFilterDept, setStudentFilterDept] = useState('all');
  const [studentCurrentPage, setStudentCurrentPage] = useState(1);
  const studentItemsPerPage = 5;

  const [lecturerSearch, setLecturerSearch] = useState('');
  const [lecturerFilterDept, setLecturerFilterDept] = useState('all');
  const [lecturerCurrentPage, setLecturerCurrentPage] = useState(1);
  const lecturerItemsPerPage = 5;

  const [classSearch, setClassSearch] = useState('');
  const [assignSearch, setAssignSearch] = useState('');
  const [msgSearch, setMsgSearch] = useState('');

  // Editing User Modal/Form State
  const [editingUser, setEditingUser] = useState<User | null>(null);
  const [editName, setEditName] = useState('');
  const [editEmail, setEditEmail] = useState('');
  const [editDept, setEditDept] = useState('ICT');
  const [editRole, setEditRole] = useState<'student' | 'lecturer' | 'admin'>('student');
  const [editStatus, setEditStatus] = useState<'active' | 'suspended'>('active');
  const [actionSuccessMsg, setActionSuccessMsg] = useState('');

  // System Broadcast State
  const [broadcastTitle, setBroadcastTitle] = useState('');
  const [broadcastMsg, setBroadcastMsg] = useState('');
  const [broadcastTarget, setBroadcastTarget] = useState<'all' | 'students' | 'lecturers'>('all');
  const [broadcastSuccess, setBroadcastSuccess] = useState(false);

  // Maintenance Toggle for demo
  const [emergencyLock, setEmergencyLock] = useState(false);

  // Super Admin Security System States
  const [auditLogs, setAuditLogs] = useState<any[]>([]);
  const [simulatedEmails, setSimulatedEmails] = useState<any[]>([]);
  const [smtpHost, setSmtpHost] = useState('smtp.gmail.com');
  const [smtpPort, setSmtpPort] = useState('465');
  const [smtpSecure, setSmtpSecure] = useState(true);
  const [smtpUser, setSmtpUser] = useState('');
  const [smtpPass, setSmtpPass] = useState('');
  const [smtpFrom, setSmtpFrom] = useState('no-reply@jit.edu');

  // Lecturer Creation Form / Modal states
  const [showCreateLecturerModal, setShowCreateLecturerModal] = useState(false);
  const [newLecName, setNewLecName] = useState('');
  const [newLecEmail, setNewLecEmail] = useState('');
  const [newLecDept, setNewLecDept] = useState('ICT Department');
  const [creatingLecturer, setCreatingLecturer] = useState(false);
  const [lecCreationFeedback, setLecCreationFeedback] = useState<any>(null);

  // Force Password Reset Feedback states
  const [resetFeedbackTempPass, setResetFeedbackTempPass] = useState<string | null>(null);
  const [resetFeedbackUserName, setResetFeedbackUserName] = useState<string | null>(null);
  const [copiedText, setCopiedText] = useState(false);

  // Fetch metrics and state
  const fetchData = async () => {
    try {
      setLoading(true);
      const querySuffix = `?adminId=${currentUser.id}`;

      // Fetch Metrics Overview
      const metricsRes = await fetch(`/api/admin/metrics${querySuffix}`);
      const metricsData = await metricsRes.json();
      setMetrics(metricsData);

      // Fetch Users List
      const usersRes = await fetch(`/api/admin/users${querySuffix}`);
      const usersData = await usersRes.json();
      setUsersList(usersData);

      // Fetch Classrooms List
      const classroomRes = await fetch(`/api/admin/classrooms${querySuffix}`);
      const classroomData = await classroomRes.json();
      setClassroomsList(classroomData);

      // Fetch Assignments List
      const assignRes = await fetch(`/api/admin/assignments${querySuffix}`);
      const assignData = await assignRes.json();
      setAssignmentsList(assignData);

      // Fetch Messages List
      const messagesRes = await fetch(`/api/admin/messages${querySuffix}`);
      const messagesData = await messagesRes.json();
      setMessagesList(messagesData);

      // Fetch Super Admin Exclusive States
      if (currentUser.role === 'super_admin') {
        // Fetch Audit Logs Setup
        const auditRes = await fetch(`/api/admin/audit-logs${querySuffix}`);
        if (auditRes.ok) {
          const auditData = await auditRes.json();
          setAuditLogs(auditData);
        }

        // Fetch SMTP server configs
        const smtpRes = await fetch(`/api/admin/smtp-config${querySuffix}`);
        if (smtpRes.ok) {
          const smtpData = await smtpRes.json();
          setSmtpHost(smtpData.host || '');
          setSmtpPort(String(smtpData.port || '465'));
          setSmtpSecure(smtpData.secure !== false);
          setSmtpUser(smtpData.user || '');
          setSmtpFrom(smtpData.from || 'no-reply@jit.edu');
        }

        // Fetch sandbox mock outboxes
        const simRes = await fetch(`/api/admin/simulated-emails${querySuffix}`);
        if (simRes.ok) {
          const simData = await simRes.json();
          setSimulatedEmails(simData);
        }
      }

    } catch (e) {
      console.error("Failed to load administration state database", e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, [activeTab]);

  // Handle User Suspended Toggle or Update Save
  const handleUpdateUser = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingUser) return;

    try {
      const response = await fetch('/api/admin/users/update', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          id: editingUser.id,
          name: editName,
          email: editEmail,
          department: editDept,
          role: editRole,
          status: editStatus,
          adminId: currentUser.id
        })
      });
      if (response.ok) {
        showSuccessBanner("Portal credentials and academic role updated successfully!");
        setEditingUser(null);
        fetchData();
      }
    } catch (err) {
      console.error("Updating failed", err);
    }
  };

  // Toggle user status easily
  const toggleUserStatus = async (user: User) => {
    const nextStatus = user.status === 'suspended' ? 'active' : 'suspended';
    try {
      const response = await fetch('/api/admin/users/update', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          id: user.id,
          status: nextStatus,
          adminId: currentUser.id
        })
      });
      if (response.ok) {
        showSuccessBanner(`Account of ${user.name} was ${nextStatus === 'suspended' ? 'suspended' : 'activated'} successfully!`);
        fetchData();
      }
    } catch (err) {
      console.error("Updating failed", err);
    }
  };

  // Delete User Account
  const handleDeleteUser = async (id: string, name: string) => {
    if (!window.confirm(`Are you absolutely sure you want to permanently delete the account for ${name}? This action cannot be undone.`)) {
      return;
    }
    try {
      const response = await fetch('/api/admin/users/delete', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ 
          id,
          adminId: currentUser.id
        })
      });
      if (response.ok) {
        showSuccessBanner(`Account of ${name} was permanently removed from JIT database!`);
        fetchData();
      }
    } catch (err) {
      console.error("Purge user failed", err);
    }
  };

  // Create Faculty Lecturer with Temporary Generated Passwords
  const handleCreateLecturer = async (e: React.FormEvent) => {
    e.preventDefault();
    setCreatingLecturer(true);
    try {
      const response = await fetch('/api/admin/users/create-lecturer', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          adminId: currentUser.id,
          name: newLecName,
          email: newLecEmail,
          department: newLecDept
        })
      });
      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || 'Failed to register lecturer.');
      }
      setLecCreationFeedback({
        name: newLecName,
        email: newLecEmail,
        tempPassword: data.tempPassword,
        smtpStatus: data.smtpStatus
      });
      setNewLecName('');
      setNewLecEmail('');
      setShowCreateLecturerModal(false);
      showSuccessBanner(`Lecturer account for ${newLecName} registered successfully!`);
      fetchData();
    } catch (err: any) {
      alert(err.message || 'Error occurred while registering lecturer.');
    } finally {
      setCreatingLecturer(false);
    }
  };

  // Force Remote Reset of Passwords on first login
  const handleForceResetPassword = async (userId: string, userName: string) => {
    if (!window.confirm(`Are you sure you want to force password reset for ${userName}? They will be required to update password on next landing.`)) {
      return;
    }
    try {
      const response = await fetch('/api/admin/users/reset-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          adminId: currentUser.id,
          userId
        })
      });
      const data = await response.json();
      if (response.ok) {
        setResetFeedbackUserName(userName);
        setResetFeedbackTempPass(data.tempPassword);
        showSuccessBanner(`Password reset codes established for ${userName}!`);
        fetchData();
      } else {
        alert(data.error || 'Password reset request failed.');
      }
    } catch (err) {
      console.error(err);
    }
  };

  // Update Enterprise SMTP configuration variables
  const handleUpdateSmtpSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const response = await fetch('/api/admin/smtp-config', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          adminId: currentUser.id,
          host: smtpHost,
          port: smtpPort,
          secure: smtpSecure,
          user: smtpUser,
          pass: smtpPass,
          from: smtpFrom
        })
      });
      if (response.ok) {
        showSuccessBanner('Primary SMTP email server routing configurations updated!');
        setSmtpPass('');
        fetchData();
      } else {
        const data = await response.json();
        alert(data.error || 'Failed to update SMTP configurations.');
      }
    } catch (err) {
      console.error(err);
    }
  };

  // Delete Classroom
  const handleDeleteClassroom = async (id: string, name: string) => {
    if (!window.confirm(`Are you absolutely sure you want to destroy the classroom "${name}"? Enrolled students will be automatically unlinked.`)) {
      return;
    }
    try {
      const response = await fetch('/api/admin/classrooms/delete', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id })
      });
      if (response.ok) {
        showSuccessBanner(`Classroom "${name}" has been deleted.`);
        fetchData();
      }
    } catch (err) {
      console.error("Classroom destruction failed", err);
    }
  };

  // Delete Assignment / Assessment Content
  const handleDeleteAssignment = async (id: string, title: string) => {
    if (!window.confirm(`Are you sure you want to remove the assignment "${title}"? All submitted student attachments will also be cleared.`)) {
      return;
    }
    try {
      const response = await fetch('/api/admin/assignments/delete', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id })
      });
      if (response.ok) {
        showSuccessBanner(`Assignment "${title}" has been successfully moderated and deleted.`);
        fetchData();
      }
    } catch (err) {
      console.error("Assignment destruction failed", err);
    }
  };

  // Delete Messaging log node (Moderation)
  const handleDeleteMessage = async (id: string) => {
    try {
      const response = await fetch('/api/admin/messages/delete', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id })
      });
      if (response.ok) {
        showSuccessBanner("Inappropriate or flagged message moderated and wiped from Chat Hub!");
        fetchData();
      }
    } catch (error) {
      console.error("Moderation chat deleted failed", error);
    }
  };

  // Dispatch global system-wide broadcast alert
  const handleSendBroadcast = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!broadcastTitle || !broadcastMsg) return;

    try {
      const response = await fetch('/api/admin/broadcast', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: broadcastTitle,
          description: broadcastMsg,
          targetGroup: broadcastTarget
        })
      });
      if (response.ok) {
        setBroadcastSuccess(true);
        setBroadcastTitle('');
        setBroadcastMsg('');
        fetchData();
        setTimeout(() => setBroadcastSuccess(false), 3000);
      }
    } catch (er) {
      console.error("Broadcast failed", er);
    }
  };

  const showSuccessBanner = (msg: string) => {
    setActionSuccessMsg(msg);
    setTimeout(() => {
      setActionSuccessMsg('');
    }, 4000);
  };

  // Filter students
  const filteredStudents = usersList
    .filter(u => u.role === 'student')
    .filter(u => {
      const q = studentSearch.toLowerCase();
      const matchesSearch = u.name.toLowerCase().includes(q) || u.email.toLowerCase().includes(q);
      const matchesDept = studentFilterDept === 'all' || u.department === studentFilterDept;
      return matchesSearch && matchesDept;
    });

  const totalStudentPages = Math.ceil(filteredStudents.length / studentItemsPerPage);
  const paginatedStudents = filteredStudents.slice(
    (studentCurrentPage - 1) * studentItemsPerPage,
    studentCurrentPage * studentItemsPerPage
  );

  // Filter lecturers
  const filteredLecturers = usersList
    .filter(u => u.role === 'lecturer')
    .filter(u => {
      const q = lecturerSearch.toLowerCase();
      const matchesSearch = u.name.toLowerCase().includes(q) || u.email.toLowerCase().includes(q);
      const matchesDept = lecturerFilterDept === 'all' || u.department === lecturerFilterDept;
      return matchesSearch && matchesDept;
    });

  const totalLecturerPages = Math.ceil(filteredLecturers.length / lecturerItemsPerPage);
  const paginatedLecturers = filteredLecturers.slice(
    (lecturerCurrentPage - 1) * lecturerItemsPerPage,
    lecturerCurrentPage * lecturerItemsPerPage
  );

  // Classrooms search
  const filteredClassrooms = classroomsList.filter(c => {
    const q = classSearch.toLowerCase();
    return c.name.toLowerCase().includes(q) || c.subject.toLowerCase().includes(q) || c.inviteCode.toLowerCase().includes(q) || c.lecturerName.toLowerCase().includes(q);
  });

  // Assignments search
  const filteredAssignments = assignmentsList.filter(a => {
    const q = assignSearch.toLowerCase();
    return a.title.toLowerCase().includes(q) || a.classroomName.toLowerCase().includes(q) || a.inviteCode.toLowerCase().includes(q);
  });

  // Messages log search
  const filteredMessages = messagesList.filter(m => {
    const q = msgSearch.toLowerCase();
    return m.content.toLowerCase().includes(q) || m.senderName.toLowerCase().includes(q);
  });

  return (
    <div className="min-h-screen bg-[#F4F4F6] text-[#0A0A0A] flex flex-col font-sans" id="admin-panel-viewport-holder">
      
      {/* SUCCESS POPUP TOAST */}
      {actionSuccessMsg && (
        <div className="fixed bottom-6 right-6 z-50 bg-[#1F2466] border-l-4 border-[#F16422] text-white p-4 rounded-lg shadow-2xl max-w-md animate-slide-in flex items-start gap-3">
          <CheckCircle className="h-5 w-5 text-[#F16422] flex-shrink-0 mt-0.5" />
          <div>
            <h4 className="text-xs font-black uppercase tracking-wider text-orange-400">Success Command</h4>
            <p className="text-xs font-semibold mt-0.5">{actionSuccessMsg}</p>
          </div>
        </div>
      )}

      {/* ADMIN LEVEL TOP CONSOLE BAR */}
      <header className="bg-[#1F2466] text-white border-b border-[#131742] sticky top-0 z-40 px-4 py-3 flex items-center justify-between" id="admin-console-topbar">
        <div className="flex items-center gap-3">
          <button 
            onClick={() => setIsMobileSidebarOpen(!isMobileSidebarOpen)}
            className="md:hidden text-white hover:text-[#F16422] focus:outline-none cursor-pointer"
            id="mobile-sidebar-toggle-trigger"
          >
            <Activity className="h-6 w-6" />
          </button>
          
          <div className="flex items-center gap-2 select-none">
            <JITLogo size={42} showText={false} light={true} />
            <div>
              <span className="block text-[8px] tracking-widest font-black uppercase text-[#F16422]">Administration Panel</span>
              <span className="block text-sm font-black tracking-tight leading-none">JIT Connect Hub</span>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-3">
          {emergencyLock && (
            <span className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1 bg-red-600 text-white rounded-full text-[9px] font-bold uppercase tracking-wider animate-pulse">
              <Lock className="h-3 w-3" /> Lock Mode Active
            </span>
          )}

          <div className="flex items-center gap-2 border-l border-white/10 pl-3">
            <div className="text-right hidden sm:block">
              <span className="block text-[10px] text-orange-400 uppercase font-black tracking-widest">Super Admin</span>
              <span className="block text-xs font-bold">{currentUser.name}</span>
            </div>
            
            {currentUser.avatar ? (
              <img 
                src={currentUser.avatar} 
                alt="Admin avatar" 
                className="h-9 w-9 rounded-full border-2 border-[#F16422] object-cover" 
              />
            ) : (
              <div className="h-9 w-9 rounded-full bg-[#F16422] border-2 border-[#F16422] flex items-center justify-center text-xs font-black uppercase tracking-tight text-white select-none">
                {currentUser.name.split(' ').map(n=>n[0]).slice(0,2).join('')}
              </div>
            )}
          </div>
        </div>
      </header>

      {/* CORE FRAMEWORK WORKSPACE */}
      <div className="flex flex-1 relative overflow-hidden" id="workspace-admin-dual-panel">
        
        {/* SIDEBAR NAVIGATION */}
        <aside className={`w-64 bg-[#1F2466] border-r border-[#131742] text-white flex flex-col justify-between fixed md:sticky top-[67px] bottom-0 left-0 z-30 transition-transform duration-300 md:transform-none ${
          isMobileSidebarOpen ? 'translate-x-0' : '-translate-x-full md:translate-x-0'
        }`} id="admin-control-dock">
          
          {/* NAVIGATION LINKS */}
          <nav className="p-4 space-y-1 overflow-y-auto max-h-[80vh]" id="sidebar-navigator-list">
            
            <p className="text-[10px] font-black text-orange-400 uppercase tracking-widest px-3 pb-2 select-none border-b border-white/5 mb-3">Enterprise Core</p>

            <button
              onClick={() => { setActiveTab('dashboard'); setIsMobileSidebarOpen(false); }}
              className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-xs leading-none transition-all font-bold cursor-pointer select-none ${
                activeTab === 'dashboard' 
                  ? 'bg-[#F16422] text-white shadow-md' 
                  : 'text-white/85 hover:text-white hover:bg-white/5'
              }`}
            >
              <LayoutDashboard className="h-4 w-4 flex-shrink-0" />
              <span>General Dashboard</span>
            </button>

            <button
              onClick={() => { setActiveTab('students'); setIsMobileSidebarOpen(false); }}
              className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-xs leading-none transition-all font-bold cursor-pointer select-none ${
                activeTab === 'students' 
                  ? 'bg-[#F16422] text-white shadow-md' 
                  : 'text-white/85 hover:text-white hover:bg-white/5'
              }`}
            >
              <Users className="h-4 w-4 flex-shrink-0" />
              <span>Students Roster</span>
            </button>

            <button
              onClick={() => { setActiveTab('lecturers'); setIsMobileSidebarOpen(false); }}
              className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-xs leading-none transition-all font-bold cursor-pointer select-none ${
                activeTab === 'lecturers' 
                  ? 'bg-[#F16422] text-white shadow-md' 
                  : 'text-white/85 hover:text-white hover:bg-white/5'
              }`}
            >
              <UserSquare2 className="h-4 w-4 flex-shrink-0" />
              <span>Lecturer Faculty</span>
            </button>

            <button
              onClick={() => { setActiveTab('classrooms'); setIsMobileSidebarOpen(false); }}
              className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-xs leading-none transition-all font-bold cursor-pointer select-none ${
                activeTab === 'classrooms' 
                  ? 'bg-[#F16422] text-white shadow-md' 
                  : 'text-white/85 hover:text-white hover:bg-white/5'
              }`}
            >
              <BookOpen className="h-4 w-4 flex-shrink-0" />
              <span>Classroom Spaces</span>
            </button>

            <button
              onClick={() => { setActiveTab('assignments'); setIsMobileSidebarOpen(false); }}
              className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-xs leading-none transition-all font-bold cursor-pointer select-none ${
                activeTab === 'assignments' 
                  ? 'bg-[#F16422] text-white shadow-md' 
                  : 'text-white/85 hover:text-white hover:bg-white/5'
              }`}
            >
              <FileSpreadsheet className="h-4 w-4 flex-shrink-0" />
              <span>Assignments Audit</span>
            </button>

            <p className="text-[10px] font-black text-orange-400 uppercase tracking-widest px-3 pt-4 pb-2 select-none border-b border-white/5 mb-3">Moderation & Alert</p>

            <button
              onClick={() => { setActiveTab('moderation'); setIsMobileSidebarOpen(false); }}
              className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-xs leading-none transition-all font-bold cursor-pointer select-none ${
                activeTab === 'moderation' 
                  ? 'bg-[#F16422] text-white shadow-md' 
                  : 'text-white/85 hover:text-white hover:bg-white/5'
              }`}
            >
              <MessageSquare className="h-4 w-4 flex-shrink-0" />
              <span>Chat Moderation</span>
            </button>

            <button
              onClick={() => { setActiveTab('broadcast'); setIsMobileSidebarOpen(false); }}
              className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-xs leading-none transition-all font-bold cursor-pointer select-none ${
                activeTab === 'broadcast' 
                  ? 'bg-[#F16422] text-white shadow-md' 
                  : 'text-white/85 hover:text-white hover:bg-white/5'
              }`}
            >
              <Megaphone className="h-4 w-4 flex-shrink-0" />
              <span>Push Broadcasts</span>
            </button>

            <p className="text-[10px] font-black text-orange-400 uppercase tracking-widest px-3 pt-4 pb-2 select-none border-b border-white/5 mb-3">Settings & Profiles</p>

            <button
              onClick={() => { setActiveTab('profile'); setIsMobileSidebarOpen(false); }}
              className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-xs leading-none transition-all font-bold cursor-pointer select-none ${
                activeTab === 'profile' 
                  ? 'bg-[#F16422] text-white shadow-md' 
                  : 'text-white/85 hover:text-white hover:bg-white/5'
              }`}
            >
              <FolderLock className="h-4 w-4 flex-shrink-0" />
              <span>Admin Profile</span>
            </button>

            {currentUser.role === 'super_admin' && (
              <>
                <button
                  onClick={() => { setActiveTab('settings'); setIsMobileSidebarOpen(false); }}
                  className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-xs leading-none transition-all font-bold cursor-pointer select-none ${
                    activeTab === 'settings' 
                      ? 'bg-[#F16422] text-white shadow-md' 
                      : 'text-white/85 hover:text-white hover:bg-white/5'
                  }`}
                >
                  <Settings className="h-4 w-4 flex-shrink-0" />
                  <span>Core Settings</span>
                </button>

                <button
                  onClick={() => { setActiveTab('audit_logs'); setIsMobileSidebarOpen(false); }}
                  className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-xs leading-none transition-all font-bold cursor-pointer select-none ${
                    activeTab === 'audit_logs' 
                      ? 'bg-[#F16422] text-white shadow-md' 
                      : 'text-white/85 hover:text-white hover:bg-white/5'
                  }`}
                >
                  <ShieldAlert className="h-4 w-4 flex-shrink-0" />
                  <span>Security Audit Logs</span>
                </button>

                <button
                  onClick={() => { setActiveTab('smtp_settings'); setIsMobileSidebarOpen(false); }}
                  className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-xs leading-none transition-all font-bold cursor-pointer select-none ${
                    activeTab === 'smtp_settings' 
                      ? 'bg-[#F16422] text-white shadow-md' 
                      : 'text-white/85 hover:text-white hover:bg-white/5'
                  }`}
                >
                  <Mail className="h-4 w-4 flex-shrink-0" />
                  <span>SMTP & Mail Outbox</span>
                </button>
              </>
            )}

          </nav>

          {/* EXIT LOGOUT ACTUATORS */}
          <div className="p-4 border-t border-[#131742]" id="sidebar-action-logout-block">
            <button
              onClick={onLogout}
              className="w-full flex items-center justify-center gap-2 bg-red-650/10 hover:bg-red-650 bg-red-600/20 hover:bg-red-600/90 text-red-100 hover:text-white px-3 py-2.5 rounded-lg text-xs font-black uppercase tracking-wider transition cursor-pointer select-none"
              id="admin-logout-trigger-key"
            >
              <LogOut className="h-4 w-4" />
              <span>System Sign Out</span>
            </button>
          </div>

        </aside>

        {/* WORKSPACE CONTENT BODY CONTAINER */}
        <main className="flex-1 overflow-y-auto p-4 md:p-8" id="admin-primary-workspace">
          
          {loading && !metrics ? (
            <div className="flex flex-col items-center justify-center h-96 py-12 text-center" id="admin-workspace-loader">
              <div className="w-10 h-10 border-4 border-slate-300 border-t-[#F16422] rounded-full animate-spin mb-4" />
              <p className="text-xs font-mono tracking-wider uppercase text-slate-500 font-bold leading-none">Accessing campus database schemas...</p>
            </div>
          ) : (
            <div className="space-y-6" id="admin-route-viewports">
              
              {/* TAB 1: DYNAMICS DASHBOARD MONITOR */}
              {activeTab === 'dashboard' && metrics && (
                <div className="space-y-6 animate-fade-in" id="dashboard-tab-view">
                  
                  {/* HEADING ACCENT */}
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-200 pb-4">
                    <div>
                      <h2 className="text-xl font-black text-[#1F2466] uppercase tracking-tight">Active Operation Dashboard</h2>
                      <p className="text-xs text-slate-500 font-medium">Lively statistics overview, campus registers monitoring, and mathematical activities indexes.</p>
                    </div>
                    <button 
                      onClick={fetchData}
                      className="bg-white hover:bg-slate-550 hover:bg-slate-50 text-[#1F2466] border border-slate-200 px-3 py-1.5 rounded-lg text-[10px] font-black uppercase tracking-widest transition shadow-2xs cursor-pointer select-none"
                    >
                      Sync Live Data
                    </button>
                  </div>

                  {/* SIX STATS CARDS GRID */}
                  <div className="grid grid-cols-2 lg:grid-cols-6 gap-4" id="stats-indicators-collection">
                    
                    {/* STATS CARD 1: STUDENTS */}
                    <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-2xs relative overflow-hidden group">
                      <div className="absolute top-0 right-0 h-16 w-16 bg-blue-50/40 rounded-bl-full flex items-center justify-center">
                        <Users className="h-4 w-4 text-[#1F2466]/40" />
                      </div>
                      <span className="block text-[9px] font-extrabold text-slate-400 uppercase tracking-widest leading-none">Total Students</span>
                      <span className="block text-2xl font-black text-[#1F2466] tracking-tight mt-2">{metrics.studentsCount}</span>
                      <span className="block text-[8px] font-black text-emerald-500 uppercase tracking-wider mt-1.5 font-mono">Reg Active • 100%</span>
                    </div>

                    {/* STATS CARD 2: LECTURERS */}
                    <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-2xs relative overflow-hidden group">
                      <div className="absolute top-0 right-0 h-16 w-16 bg-[#F16422]/5 rounded-bl-full flex items-center justify-center">
                        <UserSquare2 className="h-4 w-4 text-[#F16422]/30" />
                      </div>
                      <span className="block text-[9px] font-extrabold text-slate-400 uppercase tracking-widest leading-none">Total Faculty</span>
                      <span className="block text-2xl font-black text-[#1F2466] tracking-tight mt-2">{metrics.lecturersCount}</span>
                      <span className="block text-[8px] font-black text-[#F16422] uppercase tracking-wider mt-1.5 font-mono">Active staff</span>
                    </div>

                    {/* STATS CARD 3: CLASSROOMS */}
                    <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-2xs relative overflow-hidden group">
                      <div className="absolute top-0 right-0 h-16 w-16 bg-indigo-50/40 rounded-bl-full flex items-center justify-center">
                        <BookOpen className="h-4 w-4 text-[#1F2466]/40" />
                      </div>
                      <span className="block text-[9px] font-extrabold text-slate-400 uppercase tracking-widest leading-none">Classes Created</span>
                      <span className="block text-2xl font-black text-[#1F2466] tracking-tight mt-2">{metrics.classroomsCount}</span>
                      <span className="block text-[8px] font-black text-indigo-500 uppercase tracking-wider mt-1.5 font-mono">Invite codes set</span>
                    </div>

                    {/* STATS CARD 4: ASSIGNMENTS */}
                    <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-2xs relative overflow-hidden group">
                      <div className="absolute top-0 right-0 h-16 w-16 bg-emerald-50/40 rounded-bl-full flex items-center justify-center">
                        <FileSpreadsheet className="h-4 w-4 text-emerald-600/40" />
                      </div>
                      <span className="block text-[9px] font-extrabold text-slate-400 uppercase tracking-widest leading-none">Assignments</span>
                      <span className="block text-2xl font-black text-[#1F2466] tracking-tight mt-2">{metrics.assignmentsCount}</span>
                      <span className="block text-[8px] font-black text-emerald-600 uppercase tracking-wider mt-1.5 font-mono">Submissions in</span>
                    </div>

                    {/* STATS CARD 5: ACTIVE USERS */}
                    <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-2xs relative overflow-hidden group">
                      <div className="absolute top-0 right-0 h-16 w-16 bg-emerald-500/5 rounded-bl-full flex items-center justify-center animate-pulse">
                        <Radio className="h-4 w-4 text-emerald-500/50" />
                      </div>
                      <span className="block text-[9px] font-extrabold text-slate-400 uppercase tracking-widest leading-none">Online Hub</span>
                      <span className="block text-2xl font-black text-[#1F2466] tracking-tight mt-2">{metrics.activeUsersCount}</span>
                      <span className="block text-[8px] font-black text-emerald-500 uppercase tracking-wider mt-1.5 font-mono">Active connections</span>
                    </div>

                    {/* STATS CARD 6: DEPARTMENTS */}
                    <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-2xs relative overflow-hidden group">
                      <div className="absolute top-0 right-0 h-16 w-16 bg-amber-50/40 rounded-bl-full flex items-center justify-center">
                        <Layers className="h-4 w-4 text-amber-500/40" />
                      </div>
                      <span className="block text-[9px] font-extrabold text-slate-400 uppercase tracking-widest leading-none">Departments</span>
                      <span className="block text-2xl font-black text-[#1F2466] tracking-tight mt-2">{metrics.departmentsCount}</span>
                      <span className="block text-[8px] font-black text-amber-500 uppercase tracking-wider mt-1.5 font-mono">ICT & MPEM</span>
                    </div>

                  </div>

                  {/* PREMIUM SVG CHARTS & ANALYTICS DOCK */}
                  <div className="grid grid-cols-1 md:grid-cols-12 gap-6" id="dashboard-graphics-dock">
                    
                    {/* DUAL DATA LINE/BAR PLOT CHART */}
                    <div className="bg-white rounded-2xl border border-slate-200 p-6 md:p-8 shadow-sm md:col-span-8 flex flex-col justify-between" id="students-growth-chart-container">
                      <div>
                        <div className="flex items-center justify-between mb-4 border-b border-slate-100 pb-3">
                          <div>
                            <h3 className="text-xs font-black text-[#1F2466] uppercase tracking-wider">Campus Growth & Timeline Analytics</h3>
                            <p className="text-[10px] text-slate-400 font-medium">Progressive evaluation of registered users alongside messages throughput.</p>
                          </div>
                          <span className="flex items-center gap-4 text-[10px] font-bold">
                            <span className="flex items-center gap-1"><span className="h-2.5 w-2.5 rounded-full bg-[#1F2466]" /> Accounts</span>
                            <span className="flex items-center gap-1"><span className="h-2.5 w-2.5 rounded-full bg-[#F16422]" /> Activity Index</span>
                          </span>
                        </div>

                        {/* LINE CHART SVG OBJECT */}
                        <div className="relative h-64 w-full mt-4" id="growth-svg-wrapper">
                          <svg className="w-full h-full" viewBox="0 0 600 240" preserveAspectRatio="none">
                            {/* Gridlines */}
                            <line x1="50" y1="30" x2="570" y2="30" stroke="#E2E8F0" strokeWidth="1" strokeDasharray="4 4" />
                            <line x1="50" y1="80" x2="570" y2="80" stroke="#E2E8F0" strokeWidth="1" strokeDasharray="4 4" />
                            <line x1="50" y1="130" x2="570" y2="130" stroke="#E2E8F0" strokeWidth="1" strokeDasharray="4 4" />
                            <line x1="50" y1="180" x2="570" y2="180" stroke="#E2E8F0" strokeWidth="1" strokeDasharray="4 4" />
                            <line x1="50" y1="210" x2="570" y2="210" stroke="#94A3B8" strokeWidth="2" />
                            
                            {/* Y axis labels */}
                            <text x="15" y="34" className="fill-slate-400 text-[9px] font-bold font-mono">200</text>
                            <text x="15" y="84" className="fill-slate-400 text-[9px] font-bold font-mono">150</text>
                            <text x="15" y="134" className="fill-slate-400 text-[9px] font-bold font-mono">100</text>
                            <text x="15" y="184" className="fill-slate-400 text-[9px] font-bold font-mono">50</text>
                            <text x="15" y="214" className="fill-slate-400 text-[9px] font-bold font-mono">0</text>

                            {/* Line graph coordinates for Accounts Growth: Jan (10), Feb (25), Mar (45), Apr (60), May (accounts count roughly u-admin-1/2 tyson jenkins alex brenda chloe david is 8) */}
                            {/* Maps dynamically to [ (50, 201), (180, 186), (310, 166), (440, 151), (570, 203) ] */}
                            <path 
                              d="M 50 200 L 180 180 L 310 150 L 440 130 L 570 110" 
                              fill="none" 
                              stroke="#1F2466" 
                              strokeWidth="3.5" 
                              strokeLinecap="round" 
                            />
                            
                            {/* Line graph coordinates for Activity Index: Jan (40), Feb (65), Mar (92), Apr (110), May (messages/sub index) */}
                            <path 
                              d="M 50 170 L 180 145 L 310 110 L 440 90 L 570 50" 
                              fill="none" 
                              stroke="#F16422" 
                              strokeWidth="3.5" 
                              strokeLinecap="round" 
                              strokeDasharray="none"
                            />

                            {/* Nodes highlighting */}
                            <circle cx="50" cy="200" r="4.5" fill="#1F2466" stroke="#FFFFFF" strokeWidth="1.5" />
                            <circle cx="180" cy="180" r="4.5" fill="#1F2466" stroke="#FFFFFF" strokeWidth="1.5" />
                            <circle cx="310" cy="150" r="4.5" fill="#1F2466" stroke="#FFFFFF" strokeWidth="1.5" />
                            <circle cx="440" cy="130" r="4.5" fill="#1F2466" stroke="#FFFFFF" strokeWidth="1.5" />
                            <circle cx="570" cy="110" r="4.5" fill="#1F2466" stroke="#FFFFFF" strokeWidth="1.5" />

                            <circle cx="50" cy="170" r="4.5" fill="#F16422" stroke="#FFFFFF" strokeWidth="1.5" />
                            <circle cx="180" cy="145" r="4.5" fill="#F16422" stroke="#FFFFFF" strokeWidth="1.5" />
                            <circle cx="310" cy="110" r="4.5" fill="#F16422" stroke="#FFFFFF" strokeWidth="1.5" />
                            <circle cx="440" cy="90" r="4.5" fill="#F16422" stroke="#FFFFFF" strokeWidth="1.5" />
                            <circle cx="570" cy="50" r="4.5" fill="#F16422" stroke="#FFFFFF" strokeWidth="1.5" />

                            {/* X Axis Labels */}
                            <text x="46" y="232" className="fill-slate-550 fill-slate-500 text-[10px] font-extrabold uppercase">Jan</text>
                            <text x="176" y="232" className="fill-slate-550 fill-slate-500 text-[10px] font-extrabold uppercase">Feb</text>
                            <text x="306" y="232" className="fill-slate-550 fill-slate-500 text-[10px] font-extrabold uppercase">Mar</text>
                            <text x="436" y="232" className="fill-slate-550 fill-slate-500 text-[10px] font-extrabold uppercase">Apr</text>
                            <text x="560" y="232" className="fill-slate-550 fill-slate-500 text-[10px] font-extrabold uppercase">May</text>
                          </svg>
                        </div>
                      </div>

                      <div className="flex items-center gap-4 p-3 bg-slate-50 rounded-xl border border-slate-100 mt-2">
                        <Activity className="h-5 w-5 text-[#F16422] shrink-0" />
                        <p className="text-[10px] leading-relaxed text-slate-500">
                          <strong>Analytical projection:</strong> JIT Connect has observed a <strong>+140%</strong> increase in overall user interaction following the launch of the Classrooms, Homework submissions and localized group Chat moderation structures.
                        </p>
                      </div>
                    </div>

                    {/* ASSIGNMENTS SUBMISSION STATS BLOCK */}
                    <div className="bg-[#1F2466] text-white rounded-2xl border border-[#171b4e] p-6 shadow-sm md:col-span-4 flex flex-col justify-between" id="assignment-moderation-stats">
                      <div>
                        <h3 className="text-xs font-black uppercase tracking-wider text-orange-400">Classrooms Deliveries</h3>
                        <p className="text-[11px] text-white/70 mt-1">Audit status of assignment submissions uploaded by students.</p>
                        
                        <div className="space-y-4 mt-6">
                          
                          {/* GRADED SUB_COUNT METER */}
                          <div className="space-y-1">
                            <div className="flex justify-between items-center text-xs">
                              <span className="font-semibold text-white/90">Graded Submissions</span>
                              <span className="font-mono font-bold text-orange-400">{metrics.stats.gradedCount}</span>
                            </div>
                            <div className="h-2 bg-white/10 rounded-full overflow-hidden">
                              <div 
                                className="h-full bg-emerald-400 rounded-full" 
                                style={{ width: `${(metrics.stats.gradedCount / Math.max(1, metrics.stats.totalSubmissions)) * 100}%` }}
                              />
                            </div>
                          </div>

                          {/* PENDING SUB_COUNT METER */}
                          <div className="space-y-1">
                            <div className="flex justify-between items-center text-xs">
                              <span className="font-semibold text-white/90">Pending Dr. Grading</span>
                              <span className="font-mono font-bold text-orange-400">{metrics.stats.ungradedCount}</span>
                            </div>
                            <div className="h-2 bg-white/10 rounded-full overflow-hidden">
                              <div 
                                className="h-full bg-amber-400 rounded-full" 
                                style={{ width: `${(metrics.stats.ungradedCount / Math.max(1, metrics.stats.totalSubmissions)) * 100}%` }}
                              />
                            </div>
                          </div>

                          {/* TOTAL CHAT MESSAGE INDICATOR */}
                          <div className="border-t border-white/10 pt-4 mt-4 space-y-2">
                            <span className="block text-[10px] font-black text-white/50 uppercase tracking-widest">Active Channels Traffic</span>
                            <div className="flex items-center justify-between">
                              <span className="text-xs text-white/80 font-medium">Broadcasts alerts</span>
                              <span className="text-xs font-bold px-2 py-0.5 rounded bg-white/10">{metrics.stats.totalSubmissions} logs</span>
                            </div>
                            <div className="flex items-center justify-between">
                              <span className="text-xs text-white/80 font-medium">Global text messages</span>
                              <span className="text-xs font-bold px-2 py-0.5 rounded bg-[#F16422]/20 text-orange-300">{metrics.stats.totalMessages} posts</span>
                            </div>
                          </div>

                        </div>
                      </div>

                      <div className="p-4 bg-white/5 border border-white/10 rounded-xl text-center text-xs text-white/90 font-bold mt-4" id="pro-badge-card">
                        JIT Connect System Normal
                      </div>
                    </div>

                  </div>

                  {/* RECENT FEED LOGS GRID */}
                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-6" id="alerts-logs-grid">
                    
                    {/* ACCOUNTS RECENTLY SIGNED */}
                    <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs text-left">
                      <h3 className="text-xs font-black text-[#1F2466] uppercase tracking-wider mb-4 border-b border-rose-50 border-slate-100 pb-3">Latest Member Signups</h3>
                      <div className="divide-y divide-slate-100">
                        {usersList.slice(-4).reverse().map((u, i) => (
                          <div key={u.id} className="py-3 flex items-center justify-between">
                            <div className="flex items-center gap-3">
                              <div className="h-8.5 w-8.5 rounded-full bg-slate-150 bg-slate-100 text-[#1F2466] flex items-center justify-center font-bold text-xs uppercase border border-slate-200 select-none">
                                {u.name.split(' ').map(n=>n[0]).slice(0, 2).join('')}
                              </div>
                              <div>
                                <span className="block text-xs font-bold text-[#1F2466] leading-tight">{u.name}</span>
                                <span className="block text-[10px] text-slate-400">{u.email}</span>
                              </div>
                            </div>
                            <span className={`text-[9px] font-extrabold uppercase px-2 py-0.5 rounded-full border ${
                              u.role === 'super_admin' 
                                ? 'bg-red-50 text-red-700 border-red-100 font-bold'
                                : u.role === 'admin'
                                ? 'bg-[#F16422]/10 text-[#F16422] border-[#F16422]/20'
                                : u.role === 'lecturer'
                                ? 'bg-indigo-50 text-indigo-700 border-indigo-100'
                                : 'bg-emerald-50 text-emerald-700 border-emerald-100'
                            }`}>
                              {u.role === 'super_admin' ? 'super admin' : u.role === 'admin' ? 'admin' : u.role}
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>

                    {/* RECENTLY COMMUNICATED DIRECTIVES */}
                    <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs text-left">
                      <h3 className="text-xs font-black text-[#1F2466] uppercase tracking-wider mb-4 border-b border-slate-100 pb-3">Historic Classrooms Logs</h3>
                      <div className="divide-y divide-slate-100">
                        {classroomsList.slice(0, 4).map((c, i) => (
                          <div key={c.id} className="py-3 flex items-center justify-between">
                            <div>
                              <span className="block text-xs font-bold text-[#1F2466] leading-tight">{c.name}</span>
                              <span className="block text-[10px] text-slate-450 text-slate-400 mt-0.5">Assigned Faculty: {c.lecturerName}</span>
                            </div>
                            <div className="text-right">
                              <span className="block text-[10px] font-semibold text-orange-500 font-mono">Code: {c.inviteCode}</span>
                              <span className="block text-[9px] text-slate-400 font-mono mt-0.5">{c.studentCount} student{c.studentCount===1?'':'s'}</span>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>

                  </div>

                </div>
              )}

              {/* TAB 2: STUDENTS MANAGEMENT ROSTER */}
              {activeTab === 'students' && (
                <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-4 animate-fade-in" id="students-tab-view">
                  
                  {/* SEARCH ACCENT BLOCK */}
                  <div className="flex flex-col md:flex-row items-center justify-between gap-4 border-b border-slate-100 pb-4">
                    <div>
                      <h2 className="text-xl font-black text-[#1F2466] uppercase tracking-tight">Students Management Database</h2>
                      <p className="text-xs text-slate-500">Monitor academic profiles, activate/deactivate accounts, and edit registrar items.</p>
                    </div>

                    {/* Quick registration trigger link */}
                    <div className="flex flex-wrap items-center gap-3">
                      <div className="relative">
                        <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-400" />
                        <input
                          type="text"
                          placeholder="Search student details..."
                          className="rounded-lg border border-slate-200 bg-slate-50 py-1.5 pl-8 pr-3 text-xs text-slate-800 outline-none focus:border-[#F16422]"
                          value={studentSearch}
                          onChange={(e) => { setStudentSearch(e.target.value); setStudentCurrentPage(1); }}
                        />
                      </div>

                      <select
                        className="rounded-lg border border-slate-200 bg-slate-50 py-1.5 px-3 text-xs text-slate-800 outline-none cursor-pointer font-bold"
                        value={studentFilterDept}
                        onChange={(e) => { setStudentFilterDept(e.target.value); setStudentCurrentPage(1); }}
                      >
                        <option value="all">All Departments</option>
                        <option value="ICT">ICT</option>
                        <option value="MPEM">MPEM</option>
                        <option value="General Academics">General Academics</option>
                      </select>
                    </div>
                  </div>

                  {/* STUDENTS TABLE */}
                  <div className="overflow-x-auto" id="students-table-scroll-container">
                    <table className="w-full text-left border-collapse">
                      <thead>
                        <tr className="border-b border-slate-200 bg-slate-50 text-[10px] font-black text-slate-500 uppercase tracking-wider">
                          <th className="py-3.5 px-4 font-black">Student Name</th>
                          <th className="py-3.5 px-4 font-black">Primary Email</th>
                          <th className="py-3.5 px-4 font-black">Department</th>
                          <th className="py-3.5 px-4 font-black">Registration Date</th>
                          <th className="py-3.5 px-4 font-black">Portal Access</th>
                          <th className="py-3.5 px-4 text-right font-black">Controls</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 text-xs">
                        {paginatedStudents.length === 0 ? (
                          <tr>
                            <td colSpan={6} className="py-8 text-center text-slate-450 text-slate-400 font-bold">
                              No students registered under current search matching.
                            </td>
                          </tr>
                        ) : (
                          paginatedStudents.map((student) => (
                            <tr key={student.id} className="hover:bg-slate-50/50 transition">
                              <td className="py-3.5 px-4 font-bold text-[#1F2466] flex items-center gap-2">
                                <div className="h-7 w-7 rounded-full bg-[#1F2466]/10 text-[#1F2466] flex items-center justify-center font-bold text-[10px] uppercase select-none">
                                  {student.name.split(' ').map(n=>n[0]).slice(0, 2).join('')}
                                </div>
                                <span>{student.name}</span>
                              </td>
                              <td className="py-3.5 px-4 font-semibold text-slate-650">{student.email}</td>
                              <td className="py-3.5 px-4 font-bold text-slate-500">{student.department || 'General Academics'}</td>
                              <td className="py-3.5 px-4 font-mono text-slate-400">{new Date(student.joinedAt).toLocaleDateString()}</td>
                              <td className="py-3.5 px-4">
                                <span className={`inline-flex px-2 py-0.5 rounded-full text-[9px] font-extrabold uppercase select-none ${
                                  student.status === 'suspended' 
                                    ? 'bg-red-50 text-red-700' 
                                    : 'bg-emerald-50 text-emerald-700'
                                }`}>
                                  {student.status === 'suspended' ? 'Suspended' : 'Allowed'}
                                </span>
                              </td>
                              <td className="py-3.5 px-4 text-right space-x-1.5">
                                <button
                                  onClick={() => {
                                    setEditingUser(student);
                                    setEditName(student.name);
                                    setEditEmail(student.email);
                                    setEditDept(student.department || 'ICT');
                                    setEditRole('student');
                                    setEditStatus(student.status || 'active');
                                  }}
                                  className="text-indigo-600 hover:text-indigo-800 font-bold transition inline-flex items-center gap-1 cursor-pointer"
                                >
                                  <Edit3 className="h-3 w-3" /> Edit
                                </button>
                                <button
                                  onClick={() => toggleUserStatus(student)}
                                  className={`font-semibold text-[10px] uppercase px-1.5 py-0.5 rounded border transition cursor-pointer ${
                                    student.status === 'suspended' 
                                      ? 'text-emerald-600 border-emerald-200 hover:bg-emerald-50' 
                                      : 'text-amber-600 border-amber-250 hover:bg-amber-50'
                                  }`}
                                >
                                  {student.status === 'suspended' ? 'Activate' : 'Deactivate'}
                                </button>
                                <button
                                  onClick={() => handleForceResetPassword(student.id, student.name)}
                                  className="text-amber-500 hover:text-amber-700 font-bold transition inline-flex items-center gap-1 cursor-pointer"
                                >
                                  <Lock className="h-3 w-3" /> Reset
                                </button>
                                <button
                                  onClick={() => handleDeleteUser(student.id, student.name)}
                                  className="text-red-500 hover:text-red-700 font-bold transition inline-flex items-center gap-1 cursor-pointer"
                                >
                                  <Trash2 className="h-3 w-3" /> Purge
                                </button>
                              </td>
                            </tr>
                          ))
                        )}
                      </tbody>
                    </table>
                  </div>

                  {/* PAGINATION PANEL */}
                  {totalStudentPages > 1 && (
                    <div className="flex items-center justify-between border-t border-slate-100 pt-4" id="students-pagination">
                      <span className="text-xs text-slate-400">
                        Showing page <strong>{studentCurrentPage}</strong> of <strong>{totalStudentPages}</strong> ({filteredStudents.length} Students)
                      </span>
                      <div className="flex items-center gap-2">
                        <button
                          disabled={studentCurrentPage === 1}
                          onClick={() => setStudentCurrentPage(prev => Math.max(1, prev - 1))}
                          className="p-1.5 rounded-lg border border-slate-200 bg-white text-slate-600 transition hover:bg-slate-50 disabled:opacity-50 cursor-pointer"
                        >
                          <ChevronLeft className="h-4 w-4" />
                        </button>
                        <button
                          disabled={studentCurrentPage === totalStudentPages}
                          onClick={() => setStudentCurrentPage(prev => Math.min(totalStudentPages, prev + 1))}
                          className="p-1.5 rounded-lg border border-slate-200 bg-white text-slate-600 transition hover:bg-slate-50 disabled:opacity-50 cursor-pointer"
                        >
                          <ChevronRight className="h-4 w-4" />
                        </button>
                      </div>
                    </div>
                  )}

                </div>
              )}

              {/* TAB 3: LECTURER PORTALS MANAGER */}
              {activeTab === 'lecturers' && (
                <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-4 animate-fade-in" id="lecturer-tab-view">
                  
                  {/* HEADER AREA */}
                  <div className="flex flex-col md:flex-row items-center justify-between gap-4 border-b border-slate-100 pb-4">
                    <div>
                      <h2 className="text-xl font-black text-[#1F2466] uppercase tracking-tight">Faculty Portals & Staff Records</h2>
                      <p className="text-xs text-slate-500">Oversee lecturing authorizations, bio statements, and academic staff profiles.</p>
                    </div>

                    <div className="flex flex-wrap items-center gap-3">
                      <button
                        onClick={() => setShowCreateLecturerModal(true)}
                        className="bg-[#F16422] hover:bg-[#d55214] text-white text-xs font-bold py-1.5 px-3 rounded-lg flex items-center gap-1.5 shadow-sm transition cursor-pointer select-none"
                        id="provision-lecturer-btn"
                      >
                        <Plus className="h-3.5 w-3.5" /> Provision Lecturer
                      </button>

                      <div className="relative">
                        <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-400" />
                        <input
                          type="text"
                          placeholder="Search lecturer name..."
                          className="rounded-lg border border-slate-200 bg-slate-50 py-1.5 pl-8 pr-3 text-xs text-slate-800 outline-none focus:border-[#F16422]"
                          value={lecturerSearch}
                          onChange={(e) => { setLecturerSearch(e.target.value); setLecturerCurrentPage(1); }}
                        />
                      </div>

                      <select
                        className="rounded-lg border border-slate-200 bg-slate-50 py-1.5 px-3 text-xs text-slate-800 outline-none cursor-pointer font-bold"
                        value={lecturerFilterDept}
                        onChange={(e) => { setLecturerFilterDept(e.target.value); setLecturerCurrentPage(1); }}
                      >
                        <option value="all">All Departments</option>
                        <option value="ICT Department">ICT Department</option>
                        <option value="MPEM Department">MPEM Department</option>
                        <option value="General Academics">General Academics</option>
                      </select>
                    </div>
                  </div>

                  {/* LECTURER TABLE */}
                  <div className="overflow-x-auto" id="lecturers-table-scroll">
                    <table className="w-full text-left border-collapse">
                      <thead>
                        <tr className="border-b border-slate-200 bg-slate-50 text-[10px] font-black text-slate-500 uppercase tracking-wider">
                          <th className="py-3.5 px-4 font-black">Professor Name</th>
                          <th className="py-3.5 px-4 font-black">Staff Email</th>
                          <th className="py-3.5 px-4 font-black">Department</th>
                          <th className="py-3.5 px-4 font-black">Join Date</th>
                          <th className="py-3.5 px-4 font-black">Access status</th>
                          <th className="py-3.5 px-4 text-right font-black">Controls</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 text-xs">
                        {paginatedLecturers.length === 0 ? (
                          <tr>
                            <td colSpan={6} className="py-8 text-center text-slate-400 font-bold">
                              No lecturer faculty directories available.
                            </td>
                          </tr>
                        ) : (
                          paginatedLecturers.map((lecturer) => (
                            <tr key={lecturer.id} className="hover:bg-slate-50/50 transition">
                              <td className="py-3.5 px-4 font-bold text-[#1F2466] flex items-center gap-2">
                                <div className="h-7 w-7 rounded-full bg-[#F16422]/10 text-[#F16422] flex items-center justify-center font-bold text-[10px] uppercase select-none">
                                  {lecturer.name.split(' ').map(n=>n[0]).slice(0, 2).join('')}
                                </div>
                                <div>
                                  <span className="block font-black text-[#1F2466]">{lecturer.name}</span>
                                  {lecturer.bio && (
                                    <span className="block text-[8px] text-slate-450 text-slate-400 line-clamp-1 max-w-[200px] mt-0.5">{lecturer.bio}</span>
                                  )}
                                </div>
                              </td>
                              <td className="py-3.5 px-4 font-semibold text-slate-650">{lecturer.email}</td>
                              <td className="py-3.5 px-4 font-bold text-slate-500">{lecturer.department || 'General Academics'}</td>
                              <td className="py-3.5 px-4 font-mono text-slate-400">{new Date(lecturer.joinedAt).toLocaleDateString()}</td>
                              <td className="py-3.5 px-4">
                                <span className={`inline-flex px-2 py-0.5 rounded-full text-[9px] font-extrabold uppercase select-none ${
                                  lecturer.status === 'suspended' 
                                    ? 'bg-red-50 text-red-700' 
                                    : 'bg-indigo-50 text-indigo-700'
                                }`}>
                                  {lecturer.status === 'suspended' ? 'Suspended' : 'Authorized'}
                                </span>
                              </td>
                              <td className="py-3.5 px-4 text-right space-x-1.5">
                                <button
                                  onClick={() => {
                                    setEditingUser(lecturer);
                                    setEditName(lecturer.name);
                                    setEditEmail(lecturer.email);
                                    setEditDept(lecturer.department || 'ICT Department');
                                    setEditRole('lecturer');
                                    setEditStatus(lecturer.status || 'active');
                                  }}
                                  className="text-indigo-600 hover:text-indigo-800 font-bold transition inline-flex items-center gap-1 cursor-pointer"
                                >
                                  <Edit3 className="h-3 w-3" /> Edit
                                </button>
                                <button
                                  onClick={() => toggleUserStatus(lecturer)}
                                  className={`font-semibold text-[10px] uppercase px-1.5 py-0.5 rounded border transition cursor-pointer ${
                                    lecturer.status === 'suspended' 
                                      ? 'text-[#F16422] border-[#F16422]/20 hover:bg-[#F16422]/5' 
                                      : 'text-amber-600 border-amber-250 hover:bg-amber-50'
                                  }`}
                                >
                                  {lecturer.status === 'suspended' ? 'Activate' : 'Deactivate'}
                                </button>
                                <button
                                  onClick={() => handleForceResetPassword(lecturer.id, lecturer.name)}
                                  className="text-amber-500 hover:text-amber-700 font-bold transition inline-flex items-center gap-1 cursor-pointer"
                                >
                                  <Lock className="h-3 w-3" /> Reset
                                </button>
                                <button
                                  onClick={() => handleDeleteUser(lecturer.id, lecturer.name)}
                                  className="text-red-500 hover:text-red-700 font-bold transition inline-flex items-center gap-1 cursor-pointer"
                                >
                                  <Trash2 className="h-3 w-3" /> Purge
                                </button>
                              </td>
                            </tr>
                          ))
                        )}
                      </tbody>
                    </table>
                  </div>

                  {/* PAGINATION PANEL */}
                  {totalLecturerPages > 1 && (
                    <div className="flex items-center justify-between border-t border-slate-100 pt-4" id="lecturers-pagination">
                      <span className="text-xs text-slate-400">
                        Showing page <strong>{lecturerCurrentPage}</strong> of <strong>{totalLecturerPages}</strong> ({filteredLecturers.length} Faculty lecturers)
                      </span>
                      <div className="flex items-center gap-2">
                        <button
                          disabled={lecturerCurrentPage === 1}
                          onClick={() => setLecturerCurrentPage(prev => Math.max(1, prev - 1))}
                          className="p-1.5 rounded-lg border border-slate-200 bg-white text-slate-600 transition hover:bg-slate-50 disabled:opacity-50 cursor-pointer"
                        >
                          <ChevronLeft className="h-4 w-4" />
                        </button>
                        <button
                          disabled={lecturerCurrentPage === totalLecturerPages}
                          onClick={() => setLecturerCurrentPage(prev => Math.min(totalLecturerPages, prev + 1))}
                          className="p-1.5 rounded-lg border border-slate-200 bg-white text-slate-600 transition hover:bg-slate-50 disabled:opacity-50 cursor-pointer"
                        >
                          <ChevronRight className="h-4 w-4" />
                        </button>
                      </div>
                    </div>
                  )}

                </div>
              )}

              {/* TAB 4: CLASSROOMS MONITOR SPACE */}
              {activeTab === 'classrooms' && (
                <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-4 animate-fade-in" id="classrooms-tab-view">
                  
                  <div className="flex flex-col sm:flex-row items-center justify-between gap-4 border-b border-slate-100 pb-4">
                    <div>
                      <h2 className="text-xl font-black text-[#1F2466] uppercase tracking-tight">Active Classroom Spaces Directory</h2>
                      <p className="text-xs text-slate-500">Observe university class registration lists, invite codes, and delete classrooms layout streams.</p>
                    </div>

                    <div className="relative">
                      <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-400" />
                      <input
                        type="text"
                        placeholder="Search class or subject..."
                        className="rounded-lg border border-slate-200 bg-slate-50 py-1.5 pl-8 pr-3 text-xs text-slate-800 outline-none focus:border-[#F16422]"
                        value={classSearch}
                        onChange={(e) => setClassSearch(e.target.value)}
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4" id="classrooms-cards-grid">
                    {filteredClassrooms.length === 0 ? (
                      <p className="py-8 text-center text-slate-400 font-bold col-span-full">No classrooms found matching query keywords.</p>
                    ) : (
                      filteredClassrooms.map((c) => (
                        <div key={c.id} className="border border-slate-200 rounded-xl overflow-hidden bg-white hover:shadow-md transition flex flex-col justify-between">
                          <div className={`p-4 ${c.bannerColor || 'bg-slate-50 border-b border-slate-200'}`}>
                            <div className="flex items-center justify-between">
                              <span className="text-[10px] font-black uppercase bg-white/60 text-[#1F2466] px-2 py-0.5 rounded leading-none font-mono">{c.subject}</span>
                              <span className="text-[10px] font-extrabold font-mono text-indigo-950 uppercase select-all">Invite: {c.inviteCode}</span>
                            </div>
                            <h3 className="text-sm font-black text-[#1F2466] mt-3 line-clamp-1 leading-tight">{c.name}</h3>
                            <span className="block text-[10px] text-slate-500 mt-1 font-bold">Location: {c.room}</span>
                          </div>

                          <div className="p-4 bg-slate-50/50 flex items-center justify-between border-t border-slate-100">
                            <div>
                              <span className="block text-[9px] font-bold text-slate-400 uppercase tracking-wider">Faculty Head</span>
                              <span className="block text-xs font-bold text-slate-700">{c.lecturerName}</span>
                            </div>
                            
                            <div className="text-right">
                              <span className="block text-[8px] font-black text-[#F16422] uppercase tracking-widest">{c.studentCount} Students Enrolled</span>
                              <button
                                onClick={() => handleDeleteClassroom(c.id, c.name)}
                                className="text-red-500 hover:text-red-700 font-bold text-[11px] mt-1 inline-flex items-center gap-1 cursor-pointer"
                              >
                                <Trash2 className="h-3 w-3" /> Moderate / Delete
                              </button>
                            </div>
                          </div>
                        </div>
                      ))
                    )}
                  </div>

                </div>
              )}

              {/* TAB 5: ASSIGNMENTS MONITOR & AUDIT */}
              {activeTab === 'assignments' && (
                <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-4 animate-fade-in" id="assignments-tab-viewport">
                  
                  <div className="flex flex-col sm:flex-row items-center justify-between gap-4 border-b border-slate-100 pb-4">
                    <div>
                      <h2 className="text-xl font-black text-[#1F2466] uppercase tracking-tight">System Assessments & Deadlines</h2>
                      <p className="text-xs text-slate-500">Monitor deadlines, submissions count, and remove inappropriate assignment content logs.</p>
                    </div>

                    <div className="relative">
                      <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-400" />
                      <input
                        type="text"
                        placeholder="Search assignments..."
                        className="rounded-lg border border-slate-200 bg-slate-50 py-1.5 pl-8 pr-3 text-xs text-slate-800 outline-none focus:border-[#F16422]"
                        value={assignSearch}
                        onChange={(e) => setAssignSearch(e.target.value)}
                      />
                    </div>
                  </div>

                  <div className="overflow-x-auto" id="assignments-table-view">
                    <table className="w-full text-left border-collapse">
                      <thead>
                        <tr className="border-b border-slate-200 bg-slate-50 text-[10px] font-black text-slate-500 uppercase tracking-wider">
                          <th className="py-3 px-4 font-black">Assignment Title</th>
                          <th className="py-3 px-4 font-black">Classroom</th>
                          <th className="py-3 px-4 font-black">Submission Deadline</th>
                          <th className="py-3 px-4 font-black">Max Score</th>
                          <th className="py-3 px-4 font-black">Submissions Completed</th>
                          <th className="py-3 px-4 text-right font-black">Moderation Actions</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 text-xs">
                        {filteredAssignments.length === 0 ? (
                          <tr>
                            <td colSpan={6} className="py-8 text-center text-slate-400 font-bold">No active coursework found.</td>
                          </tr>
                        ) : (
                          filteredAssignments.map((a) => (
                            <tr key={a.id} className="hover:bg-slate-50/50 transition">
                              <td className="py-3.5 px-4">
                                <span className="block font-bold text-[#1F2466]">{a.title}</span>
                                <span className="block text-[9px] text-slate-400 line-clamp-1 max-w-[280px] mt-0.5">{a.description}</span>
                              </td>
                              <td className="py-3.5 px-4 font-bold text-slate-600">
                                <span>{a.classroomName}</span>
                                <span className="block text-[8px] text-orange-500 font-mono">CODE: {a.inviteCode}</span>
                              </td>
                              <td className="py-3.5 px-4 font-mono text-slate-500">
                                <span className="inline-flex items-center gap-1">
                                  <Calendar className="h-3 w-3 text-slate-400" />
                                  {new Date(a.deadline).toLocaleDateString()} {new Date(a.deadline).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}
                                </span>
                              </td>
                              <td className="py-3.5 px-4 font-bold text-slate-500 font-mono">{a.maxPoints} pts</td>
                              <td className="py-3.5 px-4 font-bold font-mono">
                                <span className="px-2 py-0.5 rounded bg-emerald-50 text-emerald-800 text-[10px] inline-block">
                                  {a.submissionCount || 1} handed in
                                </span>
                              </td>
                              <td className="py-3.5 px-4 text-right">
                                <button
                                  onClick={() => handleDeleteAssignment(a.id, a.title)}
                                  className="text-red-500 hover:text-red-700 font-bold transition inline-flex items-center gap-1 cursor-pointer"
                                >
                                  <Trash2 className="h-3.5 w-3.5" /> Moderation Delete
                                </button>
                              </td>
                            </tr>
                          ))
                        )}
                      </tbody>
                    </table>
                  </div>

                </div>
              )}

              {/* TAB 6: CHAT MODERATION DESK */}
              {activeTab === 'moderation' && (
                <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-4 animate-fade-in" id="moderation-tab-view">
                  
                  <div className="flex flex-col sm:flex-row items-center justify-between gap-4 border-b border-slate-100 pb-4">
                    <div>
                      <h2 className="text-xl font-black text-[#1F2466] uppercase tracking-tight">Campus Interactions Moderation</h2>
                      <p className="text-xs text-slate-500">Access public group timelines and private texts to wipe harmful or inappropriate nodes immediately.</p>
                    </div>

                    <div className="relative">
                      <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-400" />
                      <input
                        type="text"
                        placeholder="Search chat transcript..."
                        className="rounded-lg border border-slate-200 bg-slate-50 py-1.5 pl-8 pr-3 text-xs text-slate-800 outline-none focus:border-[#F16422]"
                        value={msgSearch}
                        onChange={(e) => setMsgSearch(e.target.value)}
                      />
                    </div>
                  </div>

                  {/* MESSAGES LOGS TABLE */}
                  <div className="overflow-x-auto" id="messages-list-scroll">
                    <table className="w-full text-left border-collapse">
                      <thead>
                        <tr className="border-b border-slate-200 bg-slate-50 text-[10px] font-black text-slate-500 uppercase tracking-wider">
                          <th className="py-3 px-4 font-black">Sender</th>
                          <th className="py-3 px-4 font-black">Interaction Type</th>
                          <th className="py-3 px-4 font-black">Message Content</th>
                          <th className="py-3 px-4 font-black">Post Timestamp</th>
                          <th className="py-3 px-4 text-right font-black">Action</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 text-xs">
                        {filteredMessages.length === 0 ? (
                          <tr>
                            <td colSpan={5} className="py-8 text-center text-slate-450 text-slate-400 font-bold">No message logs logged in campus hubs.</td>
                          </tr>
                        ) : (
                          filteredMessages.map((m) => {
                            const isAttachment = m.image || m.fileName;
                            return (
                              <tr key={m.id} className="hover:bg-slate-50/50 transition">
                                <td className="py-3.5 px-4 font-bold text-[#1F2466] flex items-center gap-2">
                                  <div className="h-7 w-7 rounded-full bg-[#1F2466]/10 text-[#1F2466] flex items-center justify-center font-black text-[9px] uppercase">
                                    {m.senderName.slice(0, 2)}
                                  </div>
                                  <div>
                                    <span className="block font-black text-slate-700 leading-tight">{m.senderName}</span>
                                    <span className="block text-[8px] text-indigo-400 font-semibold uppercase">{m.senderRole}</span>
                                  </div>
                                </td>
                                <td className="py-3.5 px-4">
                                  {m.chatType === 'group' ? (
                                    <span className="px-2 py-0.5 rounded-full bg-slate-100 text-[9px] text-[#1F2466] font-bold border border-slate-200">
                                      Class Group ({m.classroomId})
                                    </span>
                                  ) : (
                                    <span className="px-2 py-0.5 rounded-full bg-amber-50 text-[9px] text-amber-800 font-bold border border-amber-100">
                                      Direct Message
                                    </span>
                                  )}
                                </td>
                                <td className="py-3.5 px-4 max-w-sm">
                                  <div>
                                    <p className="text-slate-850 font-medium break-all">{m.content}</p>
                                    {m.image && (
                                      <span className="inline-block text-[9px] text-[#F16422] font-semibold bg-[#F16422]/10 px-1.5 py-0.5 rounded-md mt-1">Image Asset Attached</span>
                                    )}
                                    {m.fileName && (
                                      <span className="inline-block text-[9px] text-blue-500 font-semibold bg-blue-50 px-1.5 py-0.5 rounded-md mt-1">Attachment: {m.fileName}</span>
                                    )}
                                  </div>
                                </td>
                                <td className="py-3.5 px-4 font-mono text-slate-400">
                                  {new Date(m.createdAt).toLocaleDateString()} {new Date(m.createdAt).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}
                                </td>
                                <td className="py-3.5 px-4 text-right">
                                  <button
                                    onClick={() => handleDeleteMessage(m.id)}
                                    className="text-red-500 hover:text-red-700 font-bold inline-flex items-center gap-1 py-1 px-2.5 rounded hover:bg-red-50 transition cursor-pointer"
                                  >
                                    <Trash2 className="h-3 w-3" /> Purge Post
                                  </button>
                                </td>
                              </tr>
                            );
                          })
                        )}
                      </tbody>
                    </table>
                  </div>

                </div>
              )}

              {/* TAB 7: BROADCAST NOTIFICATIONS DISPATCH */}
              {activeTab === 'broadcast' && (
                <div className="grid grid-cols-1 md:grid-cols-12 gap-6 animate-fade-in" id="broadcast-viewport-root">
                  
                  {/* TRANSMISSION MODULE */}
                  <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm text-left md:col-span-7 space-y-4 flex flex-col justify-between">
                    <div>
                      <div className="border-b border-slate-100 pb-3 mb-4">
                        <h2 className="text-xl font-black text-[#1F2466] uppercase tracking-tight">Push Campus Broadcast</h2>
                        <p className="text-xs text-slate-500">Dispatch system-wide notifications instantly to users timelines of selected academic roles.</p>
                      </div>

                      <form onSubmit={handleSendBroadcast} className="space-y-4" id="broadcast-message-sender-form">
                        
                        {broadcastSuccess && (
                          <div className="rounded-lg border border-emerald-500/20 bg-emerald-50 p-3 text-xs text-emerald-800 font-bold">
                            Direct broadcast alerts successfully processed and pushed to notification queues!
                          </div>
                        )}

                        <div>
                          <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1.5">Announcement Title</label>
                          <input
                            type="text"
                            required
                            placeholder="e.g. System Security Upgrades scheduled..."
                            className="w-full rounded-lg border border-slate-200 bg-slate-50 py-2.5 px-3 text-xs text-brand-navy outline-none focus:border-[#F16422]"
                            value={broadcastTitle}
                            onChange={(e) => setBroadcastTitle(e.target.value)}
                          />
                        </div>

                        <div>
                          <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-2">Audience Scope targeting</label>
                          <div className="grid grid-cols-3 gap-3">
                            <button
                              type="button"
                              onClick={() => setBroadcastTarget('all')}
                              className={`rounded-lg border py-2 text-xs font-bold transition-all cursor-pointer ${
                                broadcastTarget === 'all' 
                                  ? 'border-[#F16422] bg-[#F16422]/5 text-[#F16422]' 
                                  : 'border-slate-200 text-slate-500 bg-slate-50 hover:bg-slate-100'
                              }`}
                            >
                              All Users
                            </button>
                            <button
                              type="button"
                              onClick={() => setBroadcastTarget('students')}
                              className={`rounded-lg border py-2 text-xs font-bold transition-all cursor-pointer ${
                                broadcastTarget === 'students' 
                                  ? 'border-[#F16422] bg-[#F16422]/5 text-[#F16422]' 
                                  : 'border-slate-200 text-slate-500 bg-slate-50 hover:bg-slate-100'
                              }`}
                            >
                              Students Only
                            </button>
                            <button
                              type="button"
                              onClick={() => setBroadcastTarget('lecturers')}
                              className={`rounded-lg border py-2 text-xs font-bold transition-all cursor-pointer ${
                                broadcastTarget === 'lecturers' 
                                  ? 'border-[#F16422] bg-[#F16422]/5 text-[#F16422]' 
                                  : 'border-slate-200 text-slate-500 bg-slate-50 hover:bg-slate-100'
                              }`}
                            >
                              Lecturers Only
                            </button>
                          </div>
                        </div>

                        <div>
                          <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1.5">Announcement Content details</label>
                          <textarea
                            required
                            rows={5}
                            placeholder="Provide full description of system rules update..."
                            className="w-full resize-none rounded-lg border border-slate-200 bg-slate-50 p-3 text-xs text-brand-navy outline-none focus:border-[#F16422]"
                            value={broadcastMsg}
                            onChange={(e) => setBroadcastMsg(e.target.value)}
                          />
                        </div>

                        <div className="pt-2">
                          <button
                            type="submit"
                            className="w-full rounded-lg bg-[#F16422] text-white hover:bg-[#d85012] px-6 py-2.5 text-xs font-black uppercase tracking-widest transition shadow cursor-pointer flex items-center justify-center gap-2 select-none"
                          >
                            <Megaphone className="h-4 w-4" /> Dispatch System Wide Alert
                          </button>
                        </div>

                      </form>
                    </div>
                  </div>

                  {/* LOGS PANEL */}
                  <div className="bg-[#1F2466] text-white rounded-2xl border border-[#131742] p-6 shadow-sm md:col-span-5 flex flex-col justify-between text-left">
                    <div>
                      <h3 className="text-xs font-black uppercase tracking-widest text-[#F16422] border-b border-white/5 pb-2.5">Broadcast System Audit Logs</h3>
                      <p className="text-[10px] text-white/70 mt-1">Direct listing of previous system wide directives initiated by Administrators.</p>

                      <div className="space-y-4 mt-6">
                        
                        <div className="p-3 bg-white/5 rounded-xl border border-white/10">
                          <span className="block text-[8px] font-bold text-orange-400 font-mono">SCOPED AUDIENCE: ALL JIT CONNECT ACCOUNTS</span>
                          <span className="block text-xs font-black mt-1 leading-tight">Welcome to JIT Connect Semester Portals!</span>
                          <span className="block text-[9px] text-white/50 font-mono mt-0.5">Dispatched: May 29, 2026</span>
                          <p className="text-[10px] leading-relaxed text-white/70 mt-2">The system channels, classroom code validation rosters and message streams is online.</p>
                        </div>

                        <div className="p-3 bg-white/5 rounded-xl border border-white/10">
                          <span className="block text-[8px] font-bold text-orange-400 font-mono">SCOPED AUDIENCE: LECTURING FACULTY ONLY</span>
                          <span className="block text-xs font-black mt-1 leading-tight">Faculty Semester Workbooks ready</span>
                          <span className="block text-[9px] text-white/50 font-mono mt-0.5">Dispatched: May 26, 2026</span>
                          <p className="text-[10px] leading-relaxed text-white/70 mt-2">All coordinators must cross check syllabus PDFs matching invite codes to avoid roster collisions.</p>
                        </div>

                      </div>
                    </div>

                    <div className="bg-white/5 border border-white/10 p-3 rounded-lg flex items-center gap-2 mt-4">
                      <HeartHandshake className="h-4 w-4 text-[#F16422]" />
                      <span className="text-[9px] text-white/85">Broadcast messages are dispatched instantly to users notification feed logs.</span>
                    </div>
                  </div>

                </div>
              )}

              {/* TAB 8: SUPER PROFILE ACCESS */}
              {activeTab === 'profile' && (
                <div className="bg-white rounded-2xl border border-slate-200 p-6 md:p-8 shadow-sm">
                  <h2 className="text-xl font-black text-[#1F2466] uppercase tracking-tight mb-6 border-b border-slate-100 pb-3 text-left">Super Admin Configuration File</h2>
                  <ProfilePage currentUser={currentUser} onProfileUpdate={onProfileUpdate} />
                </div>
              )}

              {/* TAB 9: CORE PLATFORM SETTINGS */}
              {activeTab === 'settings' && (
                <div className="bg-white rounded-2xl border border-slate-200 p-6 md:p-8 shadow-xs text-left max-w-2xl space-y-6" id="settings-viewport">
                  <div>
                    <h2 className="text-xl font-black text-[#1F2466] uppercase tracking-tight">Core Enterprise Settings</h2>
                    <p className="text-xs text-slate-550 text-slate-500 mt-1">Overview technical environment limits, toggle emergency maintenance rules, and verify API versions.</p>
                  </div>

                  <div className="border border-slate-200 rounded-xl divide-y divide-slate-100">
                    
                    {/* MAINTENANCE MODE TOGGLE */}
                    <div className="p-4 flex items-center justify-between gap-4">
                      <div>
                        <span className="text-xs font-bold text-[#1F2466] block">Emergency Campus Lockdown Mode</span>
                        <p className="text-[10px] text-slate-450 text-slate-400 mt-0.5 max-w-md">Instantly restrict all lecturer creations, homework submissions, and student workspace modifications during active server backup hours.</p>
                      </div>
                      
                      <button
                        onClick={() => {
                          setEmergencyLock(!emergencyLock);
                          showSuccessBanner(`Campus lockdown mode was ${!emergencyLock ? 'enabled' : 'disabled'}!`);
                        }}
                        className={`px-3 py-1.5 rounded-lg text-[10px] font-black uppercase tracking-wider transition-all cursor-pointer ${
                          emergencyLock 
                            ? 'bg-red-650 bg-red-600 text-white shadow-sm' 
                            : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                        }`}
                      >
                        {emergencyLock ? 'Unlock All Systems' : 'Enforce Locked state'}
                      </button>
                    </div>

                    {/* API VERSIONS */}
                    <div className="p-4 flex items-center justify-between">
                      <div>
                        <span className="text-xs font-bold text-[#1F2466] block">Active API Core Architecture</span>
                        <span className="text-[10px] text-slate-400 inline-block mt-0.5">Coded inside Node Express Core with TypeScript</span>
                      </div>
                      <span className="font-mono text-xs text-[#F16422] font-black bg-[#F16422]/10 px-2.5 py-1 rounded-md">v1.2.4-stable</span>
                    </div>

                    {/* TOTAL LOGS COUNT */}
                    <div className="p-4 flex items-center justify-between">
                      <div>
                        <span className="text-xs font-bold text-[#1F2466] block">Primary Database Capacity</span>
                        <span className="text-[10px] text-slate-400 inline-block mt-0.5">Seeded with SQLite structural models</span>
                      </div>
                      <span className="text-xs font-mono font-bold text-[#1F2466]">8 Accounts / 2 Classes / Stable</span>
                    </div>

                  </div>

                  <div className="rounded-xl border border-dashed border-amber-300 bg-amber-50/50 p-4 flex gap-3">
                    <AlertTriangle className="h-5 w-5 text-amber-500 flex-shrink-0 mt-0.5" />
                    <div>
                      <h4 className="text-xs font-black uppercase tracking-wider text-[#1F2466]">Environment Warning</h4>
                      <p className="text-[10px] leading-relaxed text-slate-600 mt-1">
                        Modifying enterprise databases settings or deconstructing classrooms causes instantaneous cascade updates in localized students devices. Manage staff profiles responsibly.
                      </p>
                    </div>
                  </div>

                </div>
              )}

              {/* TAB 10: SECURITY AUDIT LOGS */}
              {activeTab === 'audit_logs' && (
                <div className="bg-white rounded-2xl border border-slate-200 p-6 md:p-8 shadow-sm space-y-4 text-left animate-fade-in" id="audit-logs-viewport">
                  <div>
                    <h2 className="text-xl font-black text-[#1F2466] uppercase tracking-tight">Security System Audit logs</h2>
                    <p className="text-xs text-slate-500 mt-1">Immutable trace records monitoring administrator operations, lecturer creations, status triggers, and security password resets.</p>
                  </div>

                  <div className="rounded-xl border border-slate-200 overflow-hidden">
                    <div className="overflow-x-auto">
                      <table className="w-full text-left border-collapse">
                        <thead>
                          <tr className="border-b border-slate-200 bg-slate-50 text-[10px] font-black text-slate-500 uppercase tracking-widest">
                            <th className="py-3.5 px-4">Event Operation</th>
                            <th className="py-3.5 px-4">Target Identity</th>
                            <th className="py-3.5 px-4">Authority Actor</th>
                            <th className="py-3.5 px-4 text-right">Timestamp</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-155 text-xs">
                          {auditLogs.length === 0 ? (
                            <tr>
                              <td colSpan={4} className="py-8 text-center text-slate-400 font-bold">
                                No security audit events captured in local state trace logs.
                              </td>
                            </tr>
                          ) : (
                            auditLogs.map((log) => (
                              <tr key={log.id} className="hover:bg-slate-50/50 transition">
                                <td className="py-3 px-4 font-black text-[#1F2466]">{log.action}</td>
                                <td className="py-3 px-4 font-semibold text-slate-650">{log.userAffected}</td>
                                <td className="py-3 px-4 font-bold text-slate-500">{log.adminPerforming}</td>
                                <td className="py-3 px-4 text-right font-mono text-slate-400 text-[11px]">{new Date(log.timestamp).toLocaleString()}</td>
                              </tr>
                            ))
                          )}
                        </tbody>
                      </table>
                    </div>
                  </div>
                </div>
              )}

              {/* TAB 11: SMTP CONFIGURATIONS & SIMULATED MAILBOX */}
              {activeTab === 'smtp_settings' && (
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 text-left animate-fade-in" id="smtp-settings-viewport">
                  
                  {/* SMTP SERVER SETUP */}
                  <form onSubmit={handleUpdateSmtpSettings} className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm lg:col-span-5 space-y-4 flex flex-col justify-between">
                    <div className="space-y-4">
                      <div className="border-b border-slate-100 pb-3">
                        <h2 className="text-lg font-black text-[#1F2466] uppercase tracking-tight">Email Server Routing Envoys</h2>
                        <p className="text-[11px] text-slate-500 mt-0.5">Define Gmail, Outlook, or institutional SMTP settings for dispatching temporary passwords and forced reset links.</p>
                      </div>

                      <div className="space-y-3 text-xs">
                        <div>
                          <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1">SMTP Outgoing Host</label>
                          <input
                            type="text"
                            required
                            placeholder="e.g. smtp.gmail.com"
                            value={smtpHost}
                            onChange={(e) => setSmtpHost(e.target.value)}
                            className="w-full rounded-lg border border-slate-200 bg-slate-50 py-2 px-3 outline-none focus:border-[#F16422]"
                          />
                        </div>

                        <div className="grid grid-cols-2 gap-3">
                          <div>
                            <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1">Port</label>
                            <input
                              type="text"
                              required
                              placeholder="e.g. 465"
                              value={smtpPort}
                              onChange={(e) => setSmtpPort(e.target.value)}
                              className="w-full rounded-lg border border-slate-200 bg-slate-50 py-2 px-3 outline-none focus:border-[#F16422]"
                            />
                          </div>

                          <div className="flex items-center pt-5">
                            <label className="flex items-center gap-2 cursor-pointer font-bold text-slate-600 select-none">
                              <input
                                type="checkbox"
                                checked={smtpSecure}
                                onChange={(e) => setSmtpSecure(e.target.checked)}
                                className="rounded text-[#F16422] focus:ring-[#F16422]"
                              />
                              <span>SSL/TLS Secure</span>
                            </label>
                          </div>
                        </div>

                        <div>
                          <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1">System From Address</label>
                          <input
                            type="text"
                            required
                            placeholder="e.g. no-reply@jit.edu"
                            value={smtpFrom}
                            onChange={(e) => setSmtpFrom(e.target.value)}
                            className="w-full rounded-lg border border-slate-200 bg-slate-50 py-2 px-3 outline-none focus:border-[#F16422]"
                          />
                        </div>

                        <div>
                          <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1">SMTP Username</label>
                          <input
                            type="text"
                            required
                            placeholder="your-email@gmail.com"
                            value={smtpUser}
                            onChange={(e) => setSmtpUser(e.target.value)}
                            className="w-full rounded-lg border border-slate-200 bg-slate-50 py-2 px-3 outline-none focus:border-[#F16422]"
                          />
                        </div>

                        <div>
                          <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1">SMTP Password</label>
                          <input
                            type="password"
                            placeholder="Configure authorized password..."
                            value={smtpPass}
                            onChange={(e) => setSmtpPass(e.target.value)}
                            className="w-full rounded-lg border border-slate-200 bg-slate-50 py-2 px-3 outline-none focus:border-[#F16422]"
                          />
                        </div>
                      </div>
                    </div>

                    <button
                      type="submit"
                      className="w-full rounded-xl bg-[#1F2466] hover:bg-[#131742] text-white text-xs font-bold py-2.5 shadow-md shadow-slate-200 transition cursor-pointer mt-4"
                    >
                      Apply Server Settings
                    </button>
                  </form>

                  {/* SIMULATED OUTBOX LOGGER */}
                  <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm lg:col-span-7 space-y-4 flex flex-col justify-between" id="simulated-outbox-mailbox">
                    <div>
                      <div className="border-b border-slate-100 pb-3 mb-4">
                        <span className="inline-flex px-2 py-0.5 rounded-full text-[9px] font-black uppercase tracking-wider bg-orange-100 text-[#F16422] mb-1.5 animate-pulse">Sandbox Mailbox Active</span>
                        <h2 className="text-lg font-black text-[#1F2466] uppercase tracking-tight">Outgoing Simulated Dispatch Logs</h2>
                        <p className="text-[11px] text-slate-500 mt-0.5">In our sandbox development, emails are stored here for verification of content deliverability. Real SMTP dispatches are also logged.</p>
                      </div>

                      <div className="space-y-3 max-h-[420px] overflow-y-auto pr-1" id="scrolling-sandbox-mailbox">
                        {simulatedEmails.length === 0 ? (
                          <div className="py-12 text-center text-slate-400 font-bold border border-dashed border-slate-200 bg-slate-50 rounded-xl space-y-2">
                            <Mail className="h-8 w-8 text-slate-300 mx-auto" />
                            <p className="text-xs">No simulated lecturer welcomes or passcode changes dispatched yet.</p>
                          </div>
                        ) : (
                          [...simulatedEmails].reverse().map((mail) => (
                            <div key={mail.id} className="rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 p-4 space-y-2 transition shadow-xs text-xs">
                              <div className="flex justify-between items-start gap-3">
                                <div className="space-y-0.5">
                                  <span className="block font-black text-[#1F2466]">To: <strong className="text-[#F16422] font-extrabold">{mail.to}</strong></span>
                                  <span className="block font-bold text-slate-550 text-slate-550 text-slate-500">Subject: <span className="font-semibold text-slate-800">{mail.subject}</span></span>
                                </div>
                                <span className={`px-2 py-0.5 rounded text-[8px] font-black uppercase ${
                                  mail.smtpStatus.includes('SMTP') 
                                    ? 'bg-emerald-100 text-emerald-800' 
                                    : 'bg-[#F16422]/10 text-[#F16422]'
                                }`}>
                                  {mail.smtpStatus.includes('SMTP') ? 'SMTP Outflow' : 'Sandbox Log'}
                                </span>
                              </div>
                              <pre className="text-[10px] font-mono leading-relaxed bg-white/80 p-3 rounded-lg border border-slate-200 text-slate-650 pre-wrap italic max-h-36 overflow-y-auto whitespace-pre-wrap">{mail.body}</pre>
                              <span className="block text-[9px] text-[#1F2466]/40 font-mono text-right">{new Date(mail.sentAt).toLocaleString()}</span>
                            </div>
                          ))
                        )}
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => {
                        fetchData();
                        showSuccessBanner('Simulated sandbox mailbox refreshed!');
                      }}
                      className="w-full rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 font-bold text-xs py-2.5 text-slate-600 transition cursor-pointer mt-4"
                    >
                      Refresh Sandbox Mailbox
                    </button>
                  </div>

                </div>
              )}

            </div>
          )}

        </main>

      </div>

      {/* USER EDIT POPUP MODAL */}
      {editingUser && (
        <div className="fixed inset-0 bg-[#0A0A0A]/60 backdrop-blur-xs flex items-center justify-center p-4 z-50 animate-fade-in" id="edit-user-modal">
          <div className="bg-white rounded-2xl border border-slate-200 p-6 md:p-8 w-full max-w-md shadow-2xl relative">
            
            <button
              onClick={() => setEditingUser(null)}
              className="absolute top-4 right-4 text-slate-400 hover:text-slate-600 focus:outline-none cursor-pointer"
            >
              ×
            </button>

            <div className="border-b border-slate-100 pb-3 mb-5 text-left">
              <h3 className="text-lg font-black text-[#1F2466] uppercase tracking-tight">Edit Academic Record</h3>
              <p className="text-xs text-slate-550 text-slate-500 mt-1">Modify registrar items for user {editingUser.name}.</p>
            </div>

            <form onSubmit={handleUpdateUser} className="space-y-4 text-left">
              
              <div>
                <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1.5">Official Name</label>
                <input
                  type="text"
                  required
                  className="w-full rounded-lg border border-slate-200 bg-slate-50 py-2.5 px-3 text-xs text-[#1F2466] outline-none focus:border-[#F16422]"
                  value={editName}
                  onChange={(e) => setEditName(e.target.value)}
                />
              </div>

              <div>
                <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1.5">Email Address</label>
                <input
                  type="email"
                  required
                  className="w-full rounded-lg border border-slate-200 bg-slate-50 py-2.5 px-3 text-xs text-[#1F2466] outline-none focus:border-[#F16422]"
                  value={editEmail}
                  onChange={(e) => setEditEmail(e.target.value)}
                />
              </div>

              <div>
                <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1.5">Academic/Staff Department</label>
                <input
                  type="text"
                  required
                  className="w-full rounded-lg border border-slate-200 bg-slate-50 py-2.5 px-3 text-xs text-[#1F2466] outline-none focus:border-[#F16422]"
                  value={editDept}
                  onChange={(e) => setEditDept(e.target.value)}
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1.5">System Access Role</label>
                  <select
                    className="w-full rounded-lg border border-slate-200 bg-slate-50 py-2.5 px-3 text-xs text-[#1F2466] outline-none cursor-pointer"
                    value={editRole}
                    onChange={(e) => setEditRole(e.target.value as any)}
                  >
                    <option value="student">Student</option>
                    <option value="lecturer">Lecturer</option>
                    {currentUser.role === 'super_admin' && (
                      <>
                        <option value="admin">Admin</option>
                        <option value="super_admin">Super Admin</option>
                      </>
                    )}
                  </select>
                </div>

                <div>
                  <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1.5">Roster Status</label>
                  <select
                    className="w-full rounded-lg border border-slate-200 bg-slate-50 py-2.5 px-3 text-xs text-[#1F2466] outline-none cursor-pointer"
                    value={editStatus}
                    onChange={(e) => setEditStatus(e.target.value as any)}
                  >
                    <option value="active">Active Allowed</option>
                    <option value="suspended">Suspended Key</option>
                  </select>
                </div>
              </div>

              <div className="flex gap-3 pt-3">
                <button
                  type="button"
                  onClick={() => setEditingUser(null)}
                  className="flex-1 rounded-lg border border-slate-200 bg-slate-50 text-slate-650 text-xs font-bold py-2.5 hover:bg-slate-100 transition cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="flex-1 rounded-lg bg-[#F16422] hover:bg-[#d55214] text-white text-xs font-bold py-2.5 transition cursor-pointer"
                >
                  Persist Updates
                </button>
              </div>

            </form>

          </div>
        </div>
      )}

      {/* PROVISION LECTURER ACCENT MODAL */}
      {showCreateLecturerModal && (
        <div className="fixed inset-0 bg-[#0A0A0A]/60 backdrop-blur-xs flex items-center justify-center p-4 z-50 animate-fade-in" id="provision-lecturer-modal">
          <div className="bg-white rounded-2xl border border-slate-200 p-6 md:p-8 w-full max-w-md shadow-2xl relative">
            <button
              type="button"
              onClick={() => setShowCreateLecturerModal(false)}
              className="absolute top-4 right-4 text-slate-400 hover:text-slate-600 focus:outline-none cursor-pointer text-xl font-bold"
            >
              ×
            </button>

            <div className="border-b border-slate-100 pb-3 mb-5 text-left">
              <h3 className="text-lg font-black text-[#1F2466] uppercase tracking-tight">Provision Faculty Staff</h3>
              <p className="text-xs text-slate-500 mt-1">Register a new lecturer profile. The system will auto-compile a secure hashed password and process welcoming instructions.</p>
            </div>

            <form onSubmit={handleCreateLecturer} className="space-y-4 text-left">
              <div>
                <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1.5">Professor Full Name</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Dr. Fedrick Faustine"
                  className="w-full rounded-lg border border-slate-200 bg-slate-50 py-2.5 px-3 text-xs text-[#1F2466] outline-none focus:border-[#F16422]"
                  value={newLecName}
                  onChange={(e) => setNewLecName(e.target.value)}
                />
              </div>

              <div>
                <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1.5">Staff Email Address</label>
                <input
                  type="email"
                  required
                  placeholder="e.g. fedrickfaustine79@gmail.com"
                  className="w-full rounded-lg border border-slate-200 bg-slate-50 py-2.5 px-3 text-xs text-[#1F2466] outline-none focus:border-[#F16422]"
                  value={newLecEmail}
                  onChange={(e) => setNewLecEmail(e.target.value)}
                />
              </div>

              <div>
                <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1.5">Academic Department</label>
                <select
                  className="w-full rounded-lg border border-slate-200 bg-slate-50 py-2.5 px-3 text-xs text-[#1F2466] outline-none cursor-pointer"
                  value={newLecDept}
                  onChange={(e) => setNewLecDept(e.target.value)}
                >
                  <option value="ICT Department">ICT Department</option>
                  <option value="MPEM Department">MPEM Department</option>
                  <option value="General Academics">General Academics</option>
                </select>
              </div>

              <div className="flex gap-3 pt-3">
                <button
                  type="button"
                  onClick={() => setShowCreateLecturerModal(false)}
                  className="flex-1 rounded-lg border border-slate-200 bg-slate-50 text-slate-650 text-xs font-bold py-2.5 hover:bg-slate-100 transition cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={creatingLecturer}
                  className="flex-1 rounded-lg bg-[#F16422] hover:bg-[#d55214] text-white text-xs font-bold py-2.5 transition cursor-pointer disabled:opacity-50"
                >
                  {creatingLecturer ? 'Provisioning...' : 'Provision Account'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* LECTURER ACCOUNT CREATION SUCCESS DIALOG DETAIL */}
      {lecCreationFeedback && (
        <div className="fixed inset-0 bg-[#0A0A0A]/60 backdrop-blur-xs flex items-center justify-center p-4 z-50 animate-fade-in" id="lecturer-creation-success-modal">
          <div className="bg-white rounded-2xl border border-slate-200 p-6 md:p-8 w-full max-w-md shadow-2xl relative text-left space-y-4">
            <div className="border-b border-slate-100 pb-3">
              <span className="inline-flex px-2 py-0.5 rounded-full text-[8.5px] font-black uppercase bg-emerald-100 text-emerald-800 mb-1">Provision Success</span>
              <h3 className="text-lg font-black text-[#1F2466] uppercase tracking-tight">Lecturer Account Active</h3>
              <p className="text-xs text-slate-500">The faculty staff credentialing process has initialized successfully!</p>
            </div>

            <div className="space-y-2 text-xs">
              <div>
                <span className="block text-[10px] uppercase font-bold text-slate-400">FullName</span>
                <span className="font-bold text-[#1F2466] text-sm">{lecCreationFeedback.name}</span>
              </div>
              <div>
                <span className="block text-[10px] uppercase font-bold text-slate-400">Email Address</span>
                <span className="font-semibold text-slate-700">{lecCreationFeedback.email}</span>
              </div>
              
              <div className="rounded-xl border border-dashed border-orange-300 bg-orange-50/50 p-3 mt-3">
                <span className="block text-[9px] uppercase font-black text-[#F16422] tracking-wider mb-1">Temporary Generated Passcode</span>
                <div className="flex items-center justify-between gap-3 bg-white border border-orange-100 px-3 py-2 rounded-lg">
                  <span className="font-mono font-black text-sm text-slate-800 select-all">{lecCreationFeedback.tempPassword}</span>
                  <button
                    onClick={() => {
                      navigator.clipboard.writeText(lecCreationFeedback.tempPassword);
                      setCopiedText(true);
                      setTimeout(() => setCopiedText(false), 2000);
                    }}
                    className="text-slate-500 hover:text-[#F16422] p-1.5 hover:bg-[#F16422]/5 rounded-md transition cursor-pointer"
                    title="Copy to clipboard"
                  >
                    {copiedText ? <CheckCircle className="h-4 w-4 text-emerald-500" /> : <Copy className="h-4 w-4" />}
                  </button>
                </div>
                <span className="block text-[9.5px] text-slate-500 mt-1.5 font-bold">
                  {lecCreationFeedback.smtpStatus.includes('SMTP') 
                    ? '✓ Email successfully dispatched through SMTP relays!' 
                    : '⚠ Real SMTP disabled. Instructions stored inside Sandbox mail inbox.'}
                </span>
              </div>
            </div>

            <button
              onClick={() => {
                setLecCreationFeedback(null);
                setCopiedText(false);
              }}
              className="w-full py-2.5 rounded-xl bg-[#1F2466] hover:bg-[#131742] text-white text-xs font-bold transition cursor-pointer"
            >
              Understand & Close
            </button>
          </div>
        </div>
      )}

      {/* REMOTE RESET PASSWORD FEEDBACK POPUP OVERLAY */}
      {resetFeedbackTempPass && (
        <div className="fixed inset-0 bg-[#0A0A0A]/60 backdrop-blur-xs flex items-center justify-center p-4 z-50 animate-fade-in" id="password-reset-success-modal">
          <div className="bg-white rounded-2xl border border-slate-200 p-6 md:p-8 w-full max-w-md shadow-2xl relative text-left space-y-4">
            <div className="border-b border-slate-100 pb-3">
              <span className="inline-flex px-2 py-0.5 rounded-full text-[8.5px] font-black uppercase bg-amber-100 text-amber-800 mb-1">Passcode Forced Reset</span>
              <h3 className="text-lg font-black text-[#1F2466] uppercase tracking-tight">Temporary Passcode Active</h3>
              <p className="text-xs text-slate-500">Academic credentials for <strong className="text-slate-700">{resetFeedbackUserName}</strong> reset.</p>
            </div>

            <div className="rounded-xl border border-dashed border-amber-300 bg-amber-50/50 p-4">
              <span className="block text-[9px] uppercase font-black text-[#F16422] tracking-wider mb-1">Temporary Hashed Key</span>
              <div className="flex items-center justify-between gap-3 bg-white border border-amber-100 px-3 py-2 rounded-lg">
                <span className="font-mono font-black text-sm text-slate-800 select-all">{resetFeedbackTempPass}</span>
                <button
                  onClick={() => {
                    navigator.clipboard.writeText(resetFeedbackTempPass);
                    setCopiedText(true);
                    setTimeout(() => setCopiedText(false), 2000);
                  }}
                  className="text-slate-500 hover:text-[#F16422] p-1.5 hover:bg-[#F16422]/5 rounded-md transition cursor-pointer"
                  title="Copy to clipboard"
                >
                  {copiedText ? <Check className="h-4 w-4 text-emerald-500" /> : <Copy className="h-4 w-4" />}
                </button>
              </div>
              <p className="text-[10px] text-slate-550 text-slate-500 mt-2 leading-relaxed">
                Copy this temporary key. The affected user will be forced to change this on their next portal entry.
              </p>
            </div>

            <button
              onClick={() => {
                setResetFeedbackTempPass(null);
                setResetFeedbackUserName(null);
                setCopiedText(false);
              }}
              className="w-full py-2.5 rounded-xl bg-[#1F2466] hover:bg-[#131742] text-white text-xs font-bold transition cursor-pointer"
            >
              Done, Close dialog
            </button>
          </div>
        </div>
      )}

      {/* SYSTEM MINIMAL FOOTER ACCENT */}
      <footer className="bg-white border-t border-slate-200 py-3.5 px-4 text-center text-[10px] text-slate-400 font-medium">
        JIT Connect Enterprise Services Management Portal Core • © 2026 • Secure Admin Mode Verified
      </footer>

    </div>
  );
}
