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
  BookOpen, 
  FileSpreadsheet, 
  LogOut,
  Search,
  Plus,
  Edit3,
  CheckCircle,
  AlertTriangle,
  ChevronLeft,
  ChevronRight,
  Send,
  Lock,
  Unlock,
  Activity,
  HeartHandshake,
  UserSquare2
} from 'lucide-react';

interface SubAdminDashboardProps {
  currentUser: User;
  onLogout: () => void;
  onProfileUpdate: (user: User) => void;
}

export default function SubAdminDashboard({ currentUser, onLogout, onProfileUpdate }: SubAdminDashboardProps) {
  // Navigation State
  const [activeTab, setActiveTab] = useState<'dashboard' | 'students' | 'lecturers' | 'classrooms' | 'assignments' | 'profile'>('dashboard');
  const [isMobileSidebarOpen, setIsMobileSidebarOpen] = useState(false);

  // Administrative State Databases
  const [metrics, setMetrics] = useState<any>(null);
  const [usersList, setUsersList] = useState<User[]>([]);
  const [classroomsList, setClassroomsList] = useState<Classroom[]>([]);
  const [assignmentsList, setAssignmentsList] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  // Search & Filters state
  const [studentSearch, setStudentSearch] = useState('');
  const [studentFilterDept, setStudentFilterDept] = useState('all');
  const [studentCurrentPage, setStudentCurrentPage] = useState(1);
  const studentItemsPerPage = 10;

  const [lecturerSearch, setLecturerSearch] = useState('');
  const [lecturerFilterDept, setLecturerFilterDept] = useState('all');
  const [lecturerCurrentPage, setLecturerCurrentPage] = useState(1);
  const lecturerItemsPerPage = 10;

  const [classSearch, setClassSearch] = useState('');
  const [assignSearch, setAssignSearch] = useState('');

  // Editing User Modal/Form State
  const [editingUser, setEditingUser] = useState<User | null>(null);
  const [editName, setEditName] = useState('');
  const [editEmail, setEditEmail] = useState('');
  const [editDept, setEditDept] = useState('ICT');
  const [editRole, setEditRole] = useState<'student' | 'lecturer'>('student');
  const [editStatus, setEditStatus] = useState<'active' | 'suspended'>('active');
  const [actionSuccessMsg, setActionSuccessMsg] = useState('');
  const [actionErrorMsg, setActionErrorMsg] = useState('');

  // Lecturer Creation Form / Modal states
  const [showCreateLecturerModal, setShowCreateLecturerModal] = useState(false);
  const [newLecName, setNewLecName] = useState('');
  const [newLecEmail, setNewLecEmail] = useState('');
  const [newLecDept, setNewLecDept] = useState('ICT Department');
  const [creatingLecturer, setCreatingLecturer] = useState(false);
  const [lecCreationFeedback, setLecCreationFeedback] = useState<any>(null);

  // Fetch metrics and state
  const fetchData = async () => {
    setLoading(true);
    setActionErrorMsg('');
    try {
      // 1. Metrics query
      const mRes = await fetch(`/api/admin/metrics?adminId=${currentUser.id}`);
      if (mRes.ok) {
        const mData = await mRes.json();
        setMetrics(mData);
      } else {
        const err = await mRes.json();
        setActionErrorMsg(err.error || 'Failed to fetch operational metrics.');
      }

      // 2. Fetch appropriate roster lists
      let roleFilter = 'all';
      if (activeTab === 'students') roleFilter = 'student';
      if (activeTab === 'lecturers') roleFilter = 'lecturer';

      const uRes = await fetch(`/api/admin/users?adminId=${currentUser.id}&role=${roleFilter}`);
      if (uRes.ok) {
        const uData = await uRes.json();
        setUsersList(uData);
      }

      // 3. Fetch Classrooms
      if (activeTab === 'classrooms' || activeTab === 'dashboard') {
        const cRes = await fetch(`/api/admin/classrooms`);
        if (cRes.ok) {
          const cData = await cRes.json();
          setClassroomsList(cData);
        }
      }

      // 4. Fetch Assignments
      if (activeTab === 'assignments' || activeTab === 'dashboard') {
        const aRes = await fetch(`/api/admin/assignments`);
        if (aRes.ok) {
          const aData = await aRes.json();
          setAssignmentsList(aData);
        }
      }

    } catch (err) {
      console.error('Failed fetching data systems', err);
      setActionErrorMsg('Networking system connection failure.');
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
    setActionErrorMsg('');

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

      const data = await response.json();
      if (response.ok) {
        showSuccessBanner(`Account of ${editName} was updated successfully!`);
        setEditingUser(null);
        fetchData();
      } else {
        setActionErrorMsg(data.error || 'Failed to apply update.');
      }
    } catch (err) {
      console.error("Updating failed", err);
      setActionErrorMsg('Network failure during account modification.');
    }
  };

  // Toggle user status easily
  const toggleUserStatus = async (user: User) => {
    const nextStatus = user.status === 'suspended' ? 'active' : 'suspended';
    setActionErrorMsg('');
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
      const data = await response.json();
      if (response.ok) {
        showSuccessBanner(`Account of ${user.name} was ${nextStatus === 'suspended' ? 'suspended' : 'activated'} successfully!`);
        fetchData();
      } else {
        setActionErrorMsg(data.error || 'Failed to toggle account status.');
      }
    } catch (err) {
      console.error("Updating state failed", err);
      setActionErrorMsg('Network failure trying to toggle platform status.');
    }
  };

  // Register Lecturer Account Flow
  const handleCreateLecturerSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setCreatingLecturer(true);
    setLecCreationFeedback(null);
    setActionErrorMsg('');

    try {
      const resp = await fetch('/api/admin/users/create-lecturer', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          adminId: currentUser.id,
          name: newLecName,
          email: newLecEmail,
          department: newLecDept
        })
      });

      const body = await resp.json();
      if (resp.ok) {
        setLecCreationFeedback({
          success: true,
          email: newLecEmail,
          tempPass: body.tempPassword
        });
        setNewLecName('');
        setNewLecEmail('');
        fetchData();
      } else {
        setLecCreationFeedback({
          success: false,
          error: body.error || 'Failed to provision Lecturer.'
        });
      }
    } catch (err) {
      setLecCreationFeedback({
        success: false,
        error: 'Network failure during registration.'
      });
    } finally {
      setCreatingLecturer(false);
    }
  };

  // Delete Classroom (Allowed for Admin)
  const handleDeleteClassroom = async (classroomId: string, className: string) => {
    const confirmed = window.confirm(`Are you sure you want to delete the classroom "${className}"?`);
    if (!confirmed) return;
    setActionErrorMsg('');

    try {
      const res = await fetch('/api/admin/classrooms/delete', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: classroomId })
      });
      if (res.ok) {
        showSuccessBanner(`Classroom "${className}" was successfully deleted.`);
        fetchData();
      } else {
        const body = await res.json();
        setActionErrorMsg(body.error || 'Failed to delete classroom.');
      }
    } catch (err) {
      setActionErrorMsg('Network error trying to delete classroom.');
    }
  };

  // Delete Assignment (Allowed for Admin)
  const handleDeleteAssignment = async (assignmentId: string, title: string) => {
    const confirmed = window.confirm(`Are you sure you want to delete the assignment "${title}"?`);
    if (!confirmed) return;
    setActionErrorMsg('');

    try {
      const res = await fetch('/api/admin/assignments/delete', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: assignmentId })
      });
      if (res.ok) {
        showSuccessBanner(`Assignment "${title}" was successfully deleted from classroom rosters.`);
        fetchData();
      } else {
        const body = await res.json();
        setActionErrorMsg(body.error || 'Failed to delete assignment.');
      }
    } catch (err) {
      setActionErrorMsg('Network error trying to delete assignment.');
    }
  };

  // Micro Helpers
  const showSuccessBanner = (msg: string) => {
    setActionSuccessMsg(msg);
    setTimeout(() => setActionSuccessMsg(''), 5500);
  };

  // Client Filter logic for students list
  const filteredStudents = usersList
    .filter(u => u.role === 'student')
    .filter(u => {
      const matchesSearch = u.name.toLowerCase().includes(studentSearch.toLowerCase()) || 
                            u.email.toLowerCase().includes(studentSearch.toLowerCase());
      const matchesDept = studentFilterDept === 'all' || u.department === studentFilterDept;
      return matchesSearch && matchesDept;
    });

  // Client Filter logic for lecturers list
  const filteredLecturers = usersList
    .filter(u => u.role === 'lecturer')
    .filter(u => {
      const matchesSearch = u.name.toLowerCase().includes(lecturerSearch.toLowerCase()) || 
                            u.email.toLowerCase().includes(lecturerSearch.toLowerCase());
      const matchesDept = lecturerFilterDept === 'all' || u.department === lecturerFilterDept;
      return matchesSearch && matchesDept;
    });

  // Department listings for selector filtering
  const studentDepartments = Array.from(new Set(usersList.filter(u => u.role === 'student').map(u => u.department || 'ICT')));
  const lecturerDepartments = Array.from(new Set(usersList.filter(u => u.role === 'lecturer').map(u => u.department || 'ICT Department')));

  // Pagination bounds
  const studentTotalPages = Math.ceil(filteredStudents.length / studentItemsPerPage);
  const paginatedStudents = filteredStudents.slice((studentCurrentPage - 1) * studentItemsPerPage, studentCurrentPage * studentItemsPerPage);

  const lecturerTotalPages = Math.ceil(filteredLecturers.length / lecturerItemsPerPage);
  const paginatedLecturers = filteredLecturers.slice((lecturerCurrentPage - 1) * lecturerItemsPerPage, lecturerCurrentPage * lecturerItemsPerPage);

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col md:flex-row font-sans text-slate-800" id="jit-admin-dashboard">
      
      {/* Sidebar Navigation */}
      <aside className={`w-full md:w-64 bg-brand-navy shrink-0 text-white flex flex-col border-r border-brand-navy/20 z-30 transition-transform duration-300 md:translate-x-0 ${isMobileSidebarOpen ? 'fixed inset-y-0 left-0 translate-x-0' : 'hidden md:flex'}`}>
        <div className="p-6 border-b border-white/10 flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <JITLogo size={36} showText={false} light={true} />
            <div>
              <span className="text-[10px] uppercase tracking-wider font-mono text-brand-orange font-bold">University Admin</span>
              <h1 className="text-lg font-black tracking-tight -mt-1">JIT Connect</h1>
            </div>
          </div>
          <button 
            id="close-sidebar-btn"
            onClick={() => setIsMobileSidebarOpen(false)} 
            className="md:hidden text-white/80 hover:text-white"
          >
            ✕
          </button>
        </div>

        <nav className="flex-1 p-4 space-y-1 overflow-y-auto">
          <button
            id="btn-tab-dashboard"
            onClick={() => { setActiveTab('dashboard'); setIsMobileSidebarOpen(false); }}
            className={`w-full text-left px-4 py-3 rounded-xl flex items-center space-x-3 transition font-medium text-sm ${activeTab === 'dashboard' ? 'bg-brand-orange text-white ring-2 ring-brand-orange/20 shadow-md shadow-brand-orange/10' : 'text-slate-300 hover:bg-white/5 hover:text-white'}`}
          >
            <LayoutDashboard className="h-4.5 w-4.5" />
            <span>Dashboard</span>
          </button>

          <button
            id="btn-tab-lecturers"
            onClick={() => { setActiveTab('lecturers'); setIsMobileSidebarOpen(false); }}
            className={`w-full text-left px-4 py-3 rounded-xl flex items-center space-x-3 transition font-medium text-sm ${activeTab === 'lecturers' ? 'bg-brand-orange text-white ring-2 ring-brand-orange/20 shadow-md shadow-brand-orange/10' : 'text-slate-300 hover:bg-white/5 hover:text-white'}`}
          >
            <Users className="h-4.5 w-4.5" />
            <span>Lecturers</span>
          </button>

          <button
            id="btn-tab-students"
            onClick={() => { setActiveTab('students'); setIsMobileSidebarOpen(false); }}
            className={`w-full text-left px-4 py-3 rounded-xl flex items-center space-x-3 transition font-medium text-sm ${activeTab === 'students' ? 'bg-brand-orange text-white ring-2 ring-brand-orange/20 shadow-md shadow-brand-orange/10' : 'text-slate-300 hover:bg-white/5 hover:text-white'}`}
          >
            <UserSquare2 className="h-4.5 w-4.5" />
            <span>Students</span>
          </button>

          <button
            id="btn-tab-classrooms"
            onClick={() => { setActiveTab('classrooms'); setIsMobileSidebarOpen(false); }}
            className={`w-full text-left px-4 py-3 rounded-xl flex items-center space-x-3 transition font-medium text-sm ${activeTab === 'classrooms' ? 'bg-brand-orange text-white ring-2 ring-brand-orange/20 shadow-md shadow-brand-orange/10' : 'text-slate-300 hover:bg-white/5 hover:text-white'}`}
          >
            <BookOpen className="h-4.5 w-4.5" />
            <span>Classrooms</span>
          </button>

          <button
            id="btn-tab-assignments"
            onClick={() => { setActiveTab('assignments'); setIsMobileSidebarOpen(false); }}
            className={`w-full text-left px-4 py-3 rounded-xl flex items-center space-x-3 transition font-medium text-sm ${activeTab === 'assignments' ? 'bg-brand-orange text-white ring-2 ring-brand-orange/20 shadow-md shadow-brand-orange/10' : 'text-slate-300 hover:bg-white/5 hover:text-white'}`}
          >
            <FileSpreadsheet className="h-4.5 w-4.5" />
            <span>Assignments</span>
          </button>

          <div className="pt-4 mt-4 border-t border-white/10" />

          <button
            id="btn-tab-profile"
            onClick={() => { setActiveTab('profile'); setIsMobileSidebarOpen(false); }}
            className={`w-full text-left px-4 py-3 rounded-xl flex items-center space-x-3 transition font-medium text-sm ${activeTab === 'profile' ? 'bg-brand-orange text-white ring-2 ring-brand-orange/20 shadow-md shadow-brand-orange/10' : 'text-slate-300 hover:bg-white/5 hover:text-white'}`}
          >
            <Activity className="h-4.5 w-4.5" />
            <span>My Profile</span>
          </button>
        </nav>

        <div className="p-4 border-t border-white/10 bg-black/10">
          <div className="flex items-center space-x-3 p-2">
            <div className="h-8 w-8 rounded-full bg-brand-orange/20 border border-brand-orange/50 flex items-center justify-center text-brand-orange font-bold text-xs uppercase shadow-sm">
              {currentUser.name.charAt(0)}
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-xs font-bold truncate leading-tight text-white">{currentUser.name}</p>
              <p className="text-[10px] font-medium font-mono text-slate-400 truncate leading-none mt-0.5">{currentUser.email}</p>
            </div>
          </div>
          <button
            id="admin-logout-btn"
            onClick={onLogout}
            className="w-full mt-3 px-4 py-2.5 rounded-xl border border-white/10 text-xs font-semibold text-slate-300 hover:text-white hover:bg-white/5 flex items-center justify-center space-x-1.5 transition"
          >
            <LogOut className="h-3.5 w-3.5" />
            <span>Sign Out Session</span>
          </button>
        </div>
      </aside>

      {/* Main Container Area */}
      <div className="flex-1 flex flex-col min-w-0 overflow-y-auto">
        
        {/* Header toolbar */}
        <header className="bg-white border-b border-slate-200 py-4 px-6 md:px-8 flex items-center justify-between sticky top-0 z-20 shadow-xs">
          <div className="flex items-center space-x-3 md:space-x-0">
            <button 
              id="hamburger-btn"
              onClick={() => setIsMobileSidebarOpen(true)}
              className="md:hidden text-slate-600 hover:text-slate-900 focus:outline-none p-1 rounded-lg border border-slate-200"
            >
              ☰
            </button>
            <div>
              <h2 className="text-lg font-black text-brand-navy tracking-tight uppercase leading-none">University Staff Platform</h2>
              <p className="text-xs text-slate-500 font-medium mt-1">Campus operations & lecturing registries</p>
            </div>
          </div>

          <div className="flex items-center space-x-3">
            <div className="hidden sm:flex flex-col text-right">
              <span className="text-xs font-semibold text-slate-800 leading-none">{currentUser.name}</span>
              <span className="text-[9px] font-mono font-bold text-brand-orange tracking-widest uppercase leading-none mt-1">System Administrator</span>
            </div>
            <div className="h-8.5 w-8.5 rounded-full bg-brand-navy text-white text-sm font-black flex items-center justify-center border-2 border-brand-orange/30 shadow-xs">
              AD
            </div>
          </div>
        </header>

        {/* Dynamic Inner Application Scope Content */}
        <main className="p-6 md:p-8 flex-1">
          
          {/* Action Feedbacks */}
          {actionSuccessMsg && (
            <div className="mb-6 p-4 bg-emerald-50 border border-emerald-200 rounded-2xl flex items-center space-x-3 text-emerald-800 animate-fade-in" id="success-banner">
              <CheckCircle className="h-5 w-5 shrink-0 text-emerald-600" />
              <p className="text-sm font-medium">{actionSuccessMsg}</p>
            </div>
          )}

          {actionErrorMsg && (
            <div className="mb-6 p-4 bg-rose-50 border border-rose-200 rounded-2xl flex items-center space-x-3 text-rose-800 animate-fade-in" id="error-banner">
              <AlertTriangle className="h-5 w-5 shrink-0 text-rose-600" />
              <p className="text-sm font-medium">{actionErrorMsg}</p>
            </div>
          )}

          {/* Loading Indicator Spinner */}
          {loading && (
            <div className="flex flex-col items-center justify-center text-center py-16 space-y-2 text-slate-400 font-mono" id="loader-view">
              <div className="h-8 w-8 rounded-full border-3 border-brand-navy/20 border-t-brand-navy animate-spin" />
              <p className="text-[10px] tracking-widest uppercase font-semibold">Synchronizing systems...</p>
            </div>
          )}

          {!loading && (
            <div className="animate-fade-in">
              
              {/* TAB 1: DASHBOARD METRICS */}
              {activeTab === 'dashboard' && (
                <div className="space-y-8" id="sub-dashboard-metrics">
                  
                  {/* Stats Grid */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
                    <div className="bg-white border border-slate-200 p-6 rounded-3xl flex items-center justify-between shadow-xs">
                      <div>
                        <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Total Lecturers</span>
                        <p className="text-3xl font-black text-brand-navy mt-1">{metrics?.lecturersCount || 0}</p>
                      </div>
                      <div className="h-12 w-12 rounded-2xl bg-brand-navy/5 text-brand-navy flex items-center justify-center">
                        <Users className="h-5 w-5" />
                      </div>
                    </div>

                    <div className="bg-white border border-slate-200 p-6 rounded-3xl flex items-center justify-between shadow-xs">
                      <div>
                        <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Total Students</span>
                        <p className="text-3xl font-black text-brand-navy mt-1">{metrics?.studentsCount || 0}</p>
                      </div>
                      <div className="h-12 w-12 rounded-2xl bg-brand-orange/5 text-brand-orange flex items-center justify-center">
                        <UserSquare2 className="h-5 w-5" />
                      </div>
                    </div>

                    <div className="bg-white border border-slate-200 p-6 rounded-3xl flex items-center justify-between shadow-xs">
                      <div>
                        <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Active Classroom Modules</span>
                        <p className="text-3xl font-black text-brand-navy mt-1">{metrics?.classroomsCount || classroomsList.length || 0}</p>
                      </div>
                      <div className="h-12 w-12 rounded-2xl bg-slate-100 text-slate-700 flex items-center justify-center">
                        <BookOpen className="h-5 w-5" />
                      </div>
                    </div>

                    <div className="bg-white border border-slate-200 p-6 rounded-3xl flex items-center justify-between shadow-xs">
                      <div>
                        <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Global Assignments</span>
                        <p className="text-3xl font-black text-brand-navy mt-1">{metrics?.assignmentsCount || assignmentsList.length || 0}</p>
                      </div>
                      <div className="h-12 w-12 rounded-2xl bg-slate-100 text-slate-700 flex items-center justify-center">
                        <FileSpreadsheet className="h-5 w-5" />
                      </div>
                    </div>
                  </div>

                  {/* Welcoming bento cell */}
                  <div className="bg-brand-navy text-white rounded-3xl p-6 md:p-8 flex flex-col md:flex-row items-center justify-between border-b-6 border-brand-orange relative overflow-hidden shadow-md">
                    <div className="absolute top-0 right-0 h-40 w-40 rounded-full bg-white/5 blur-xl pointer-events-none" />
                    <div className="z-10 text-center md:text-left space-y-2">
                      <span className="px-2.5 py-1 bg-brand-orange/30 text-brand-orange text-[9px] font-mono tracking-widest font-black uppercase rounded-lg">Operational Access Tier</span>
                      <h3 className="text-xl md:text-2xl font-black tracking-tight leading-tight mt-1">Hello, standard staff administrator.</h3>
                      <p className="text-xs text-white/75 max-w-lg font-medium">As a System Administrator, you are empowered with localized administrative access to manage JIT Connect lecture registries, classrooms, assignments, and student rosters.</p>
                    </div>
                    <div className="mt-4 md:mt-0 z-10">
                      <button 
                        id="lec-modal-shortcut"
                        onClick={() => { setActiveTab('lecturers'); setShowCreateLecturerModal(true); }}
                        className="px-5 py-3 rounded-2xl bg-brand-orange hover:bg-brand-orange/95 text-white text-xs font-bold shadow-md tracking-wide font-mono uppercase flex items-center space-x-1.5 transition"
                      >
                        <Plus className="h-4 w-4" />
                        <span>Register New Lecturer</span>
                      </button>
                    </div>
                  </div>

                </div>
              )}

              {/* TAB 2: LECTURERS REGISTER */}
              {activeTab === 'lecturers' && (
                <div className="space-y-6" id="sub-lecturer-registry">
                  
                  {/* Registry Header Toolbar */}
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div className="relative flex-1 max-w-md">
                      <Search className="absolute left-4 top-3.5 h-4.5 w-4.5 text-slate-400" />
                      <input 
                        type="text" 
                        value={lecturerSearch}
                        onChange={(e) => setLecturerSearch(e.target.value)}
                        placeholder="Search lecturers by name or primary email..."
                        className="w-full bg-white border border-slate-200 pl-11 pr-4 py-3 rounded-2xl text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-brand-navy/10 placeholder-slate-400 transition shadow-xs"
                      />
                    </div>

                    <div className="flex items-center space-x-3 shrink-0">
                      <select
                        id="lecturer-dept-filter"
                        value={lecturerFilterDept}
                        onChange={(e) => setLecturerFilterDept(e.target.value)}
                        className="bg-white border border-slate-200 px-4 py-3 rounded-2xl text-xs font-semibold focus:outline-none transition shadow-xs"
                      >
                        <option value="all">All Departments</option>
                        {lecturerDepartments.map(d => (
                          <option key={d} value={d}>{d}</option>
                        ))}
                      </select>

                      <button
                        id="register-lecturer-modal-btn"
                        onClick={() => {
                          setLecCreationFeedback(null);
                          setShowCreateLecturerModal(true);
                        }}
                        className="px-5 py-3 rounded-2xl bg-brand-navy hover:bg-brand-navy/95 text-white text-xs font-bold tracking-wide font-mono uppercase flex items-center space-x-1.5 transition shadow-sm border border-brand-navy"
                      >
                        <Plus className="h-4 w-4" />
                        <span>Register Lecturer</span>
                      </button>
                    </div>
                  </div>

                  {/* Lecturer Table List */}
                  <div className="bg-white border border-slate-200 rounded-3xl overflow-hidden shadow-xs">
                    <div className="overflow-x-auto">
                      <table className="w-full text-left border-collapse">
                        <thead>
                          <tr className="bg-slate-50 border-b border-slate-200 text-[10px] font-mono uppercase tracking-widest text-slate-500 font-bold">
                            <th className="py-4.5 px-6">Faculty Member</th>
                            <th className="py-4.5 px-6">Academic Domain</th>
                            <th className="py-4.5 px-6">Security Access</th>
                            <th className="py-4.5 px-6">Status Indicator</th>
                            <th className="py-4.5 px-6 text-right">Administrative</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-150 text-xs font-medium">
                          {paginatedLecturers.length === 0 ? (
                            <tr>
                              <td colSpan={5} className="py-12 text-center text-slate-400 font-mono italic">
                                No registered lecturing accounts discovered.
                              </td>
                            </tr>
                          ) : (
                            paginatedLecturers.map(lecturer => (
                              <tr key={lecturer.id} className="hover:bg-slate-50/50 transition duration-150">
                                <td className="py-4 px-6">
                                  <div className="flex items-center space-x-3">
                                    <div className="h-9 w-9 bg-slate-100 border border-slate-250 rounded-xl text-slate-600 font-bold flex items-center justify-center uppercase shadow-xs">
                                      {lecturer.name.substring(0, 2)}
                                    </div>
                                    <div>
                                      <p className="font-bold text-slate-800 leading-tight">{lecturer.name}</p>
                                      <p className="text-[10px] font-medium font-mono text-slate-400 truncate mt-0.5">{lecturer.email}</p>
                                    </div>
                                  </div>
                                </td>
                                <td className="py-4 px-6 text-slate-600">{lecturer.department || 'ICT Department'}</td>
                                <td className="py-4 px-6">
                                  <span className="px-2.5 py-1 bg-slate-100 border border-slate-200 text-slate-600 rounded-lg text-[10px] font-mono uppercase font-bold">
                                    Faculty Roster
                                  </span>
                                </td>
                                <td className="py-4 px-6">
                                  <span className={`px-2.5 py-1 rounded-lg text-[10px] font-mono uppercase font-bold inline-flex items-center space-x-1 border ${lecturer.status === 'suspended' ? 'bg-rose-50 text-rose-700 border-rose-200' : 'bg-emerald-50 text-emerald-700 border-emerald-200'}`}>
                                    <span className={`h-1.5 w-1.5 rounded-full mr-1 ${lecturer.status === 'suspended' ? 'bg-rose-500' : 'bg-emerald-500'}`} />
                                    {lecturer.status || 'active'}
                                  </span>
                                </td>
                                <td className="py-4 px-6 text-right">
                                  <div className="flex items-center justify-end space-x-2">
                                    <button
                                      id={`btn-edit-lec-${lecturer.id}`}
                                      onClick={() => {
                                        setEditingUser(lecturer);
                                        setEditName(lecturer.name);
                                        setEditEmail(lecturer.email);
                                        setEditDept(lecturer.department || 'ICT Department');
                                        setEditRole('lecturer');
                                        setEditStatus(lecturer.status || 'active');
                                      }}
                                      className="p-2 border border-slate-200 rounded-xl bg-white hover:bg-slate-50 text-slate-600 hover:text-brand-navy shadow-xs transition"
                                      title="Edit details"
                                    >
                                      <Edit3 className="h-4 w-4" />
                                    </button>
                                    <button
                                      id={`btn-status-lec-${lecturer.id}`}
                                      onClick={() => toggleUserStatus(lecturer)}
                                      className={`px-3 py-2 border rounded-xl shadow-xs text-xs font-semibold tracking-wide uppercase transition ${lecturer.status === 'suspended' ? 'border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100/80 font-mono' : 'border-rose-250 bg-rose-50 text-rose-700 hover:bg-rose-100/80 font-mono'}`}
                                    >
                                      {lecturer.status === 'suspended' ? 'Re-activate' : 'Suspend'}
                                    </button>
                                  </div>
                                </td>
                              </tr>
                            ))
                          )}
                        </tbody>
                      </table>
                    </div>

                    {/* Pagination control */}
                    {lecturerTotalPages > 1 && (
                      <div className="bg-slate-50 border-t border-slate-200 p-4.5 flex items-center justify-between text-xs font-medium text-slate-500">
                        <p>Showing {(lecturerCurrentPage-1)*lecturerItemsPerPage+1} - {Math.min(lecturerCurrentPage*lecturerItemsPerPage, filteredLecturers.length)} of {filteredLecturers.length} lecturers discovered</p>
                        <div className="flex items-center space-x-1">
                          <button 
                            id="lec-prev-page"
                            disabled={lecturerCurrentPage === 1}
                            onClick={() => setLecturerCurrentPage(prev => Math.max(prev-1, 1))}
                            className="p-1.5 border border-slate-250 rounded-lg hover:bg-slate-100 disabled:opacity-40 disabled:hover:bg-transparent transition"
                          >
                            <ChevronLeft className="h-4 w-4" />
                          </button>
                          <span className="px-2 font-bold font-mono text-slate-800">{lecturerCurrentPage} / {lecturerTotalPages}</span>
                          <button 
                            id="lec-next-page"
                            disabled={lecturerCurrentPage === lecturerTotalPages}
                            onClick={() => setLecturerCurrentPage(prev => Math.min(prev+1, lecturerTotalPages))}
                            className="p-1.5 border border-slate-250 rounded-lg hover:bg-slate-100 disabled:opacity-40 disabled:hover:bg-transparent transition"
                          >
                            <ChevronRight className="h-4 w-4" />
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* TAB 3: STUDENTS LIST */}
              {activeTab === 'students' && (
                <div className="space-y-6" id="sub-students-registry">
                  
                  {/* Registry Header Toolbar */}
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div className="relative flex-1 max-w-md">
                      <Search className="absolute left-4 top-3.5 h-4.5 w-4.5 text-slate-400" />
                      <input 
                        type="text" 
                        value={studentSearch}
                        onChange={(e) => setStudentSearch(e.target.value)}
                        placeholder="Search student profiles by full name or email..."
                        className="w-full bg-white border border-slate-200 pl-11 pr-4 py-3 rounded-2xl text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-brand-navy/10 placeholder-slate-400 transition shadow-xs"
                      />
                    </div>

                    <div className="flex items-center space-x-3 shrink-0">
                      <select
                        id="student-dept-filter"
                        value={studentFilterDept}
                        onChange={(e) => setStudentFilterDept(e.target.value)}
                        className="bg-white border border-slate-200 px-4 py-3 rounded-2xl text-xs font-semibold focus:outline-none transition shadow-xs"
                      >
                        <option value="all">All Academic Departments</option>
                        {studentDepartments.map(d => (
                          <option key={d} value={d}>{d}</option>
                        ))}
                      </select>
                    </div>
                  </div>

                  {/* Student Table List */}
                  <div className="bg-white border border-slate-200 rounded-3xl overflow-hidden shadow-xs">
                    <div className="overflow-x-auto">
                      <table className="w-full text-left border-collapse">
                        <thead>
                          <tr className="bg-slate-50 border-b border-slate-200 text-[10px] font-mono uppercase tracking-widest text-slate-500 font-bold">
                            <th className="py-4.5 px-6">Student Academic Profile</th>
                            <th className="py-4.5 px-6">Department</th>
                            <th className="py-4.5 px-6">Security Access</th>
                            <th className="py-4.5 px-6">Status Indicator</th>
                            <th className="py-4.5 px-6 text-right">Platform</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-150 text-xs font-medium">
                          {paginatedStudents.length === 0 ? (
                            <tr>
                              <td colSpan={5} className="py-12 text-center text-slate-400 font-mono italic">
                                No registered student credentials found.
                              </td>
                            </tr>
                          ) : (
                            paginatedStudents.map(student => (
                              <tr key={student.id} className="hover:bg-slate-50/50 transition duration-150">
                                <td className="py-4 px-6">
                                  <div className="flex items-center space-x-3">
                                    <div className="h-9 w-9 bg-slate-100 border border-slate-250 rounded-xl text-slate-600 font-bold flex items-center justify-center uppercase shadow-xs">
                                      {student.name.substring(0, 2)}
                                    </div>
                                    <div>
                                      <p className="font-bold text-slate-800 leading-tight">{student.name}</p>
                                      <p className="text-[10px] font-medium font-mono text-slate-400 truncate mt-0.5">{student.email}</p>
                                    </div>
                                  </div>
                                </td>
                                <td className="py-4 px-6 text-slate-600">{student.department || 'ICT'}</td>
                                <td className="py-4 px-6">
                                  <span className="px-2.5 py-1 bg-slate-100 border border-slate-200 text-slate-600 rounded-lg text-[10px] font-mono uppercase font-bold">
                                    Student Roster
                                  </span>
                                </td>
                                <td className="py-4 px-6">
                                  <span className={`px-2.5 py-1 rounded-lg text-[10px] font-mono uppercase font-bold inline-flex items-center space-x-1 border ${student.status === 'suspended' ? 'bg-rose-50 text-rose-700 border-rose-200' : 'bg-emerald-50 text-emerald-700 border-emerald-200'}`}>
                                    <span className={`h-1.5 w-1.5 rounded-full mr-1 ${student.status === 'suspended' ? 'bg-rose-500' : 'bg-emerald-500'}`} />
                                    {student.status || 'active'}
                                  </span>
                                </td>
                                <td className="py-4 px-6 text-right">
                                  <div className="flex items-center justify-end space-x-2">
                                    <button
                                      id={`btn-edit-std-${student.id}`}
                                      onClick={() => {
                                        setEditingUser(student);
                                        setEditName(student.name);
                                        setEditEmail(student.email);
                                        setEditDept(student.department || 'ICT');
                                        setEditRole('student');
                                        setEditStatus(student.status || 'active');
                                      }}
                                      className="p-2 border border-slate-200 rounded-xl bg-white hover:bg-slate-50 text-slate-600 hover:text-brand-navy shadow-xs transition"
                                      title="Edit details"
                                    >
                                      <Edit3 className="h-4 w-4" />
                                    </button>
                                    <button
                                      id={`btn-status-std-${student.id}`}
                                      onClick={() => toggleUserStatus(student)}
                                      className={`px-3 py-2 border rounded-xl shadow-xs text-xs font-semibold tracking-wide uppercase transition ${student.status === 'suspended' ? 'border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100/80 font-mono' : 'border-rose-250 bg-rose-50 text-rose-700 hover:bg-rose-100/80 font-mono'}`}
                                    >
                                      {student.status === 'suspended' ? 'Re-activate' : 'Suspend'}
                                    </button>
                                  </div>
                                </td>
                              </tr>
                            ))
                          )}
                        </tbody>
                      </table>
                    </div>

                    {/* Pagination controls */}
                    {studentTotalPages > 1 && (
                      <div className="bg-slate-50 border-t border-slate-200 p-4.5 flex items-center justify-between text-xs font-medium text-slate-500">
                        <p>Showing {(studentCurrentPage-1)*studentItemsPerPage+1} - {Math.min(studentCurrentPage*studentItemsPerPage, filteredStudents.length)} of {filteredStudents.length} students discovered</p>
                        <div className="flex items-center space-x-1">
                          <button 
                            id="std-prev-page"
                            disabled={studentCurrentPage === 1}
                            onClick={() => setStudentCurrentPage(prev => Math.max(prev-1, 1))}
                            className="p-1.5 border border-slate-250 rounded-lg hover:bg-slate-100 disabled:opacity-40 disabled:hover:bg-transparent transition"
                          >
                            <ChevronLeft className="h-4 w-4" />
                          </button>
                          <span className="px-2 font-bold font-mono text-slate-800">{studentCurrentPage} / {studentTotalPages}</span>
                          <button 
                            id="std-next-page"
                            disabled={studentCurrentPage === studentTotalPages}
                            onClick={() => setStudentCurrentPage(prev => Math.min(prev+1, studentTotalPages))}
                            className="p-1.5 border border-slate-250 rounded-lg hover:bg-slate-100 disabled:opacity-40 disabled:hover:bg-transparent transition"
                          >
                            <ChevronRight className="h-4 w-4" />
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* TAB 4: CLASSROOMS VIEW */}
              {activeTab === 'classrooms' && (
                <div className="space-y-6" id="sub-classrooms-registry">
                  
                  {/* Table search toolbar */}
                  <div className="relative max-w-md">
                    <Search className="absolute left-4 top-3.5 h-4.5 w-4.5 text-slate-400" />
                    <input 
                      type="text" 
                      value={classSearch}
                      onChange={(e) => setClassSearch(e.target.value)}
                      placeholder="Search lecture classrooms by subject outline or room code..."
                      className="w-full bg-white border border-slate-200 pl-11 pr-4 py-3 rounded-2xl text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-brand-navy/10 placeholder-slate-400 transition shadow-xs"
                    />
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                    {classroomsList.filter(c => c.name.toLowerCase().includes(classSearch.toLowerCase()) || c.subject.toLowerCase().includes(classSearch.toLowerCase()) || c.room.toLowerCase().includes(classSearch.toLowerCase())).length === 0 ? (
                      <div className="col-span-full py-16 text-center text-slate-400 font-mono italic">
                        No responsive matching classroom workspaces loaded.
                      </div>
                    ) : (
                      classroomsList.filter(c => c.name.toLowerCase().includes(classSearch.toLowerCase()) || c.subject.toLowerCase().includes(classSearch.toLowerCase()) || c.room.toLowerCase().includes(classSearch.toLowerCase())).map(cClass => (
                        <div key={cClass.id} className="bg-white border border-slate-200 rounded-3xl p-6 flex flex-col justify-between hover:shadow-xs transition duration-200">
                          <div>
                            <span className="px-2.5 py-1 bg-brand-orange/15 text-brand-orange text-[9px] font-mono tracking-widest font-black uppercase rounded-lg">Class Code: {cClass.inviteCode}</span>
                            <h4 className="text-base font-black text-brand-navy tracking-tight mt-3">{cClass.name}</h4>
                            <p className="text-xs text-slate-500 font-medium mt-1">Topic: {cClass.subject}</p>
                            <p className="text-xs text-slate-500 font-mono font-medium mt-1">Class Location: Room {cClass.room}</p>
                          </div>
                          
                          <div className="pt-5 mt-5 border-t border-slate-150 flex items-center justify-between">
                            <span className="text-[10px] uppercase font-mono font-bold text-slate-400">Section Active</span>
                            <button
                              id={`delete-class-btn-${cClass.id}`}
                              onClick={() => handleDeleteClassroom(cClass.id, cClass.name)}
                              className="px-3.5 py-2 hover:bg-rose-50 border border-slate-200 hover:border-rose-200 rounded-xl text-rose-600 font-bold hover:text-rose-700 font-mono text-[10px] uppercase tracking-wider transition"
                            >
                              Purge Module
                            </button>
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              )}

              {/* TAB 5: ASSIGNMENTS REGISTER */}
              {activeTab === 'assignments' && (
                <div className="space-y-6" id="sub-assignments-registry">
                  
                  {/* Table search toolbar */}
                  <div className="relative max-w-md">
                    <Search className="absolute left-4 top-3.5 h-4.5 w-4.5 text-slate-400" />
                    <input 
                      type="text" 
                      value={assignSearch}
                      onChange={(e) => setAssignSearch(e.target.value)}
                      placeholder="Search assignment task guidelines..."
                      className="w-full bg-white border border-slate-200 pl-11 pr-4 py-3 rounded-2xl text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-brand-navy/10 placeholder-slate-400 transition"
                    />
                  </div>

                  <div className="bg-white border border-slate-200 rounded-3xl overflow-hidden shadow-xs">
                    <div className="overflow-x-auto">
                      <table className="w-full text-left border-collapse">
                        <thead>
                          <tr className="bg-slate-50 border-b border-slate-200 text-[10px] font-mono uppercase tracking-widest text-slate-500 font-bold">
                            <th className="py-4.5 px-6">Assignment Problem Title</th>
                            <th className="py-4.5 px-6">Target Module Class</th>
                            <th className="py-4.5 px-6">Deadlines Constraint</th>
                            <th className="py-4.5 px-6">Mark Value</th>
                            <th className="py-4.5 px-6 text-right">Platform</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-150 text-xs font-medium">
                          {assignmentsList.filter(a => a.title.toLowerCase().includes(assignSearch.toLowerCase())).length === 0 ? (
                            <tr>
                              <td colSpan={5} className="py-12 text-center text-slate-400 font-mono italic">
                                No classroom assignment items loaded.
                              </td>
                            </tr>
                          ) : (
                            assignmentsList.filter(a => a.title.toLowerCase().includes(assignSearch.toLowerCase())).map(assign => (
                              <tr key={assign.id} className="hover:bg-slate-50/50 transition">
                                <td className="py-4 px-6 text-slate-800 font-bold">{assign.title}</td>
                                <td className="py-4 px-6 text-slate-500">{assign.classroomName || 'Active Module'}</td>
                                <td className="py-4 px-6 font-mono text-slate-500">{assign.dueDate ? new Date(assign.dueDate).toLocaleDateString() : 'N/A'}</td>
                                <td className="py-4 px-6 font-semibold text-brand-navy">{assign.maxPoints || 100} Points</td>
                                <td className="py-4 px-6 text-right">
                                  <button
                                    id={`delete-assign-btn-${assign.id}`}
                                    onClick={() => handleDeleteAssignment(assign.id, assign.title)}
                                    className="px-3.5 py-2 hover:bg-rose-50 border border-slate-200 hover:border-rose-200 rounded-xl text-rose-600 font-bold hover:text-rose-700 font-mono text-[10px] uppercase tracking-wider transition"
                                  >
                                    Purge Workspace
                                  </button>
                                </td>
                              </tr>
                            ))
                          )}
                        </tbody>
                      </table>
                    </div>
                  </div>
                </div>
              )}

              {/* TAB 6: MY PROFILE VIEW */}
              {activeTab === 'profile' && (
                <div id="sub-profile-view">
                  <ProfilePage currentUser={currentUser} onProfileUpdate={onProfileUpdate} />
                </div>
              )}

            </div>
          )}
        </main>
      </div>

      {/* LECTURER ACCOUNT CREATION MODAL */}
      {showCreateLecturerModal && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 z-50 animate-fade-in" id="register-lecturer-modal">
          <div className="bg-white rounded-3xl max-w-lg w-full overflow-hidden shadow-2xl border border-slate-100 flex flex-col max-h-[90vh]">
            <div className="p-6 border-b border-slate-200 flex items-center justify-between bg-brand-navy text-white">
              <div className="flex items-center space-x-3">
                <JITLogo size={32} showText={false} light={true} />
                <div>
                  <h3 className="font-black text-base">New Lecturer Registration</h3>
                  <p className="text-[10px] font-mono text-brand-orange uppercase font-bold mt-1">Operational Module Registration</p>
                </div>
              </div>
              <button 
                id="close-lec-modal-btn"
                onClick={() => {
                  setShowCreateLecturerModal(false);
                  setLecCreationFeedback(null);
                }} 
                className="text-white/80 hover:text-white text-lg focus:outline-none"
              >
                ✕
              </button>
            </div>

            <div className="p-6 md:p-8 overflow-y-auto space-y-6">
              
              {!lecCreationFeedback ? (
                <form onSubmit={handleCreateLecturerSubmit} className="space-y-5" id="create-lecturer-form">
                  <div className="space-y-1.5">
                    <label className="text-xs font-semibold text-slate-500 uppercase tracking-wider block">Full Name of Faculty Member</label>
                    <input
                      type="text"
                      required
                      placeholder="e.g. Dr. Jane Smith"
                      value={newLecName}
                      onChange={(e) => setNewLecName(e.target.value)}
                      className="w-full px-4 py-3 border border-slate-200 rounded-2xl text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-brand-navy/10 placeholder-slate-400 transition"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-xs font-semibold text-slate-500 uppercase tracking-wider block font-mono">Lecturer Primary Business Email</label>
                    <input
                      type="email"
                      required
                      placeholder="e.g. janesmith@jit.edu"
                      value={newLecEmail}
                      onChange={(e) => setNewLecEmail(e.target.value)}
                      className="w-full px-4 py-3 border border-slate-200 rounded-2xl text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-brand-navy/10 placeholder-slate-400 transition"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-xs font-semibold text-slate-500 uppercase tracking-wider block">Department Assignment Domain</label>
                    <select
                      value={newLecDept}
                      onChange={(e) => setNewLecDept(e.target.value)}
                      className="w-full px-4 py-3 border border-slate-200 rounded-2xl text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-brand-navy/10 transition bg-white"
                    >
                      <option value="ICT Department">ICT Department</option>
                      <option value="Mechanical Department">Mechanical Department</option>
                      <option value="Electrical Department">Electrical Department</option>
                      <option value="General Science Department">General Science Department</option>
                    </select>
                  </div>

                  <p className="text-[10px] leading-relaxed text-slate-400 font-medium">
                    Note: A temporary secure academic access key will be auto-generated. Safe mail rules automatically record the temporary passcode in JIT outboxes.
                  </p>

                  <div className="pt-2 flex items-center justify-end space-x-3">
                    <button
                      type="button"
                      id="cancel-lec-reg-btn"
                      onClick={() => setShowCreateLecturerModal(false)}
                      className="px-5 py-3 rounded-2xl border border-slate-200 text-slate-600 hover:text-slate-800 hover:bg-slate-50 text-xs font-bold font-mono uppercase tracking-wide transition"
                    >
                      Discard
                    </button>
                    <button
                      type="submit"
                      id="submit-lec-reg-btn"
                      disabled={creatingLecturer}
                      className="px-6 py-3 rounded-2xl bg-brand-orange hover:bg-brand-orange/95 text-white disabled:opacity-40 text-xs font-bold tracking-wide font-mono uppercase transition flex items-center space-x-1.5 shadow-sm"
                    >
                      {creatingLecturer ? 'Provisioning...' : 'Provision Account'}
                    </button>
                  </div>
                </form>
              ) : (
                <div className="space-y-5 text-center py-4" id="lecturer-creation-result">
                  {lecCreationFeedback.success ? (
                    <>
                      <div className="mx-auto h-12 w-12 rounded-full bg-emerald-50 text-emerald-600 flex items-center justify-center border border-emerald-100">
                        <CheckCircle className="h-6 w-6" />
                      </div>
                      <div className="space-y-2">
                        <h4 className="text-base font-black text-slate-800">Faculty Registered!</h4>
                        <p className="text-xs text-slate-500 max-w-sm mx-auto font-medium leading-relaxed">
                          The lecture account has been stored in campus registries safely.
                        </p>
                      </div>

                      <div className="bg-slate-50 border border-slate-200 rounded-2xl p-5 text-left space-y-3 font-mono">
                        <div>
                          <p className="text-[10px] text-slate-400 uppercase font-black tracking-wider leading-none">University Email ID</p>
                          <p className="text-xs font-bold text-slate-800 mt-1 leading-none">{lecCreationFeedback.email}</p>
                        </div>
                        <div>
                          <p className="text-[10px] text-slate-400 uppercase font-make tracking-wider leading-none">Temporary Credentials Pass</p>
                          <p className="text-sm font-bold text-brand-orange mt-1.5 leading-none select-all">{lecCreationFeedback.tempPass}</p>
                        </div>
                      </div>

                      <button
                        id="lec-result-done"
                        onClick={() => {
                          setShowCreateLecturerModal(false);
                          setLecCreationFeedback(null);
                        }}
                        className="w-full py-3.5 rounded-2xl bg-brand-navy hover:bg-brand-navy/95 text-white text-xs font-bold tracking-wide font-mono uppercase transition"
                      >
                        Accept & Terminate
                      </button>
                    </>
                  ) : (
                    <>
                      <div className="mx-auto h-12 w-12 rounded-full bg-rose-50 text-rose-600 flex items-center justify-center border border-rose-100 animate-pulse">
                        <AlertTriangle className="h-6 w-6" />
                      </div>
                      <div className="space-y-2">
                        <h4 className="text-base font-black text-slate-800">Registration Failed</h4>
                        <p className="text-xs text-rose-700 font-bold leading-relaxed max-w-sm mx-auto">
                          {lecCreationFeedback.error}
                        </p>
                      </div>
                      <button
                        id="lec-result-retry"
                        onClick={() => setLecCreationFeedback(null)}
                        className="w-full py-3.5 border border-slate-250 rounded-2xl text-slate-600 font-bold text-xs uppercase font-mono tracking-wide transition"
                      >
                        Adjust & Retry
                      </button>
                    </>
                  )}
                </div>
              )}

            </div>
          </div>
        </div>
      )}

      {/* EDIT ROSTER USER MODAL */}
      {editingUser && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 z-50 animate-fade-in" id="edit-user-modal">
          <div className="bg-white rounded-3xl max-w-md w-full overflow-hidden shadow-2xl border border-slate-100">
            <div className="p-6 border-b border-slate-250 flex items-center justify-between bg-brand-navy text-white">
              <h3 className="font-black text-base uppercase font-mono tracking-wide">Edit Registry details</h3>
              <button 
                id="close-edit-modal-btn"
                onClick={() => setEditingUser(null)} 
                className="text-white/80 hover:text-white focus:outline-none"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleUpdateUser} className="p-6 space-y-4" id="edit-user-form">
              <div className="space-y-1.5">
                <label className="text-[10px] font-mono tracking-widest uppercase text-slate-400 font-bold block">Full Legal Name</label>
                <input
                  type="text"
                  required
                  value={editName}
                  onChange={(e) => setEditName(e.target.value)}
                  className="w-full px-4 py-2.5 border border-slate-200 rounded-xl text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-brand-navy/10"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-[10px] font-mono tracking-widest uppercase text-slate-400 font-bold block">Academic Email ID</label>
                <input
                  type="email"
                  required
                  value={editEmail}
                  onChange={(e) => setEditEmail(e.target.value)}
                  className="w-full px-4 py-2.5 border border-slate-200 rounded-xl text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-brand-navy/10"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-[10px] font-mono tracking-widest uppercase text-slate-400 font-bold block">Assigned Section Domain</label>
                <input
                  type="text"
                  value={editDept}
                  onChange={(e) => setEditDept(e.target.value)}
                  className="w-full px-4 py-2.5 border border-slate-200 rounded-xl text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-brand-navy/10"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-[10px] font-mono tracking-widest uppercase text-slate-400 font-bold block">Authorized Portal Status</label>
                <select
                  value={editStatus}
                  onChange={(e) => setEditStatus(e.target.value as any)}
                  className="w-full px-4 py-2.5 border border-slate-200 rounded-xl text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-brand-navy/10 bg-white"
                >
                  <option value="active">Active System Roster</option>
                  <option value="suspended">Suspended system Account</option>
                </select>
              </div>

              <div className="pt-3 flex items-center justify-end space-x-2">
                <button
                  type="button"
                  id="cancel-edit-btn"
                  onClick={() => setEditingUser(null)}
                  className="px-4 py-2.5 border border-slate-250 rounded-xl text-slate-600 hover:bg-slate-50 text-xs font-bold font-mono uppercase"
                >
                  Discard
                </button>
                <button
                  type="submit"
                  id="submit-edit-btn"
                  className="px-5 py-2.5 bg-brand-orange hover:bg-brand-orange/95 text-white rounded-xl text-xs font-bold font-mono uppercase shadow-sm"
                >
                  Save Modifications
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

    </div>
  );
}
