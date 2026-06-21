/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import express from 'express';
import path from 'path';
import crypto from 'crypto';
import nodemailer from 'nodemailer';
import { createServer as createViteServer } from 'vite';
import dotenv from 'dotenv';
import {
  User,
  Classroom,
  Assignment,
  Submission,
  Resource,
  Announcement,
  Comment,
  Message,
  Notification,
  JITStats,
  AuditLog
} from './src/types';

dotenv.config();


// Password Security and Support Utilities
function hashPassword(password: string): string {
  return crypto.createHash('sha256').update(password).digest('hex');
}

// In-Memory password storage mapping
let userPasswords: { [email: string]: string } = {
  'fedrickfaustine79@gmail.com': hashPassword(process.env.DEFAULT_SUPER_ADMIN_PASSWORD || 'Admin@123'),
  'fjdigtech17@gmail.com': hashPassword(process.env.DEFAULT_ADMIN_PASSWORD || 'fjdigtech1712')
};


// Simulated outbox log for security audits and verification of sent lecturer/user emails
let simulatedEmails: { id: string; to: string; subject: string; body: string; sentAt: string; smtpStatus: string }[] = [];

// SMTP production config structure
let smtpConfig = {
  host: process.env.SMTP_HOST || 'smtp.gmail.com',
  port: parseInt(process.env.SMTP_PORT || '465'),
  secure: true,
  auth: {
    user: process.env.SMTP_USER || '',
    pass: process.env.SMTP_PASS || ''
  },
  from: process.env.SMTP_FROM || 'no-reply@jit.edu'
};

// Security Audit Log storage array
let auditLogs: AuditLog[] = [
  {
    id: `log-init-${Date.now()}`,
    action: 'JIT Connect Core Engine initialized completely clean of fake data.',
    userAffected: 'Global Ecosystem',
    adminPerforming: 'System Core Engine',
    timestamp: new Date().toISOString()
  }
];

// In-Memory Database State - Cleared of demo mock data, ready for professional staging
let users: User[] = [
  {
    id: 'u-admin-2',
    name: 'Fedrick Faustine',
    email: 'fedrickfaustine79@gmail.com',
    role: 'super_admin',
    department: 'IT Operations',
    joinedAt: '2026-02-15T09:30:00Z',
    isOnline: false,
    avatar: '',
    status: 'active'
  },
  {
    id: 'u-super-admin-f',
    name: 'JIT Primary Admin',
    email: 'fjdigtech17@gmail.com',
    role: 'admin',
    department: 'Administration Operations',
    joinedAt: '2026-06-03T08:00:00Z',
    isOnline: false,
    avatar: '',
    status: 'active'
  }
];

let classrooms: Classroom[] = [];
let classroomStudents: { [key: string]: string[] } = {};
let assignments: Assignment[] = [];
let submissions: Submission[] = [];
let virtualFileStore: { [key: string]: { name: string; content: string; mimeType: string; size: string } } = {};
let resources: Resource[] = [];
let announcements: Announcement[] = [];
let messages: Message[] = [];
let notifications: Notification[] = [];

// Helper to check user roles and permissions
async function startServer() {
  const app = express();

  const PORT = process.env.PORT ? parseInt(process.env.PORT, 10) : 3000;

  // ------------------------------
  // Validation & Configuration
  // ------------------------------
  const API_BASE_URL = process.env.API_BASE_URL;
  if (process.env.NODE_ENV === 'production') {
    if (!API_BASE_URL) {
      console.error('[CONFIG ERROR] NODE_ENV=production requires API_BASE_URL.');
      // Do not crash the server because the API can still work,
      // but log loudly so deployment is fixed.
    }
  }


  // Body Parsing configuration (support rich base64 file attachments)
  app.use(express.json({ limit: '50mb' }));
  app.use(express.urlencoded({ limit: '50mb', extended: true }));


  // ==========================================
  // Security Headers, CORS, and API Routing
  // ==========================================

  // CORS configuration
  const corsOrigin = process.env.CORS_ORIGIN || '*';
  const corsOptions = {
    origin: corsOrigin === '*' ? true : corsOrigin,
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization'],
  };

  // Lazy import to avoid changing dependency list if not needed
  // eslint-disable-next-line @typescript-eslint/no-var-requires
  const cors = require('cors');
  app.use(cors(corsOptions));

  // Health checks should never be cached
  app.disable('etag');

  // If request is to an API route, make sure OPTIONS preflights are handled
  app.options('/api/*', (req: any, res: any) => {
    res.sendStatus(204);
  });

  // ==========================================
  // API ROUTING ENDPOINTS
  // ==========================================


  // ------------------------------
  // Health check
  // ------------------------------
  app.get('/api/health', (req, res) => {
    res.status(200).json({
      ok: true,
      timestamp: new Date().toISOString(),
      service: 'jit-connect',
    });
  });

  // ------------------------------
  // Authentication Endpoints
  // ------------------------------
  app.post('/api/auth/login', (req, res) => {

    try {
      const { email, password } = req.body;
      if (!email || !password) {
        return res.status(400).json({ 
          success: false, 
          message: 'Email and password are required parameters.',
          error: 'Email and password are required parameters.'
        });
      }

      const user = users.find(u => u.email.toLowerCase() === email.toLowerCase().trim());
      if (!user) {
        return res.status(401).json({ 
          success: false, 
          message: 'Invalid credentials',
          error: 'User does not exist with this credential.' 
        });
      }

      if (user.status === 'suspended') {
        return res.status(403).json({ 
          success: false, 
          message: 'This campus account is currently suspended. Please contact the JIT Connect Super Admin.',
          error: 'This campus account is currently suspended. Please contact the JIT Connect Super Admin.' 
        });
      }

      // Hash verify entry passcode
      const inputHash = hashPassword(password);
      const correctHash = userPasswords[user.email.toLowerCase()];

      if (!correctHash || inputHash !== correctHash) {
        return res.status(401).json({ 
          success: false, 
          message: 'Invalid credentials', 
          error: 'Invalid authorized passcode entered.' 
        });
      }

      // Set user as online
      user.isOnline = true;
      user.lastLoginAt = new Date().toISOString();

      return res.json({
        success: true,
        user,
        token: `jit_token_${user.id}_${Date.now()}`
      });
    } catch (routeErr: any) {
      console.error('[CRITICAL] Exception inside login API endpoint:', routeErr);
      return res.status(500).json({
        success: false,
        message: routeErr.message || 'Internal server route exception',
        error: routeErr.message || 'Internal server route exception'
      });
    }
  });

  app.post('/api/auth/register', (req, res) => {
    const { name, email, password, department } = req.body;
    if (!name || !email || !password) {
      return res.status(400).json({ error: 'Name, email, and password are required to register.' });
    }

    const lowerEmail = email.toLowerCase().trim();
    if (users.find(u => u.email.toLowerCase() === lowerEmail)) {
      return res.status(409).json({ error: 'An account has already been initialized under this email.' });
    }

    // Registrations automatically become student by default
    const newUser: User = {
      id: `u-${Math.random().toString(36).substring(2, 9)}`,
      name,
      email: lowerEmail,
      role: 'student', // Default forced role
      department: department || 'General Academics',
      joinedAt: new Date().toISOString(),
      isOnline: true,
      lastLoginAt: new Date().toISOString(),
      avatar: "",
      status: 'active'
    };

    users.push(newUser);
    userPasswords[lowerEmail] = hashPassword(password);

    // Audit trace registration
    auditLogs.push({
      id: `log-${Math.random().toString(36).substring(2, 9)}`,
      action: 'Student Self-Registration',
      userAffected: `${name} (${lowerEmail})`,
      adminPerforming: 'Public Portal',
      timestamp: new Date().toISOString()
    });

    return res.status(201).json({
      token: `jit_token_${newUser.id}_${Date.now()}`,
      user: newUser
    });
  });

  app.post('/api/auth/change-password', (req, res) => {
    const { userId, currentPassword, newPassword } = req.body;
    if (!userId || !newPassword) {
      return res.status(400).json({ error: 'User ID and standard new password are required.' });
    }

    const user = users.find(u => u.id === userId);
    if (!user) {
      return res.status(404).json({ error: 'User profile not found.' });
    }

    const emailKey = user.email.toLowerCase();
    const correctHash = userPasswords[emailKey];

    if (currentPassword) {
      const inputCurrentHash = hashPassword(currentPassword);
      if (correctHash && inputCurrentHash !== correctHash) {
        return res.status(400).json({ error: 'Current password verification failed. Please enter the correct password.' });
      }
    }

    // Apply password update
    userPasswords[emailKey] = hashPassword(newPassword);
    user.mustChangePassword = false;

    // Audit log password update
    auditLogs.push({
      id: `log-${Math.random().toString(36).substring(2, 9)}`,
      action: 'Direct Password Changed',
      userAffected: `${user.name} (${user.email})`,
      adminPerforming: 'Self Logged User',
      timestamp: new Date().toISOString()
    });

    return res.json({ success: true, user });
  });

  app.get('/api/users', (req, res) => {
    res.json(users);
  });

  app.post('/api/auth/profile/update', (req, res) => {
    const { userId, name, bio, department, avatar } = req.body;
    const user = users.find(u => u.id === userId);
    if (!user) {
      return res.status(404).json({ error: 'User profile not resolved in our system.' });
    }

    user.name = name || user.name;
    user.bio = bio !== undefined ? bio : user.bio;
    user.department = department || user.department;
    if (avatar !== undefined) {
      user.avatar = avatar;
    }

    return res.json({ success: true, user });
  });

  // 2. Classroom Management Endpoints
  app.get('/api/classrooms/:userId', (req, res) => {
    const { userId } = req.params;
    const user = users.find(u => u.id === userId);
    if (!user) return res.status(404).json({ error: 'User not found in data stores.' });

    if (user.role === 'lecturer') {
      const lecturerClasses = classrooms.filter(c => c.lecturerId === userId);
      return res.json(lecturerClasses);
    } else {
      // Find classes student has joined
      const joinedClasses = classrooms.filter(c => {
        const studentIds = classroomStudents[c.id] || [];
        return studentIds.includes(userId);
      });
      return res.json(joinedClasses);
    }
  });

  app.post('/api/classrooms/create', (req, res) => {
    const { name, subject, room, inviteCode, lecturerId } = req.body;
    if (!name || !subject || !inviteCode || !lecturerId) {
      return res.status(400).json({ error: 'Classroom title, subject catalog code, unique invite code, and lecturer ID are required.' });
    }

    const lecturer = users.find(u => u.id === lecturerId && u.role === 'lecturer');
    if (!lecturer) return res.status(401).json({ error: 'Only registered lecturers may provision classrooms.' });

    const trimmedInviteCode = inviteCode.trim().toUpperCase().replace(/\s+/g, '');
    if (!trimmedInviteCode) {
      return res.status(400).json({ error: 'A valid classroom invite code is required.' });
    }

    // Ensure codes are unique and validate duplicate codes properly
    const exists = classrooms.some(c => c.inviteCode.trim().toUpperCase() === trimmedInviteCode);
    if (exists) {
      return res.status(409).json({ error: 'This custom code is already in use by another classroom. Please enter a different, unique code.' });
    }

    const bannerPalettes = [
      'bg-indigo-950/20 border-indigo-200/50 text-brand-navy',
      'bg-slate-50 border-slate-250 text-brand-navy',
      'bg-blue-950/10 border-blue-200 text-brand-navy',
      'bg-emerald-950/10 border-emerald-200 text-brand-navy',
      'bg-zinc-50 border-zinc-200 text-brand-navy'
    ];
    const bannerColor = bannerPalettes[classrooms.length % bannerPalettes.length];

    const newClassroom: Classroom = {
      id: `c-${Math.random().toString(36).substring(2, 9)}`,
      name,
      subject,
      room: room || 'Virtual Room',
      inviteCode: trimmedInviteCode,
      lecturerId,
      lecturerName: lecturer.name,
      studentCount: 0,
      bannerColor
    };

    classrooms.push(newClassroom);
    classroomStudents[newClassroom.id] = [];

    return res.status(201).json(newClassroom);
  });

  app.post('/api/classrooms/join', (req, res) => {
    const { inviteCode, studentId } = req.body;
    if (!inviteCode || !studentId) {
      return res.status(400).json({ error: 'Class code and student identity required.' });
    }

    const trimmedInviteCode = inviteCode.trim().toUpperCase().replace(/\s+/g, '');
    const classroom = classrooms.find(c => c.inviteCode.trim().toUpperCase() === trimmedInviteCode);
    if (!classroom) {
      return res.status(404).json({ error: 'Academic classroom invite code not recognized.' });
    }

    const student = users.find(u => u.id === studentId && u.role === 'student');
    if (!student) {
      return res.status(401).json({ error: 'Only active students may register into classroom rosters.' });
    }

    if (!classroomStudents[classroom.id]) {
      classroomStudents[classroom.id] = [];
    }

    if (classroomStudents[classroom.id].includes(studentId)) {
      return res.status(409).json({ error: 'You are already registered inside this classroom roster.' });
    }

    classroomStudents[classroom.id].push(studentId);
    classroom.studentCount = classroomStudents[classroom.id].length;

    // Send notification
    notifications.push({
      id: `not-${Math.random().toString(36).substring(2, 9)}`,
      userId: studentId,
      title: 'Successfully Enrolled',
      description: `You have joined "${classroom.name}" with Dr. ${classroom.lecturerName}.`,
      type: 'announcement',
      classroomId: classroom.id,
      isRead: false,
      createdAt: new Date().toISOString()
    });

    return res.json({ success: true, classroom });
  });

  app.get('/api/classrooms/:classroomId/students', (req, res) => {
    const { classroomId } = req.params;
    const studentIds = classroomStudents[classroomId] || [];
    const classUsers = users.filter(u => studentIds.includes(u.id));
    res.json(classUsers);
  });

  // 3. Assignment Endpoints
  app.get('/api/classrooms/:classroomId/assignments', (req, res) => {
    const { classroomId } = req.params;
    const classAssignments = assignments.filter(a => a.classroomId === classroomId);
    res.json(classAssignments);
  });

  app.post('/api/assignments/create', (req, res) => {
    const { classroomId, title, description, deadline, maxPoints, fileData } = req.body;
    if (!classroomId || !title || !deadline || !maxPoints) {
      return res.status(400).json({ error: 'Class id, assignment title, due deadline, and max grade threshold are required.' });
    }

    const classroom = classrooms.find(c => c.id === classroomId);
    if (!classroom) return res.status(404).json({ error: 'Classroom not found.' });

    const newAssignmentId = `a-${Math.random().toString(36).substring(2, 9)}`;
    const resourcesList: { name: string; url: string; size: string }[] = [];

    if (fileData) {
      const fileId = `res-${Math.random().toString(36).substring(2, 9)}`;
      virtualFileStore[fileId] = {
        name: fileData.name,
        content: fileData.base64Content,
        mimeType: fileData.mimeType || 'application/octet-stream',
        size: fileData.size
      };
      resourcesList.push({
        name: fileData.name,
        url: `/api/files/download/${fileId}`,
        size: fileData.size
      });
    }

    const newAssignment: Assignment = {
      id: newAssignmentId,
      classroomId,
      title,
      description: description || '',
      deadline,
      maxPoints: parseInt(maxPoints),
      resources: resourcesList
    };

    assignments.push(newAssignment);

    // Alert all students in classroom
    const enrolledStudents = classroomStudents[classroomId] || [];
    enrolledStudents.forEach(stuId => {
      notifications.push({
        id: `not-${Math.random().toString(36).substring(2, 9)}`,
        userId: stuId,
        title: 'New Grade Assessment Uploaded',
        description: `Dr. ${classroom.lecturerName} published assignment "${title}". Check requirements!`,
        type: 'assignment',
        classroomId,
        isRead: false,
        createdAt: new Date().toISOString()
      });
    });

    return res.status(201).json(newAssignment);
  });

  // 4. Submissions & Grading Endpoints
  app.get('/api/assignments/:assignmentId/submissions', (req, res) => {
    const { assignmentId } = req.params;
    const subList = submissions.filter(s => s.assignmentId === assignmentId);
    res.json(subList);
  });

  app.get('/api/students/:studentId/submissions', (req, res) => {
    const { studentId } = req.params;
    const studentSubs = submissions.filter(s => s.studentId === studentId);
    res.json(studentSubs);
  });

  app.post('/api/submissions/upload', (req, res) => {
    const { assignmentId, studentId, studentName, fileData } = req.body;
    if (!assignmentId || !studentId || !fileData) {
      return res.status(400).json({ error: 'Assignment id, student identifier, and file attachment payload are required.' });
    }

    const assignment = assignments.find(a => a.id === assignmentId);
    if (!assignment) return res.status(404).json({ error: 'Target academic assignment is not active.' });

    // Check if double submission
    const existingIndex = submissions.findIndex(s => s.assignmentId === assignmentId && s.studentId === studentId);

    const fileId = `sub-${Math.random().toString(36).substring(2, 9)}`;
    virtualFileStore[fileId] = {
      name: fileData.name,
      content: fileData.base64Content,
      mimeType: fileData.mimeType || 'application/octet-stream',
      size: fileData.size
    };

    const newSubmission: Submission = {
      id: existingIndex >= 0 ? submissions[existingIndex].id : `s-${Math.random().toString(36).substring(2, 9)}`,
      assignmentId,
      assignmentTitle: assignment.title,
      classroomId: assignment.classroomId,
      studentId,
      studentName,
      submittedAt: new Date().toISOString(),
      fileName: fileData.name,
      fileUrl: `/api/files/download/${fileId}`,
      fileSize: fileData.size,
      status: 'pending'
    };

    if (existingIndex >= 0) {
      submissions[existingIndex] = newSubmission;
    } else {
      submissions.push(newSubmission);
    }

    return res.status(201).json(newSubmission);
  });

  app.post('/api/submissions/grade', (req, res) => {
    const { submissionId, grade, feedback } = req.body;
    if (!submissionId || grade === undefined) {
      return res.status(400).json({ error: 'Submission link and integer grade assessment values are mandatory.' });
    }

    const submission = submissions.find(s => s.id === submissionId);
    if (!submission) return res.status(404).json({ error: 'Target submission structure not resolved.' });

    const assignment = assignments.find(a => a.id === submission.assignmentId);
    if (!assignment) return res.status(404).json({ error: 'Associated assignment not found.' });

    submission.status = 'graded';
    submission.grade = parseFloat(grade);
    submission.feedback = feedback || '';

    // Alert the student
    notifications.push({
      id: `not-${Math.random().toString(36).substring(2, 9)}`,
      userId: submission.studentId,
      title: 'Grade Release Alert',
      description: `Your work in "${submission.assignmentTitle}" received a score of ${grade}/${assignment.maxPoints}. Feedback added.`,
      type: 'grade',
      classroomId: submission.classroomId,
      isRead: false,
      createdAt: new Date().toISOString()
    });

    return res.json({ success: true, submission });
  });

  // 5. Shared Materials / Class Resources Endpoints
  app.get('/api/classrooms/:classroomId/resources', (req, res) => {
    const { classroomId } = req.params;
    const classRes = resources.filter(r => r.classroomId === classroomId);
    res.json(classRes);
  });

  app.post('/api/resources/create', (req, res) => {
    const { classroomId, title, category, fileData, uploaderName } = req.body;
    if (!classroomId || !title || !category || !fileData) {
      return res.status(400).json({ error: 'Must state classroom, resource name, category, and attach a valid file payload.' });
    }

    const fileId = `res-${Math.random().toString(36).substring(2, 9)}`;
    virtualFileStore[fileId] = {
      name: fileData.name,
      content: fileData.base64Content,
      mimeType: fileData.mimeType || 'application/octet-stream',
      size: fileData.size
    };

    const newResource: Resource = {
      id: `r-${Math.random().toString(36).substring(2, 9)}`,
      classroomId,
      title,
      fileName: fileData.name,
      fileUrl: `/api/files/download/${fileId}`,
      fileSize: fileData.size,
      uploadedAt: new Date().toISOString(),
      uploaderName: uploaderName || 'Faculty',
      category: category as 'syllabus' | 'lecture' | 'textbook' | 'other'
    };

    resources.push(newResource);

    // Notify classroom participants
    const classUsers = classroomStudents[classroomId] || [];
    classUsers.forEach(id => {
      notifications.push({
        id: `not-${Math.random().toString(36).substring(2, 9)}`,
        userId: id,
        title: 'New Study Materials Available',
        description: `New resource "${title}" upload published in class.`,
        type: 'file',
        classroomId,
        isRead: false,
        createdAt: new Date().toISOString()
      });
    });

    return res.status(201).json(newResource);
  });

  // 6. Announcement and Comments Endpoints
  app.get('/api/classrooms/:classroomId/announcements', (req, res) => {
    const { classroomId } = req.params;
    const classAnnouncements = announcements.filter(a => a.classroomId === classroomId);
    // Sort reverse chronological
    classAnnouncements.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
    res.json(classAnnouncements);
  });

  app.post('/api/announcements/create', (req, res) => {
    const { classroomId, authorName, authorRole, content } = req.body;
    if (!classroomId || !authorName || !content) {
      return res.status(400).json({ error: 'Class context identity, poster profile title, and text content must be sent.' });
    }

    const newAnn: Announcement = {
      id: `ann-${Math.random().toString(36).substring(2, 9)}`,
      classroomId,
      authorName,
      authorRole: authorRole as 'student' | 'lecturer',
      content,
      createdAt: new Date().toISOString(),
      comments: []
    };

    announcements.push(newAnn);

    // Notify participants
    if (authorRole === 'lecturer') {
      const studs = classroomStudents[classroomId] || [];
      studs.forEach(sid => {
        notifications.push({
          id: `not-${Math.random().toString(36).substring(2, 9)}`,
          userId: sid,
          title: 'Official Board Announcement',
          description: `Professor ${authorName} pinned a notice in classroom stream log.`,
          type: 'announcement',
          classroomId,
          isRead: false,
          createdAt: new Date().toISOString()
        });
      });
    }

    return res.status(201).json(newAnn);
  });

  app.post('/api/announcements/:announcementId/comments', (req, res) => {
    const { announcementId } = req.params;
    const { authorName, authorRole, content } = req.body;
    if (!authorName || !content) {
      return res.status(400).json({ error: 'Must provide comment author details and message payload.' });
    }

    const ann = announcements.find(a => a.id === announcementId);
    if (!ann) return res.status(404).json({ error: 'Announcement thread not active.' });

    const comment: Comment = {
      id: `comm-${Math.random().toString(36).substring(2, 9)}`,
      authorName,
      authorRole: authorRole as 'student' | 'lecturer',
      content,
      createdAt: new Date().toISOString()
    };

    ann.comments.push(comment);

    return res.status(201).json(comment);
  });

  // 7. Messaging Hub Endpoints (Group chat + Private Messaging engine)
  app.get('/api/chats/history', (req, res) => {
    const { chatType, classroomId, user1, user2 } = req.query;

    if (chatType === 'group') {
      if (!classroomId) return res.status(400).json({ error: 'Class identity missing for group timeline.' });
      const groupHistory = messages.filter(m => m.chatType === 'group' && m.classroomId === classroomId);
      return res.json(groupHistory);
    } else if (chatType === 'private') {
      if (!user1 || !user2) return res.status(400).json({ error: 'Both interactive user identifiers must be specified for direct chats.' });
      const pHistory = messages.filter(m => 
        m.chatType === 'private' && 
        ((m.senderId === user1 && m.receiverId === user2) || 
         (m.senderId === user2 && m.receiverId === user1))
      );
      return res.json(pHistory);
    }

    return res.status(400).json({ error: 'Unsupported chat hub query structure.' });
  });

  app.post('/api/chats/send', (req, res) => {
    const { chatType, classroomId, senderId, senderName, senderRole, receiverId, content, fileData } = req.body;

    if (!senderId || !senderName || (!content && !fileData)) {
      return res.status(400).json({ error: 'Sender values and text content/file attachments are required.' });
    }

    let payload: Partial<Message> = {};

    if (fileData) {
      const fileId = `chatfile-${Math.random().toString(36).substring(2, 9)}`;
      virtualFileStore[fileId] = {
        name: fileData.name,
        content: fileData.base64Content,
        mimeType: fileData.mimeType || 'application/octet-stream',
        size: fileData.size
      };

      if (fileData.mimeType && fileData.mimeType.startsWith('image/')) {
        payload.image = `/api/files/download/${fileId}`;
      } else {
        payload.fileName = fileData.name;
        payload.fileUrl = `/api/files/download/${fileId}`;
        payload.fileSize = fileData.size;
      }
    }

    const newMessage: Message = {
      id: `msg-${Math.random().toString(36).substring(2, 9)}`,
      chatType: chatType as 'group' | 'private',
      classroomId: classroomId || undefined,
      senderId,
      senderName,
      senderRole: senderRole as 'student' | 'lecturer',
      receiverId: receiverId || undefined,
      content: content || '',
      ...payload,
      createdAt: new Date().toISOString()
    };

    messages.push(newMessage);

    // If private chat, register notification to target
    if (chatType === 'private' && receiverId) {
      notifications.push({
        id: `not-${Math.random().toString(36).substring(2, 9)}`,
        userId: receiverId,
        title: `Message from ${senderName}`,
        description: content ? (content.length > 50 ? content.slice(0, 47) + '...' : content) : `Shared file asset: ${fileData.name}`,
        type: 'message',
        isRead: false,
        createdAt: new Date().toISOString()
      });
    }

    return res.status(201).json(newMessage);
  });

  // 8. Notification System Endpoints
  app.get('/api/notifications/:userId', (req, res) => {
    const { userId } = req.params;
    const userNotifications = notifications.filter(n => n.userId === userId);
    // Sort descending
    userNotifications.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
    res.json(userNotifications);
  });

  app.post('/api/notifications/read', (req, res) => {
    const { userId, notificationId } = req.body;
    if (notificationId) {
      const not = notifications.find(n => n.id === notificationId && n.userId === userId);
      if (not) not.isRead = true;
    } else if (userId) {
      notifications.filter(n => n.userId === userId).forEach(n => n.isRead = true);
    }
    return res.json({ success: true });
  });

  // 9. Academic Stats Analytics Engine
  app.get('/api/analytics/:userId', (req, res) => {
    const { userId } = req.params;
    const user = users.find(u => u.id === userId);
    if (!user) return res.status(404).json({ error: 'User does not exist.' });

    if (user.role === 'lecturer') {
      const lecturerClasses = classrooms.filter(c => c.lecturerId === userId);
      const classIds = lecturerClasses.map(c => c.id);
      
      const totalStudents = classIds.reduce((sum, cid) => sum + (classroomStudents[cid]?.length || 0), 0);
      const classAssignments = assignments.filter(a => classIds.includes(a.classroomId));
      const assignmentIds = classAssignments.map(a => a.id);
      
      const classSubmissions = submissions.filter(s => assignmentIds.includes(s.assignmentId));
      const pendingGradesCount = classSubmissions.filter(s => s.status === 'pending').length;

      return res.json({
        classroomsCount: lecturerClasses.length,
        studentsCount: totalStudents,
        assignmentsCount: classAssignments.length,
        submissionsCount: classSubmissions.length,
        pendingSubmissionsCount: pendingGradesCount
      });
    } else {
      // Student metrics
      const studentClasslist = classrooms.filter(c => (classroomStudents[c.id] || []).includes(userId));
      const studentClassIds = studentClasslist.map(c => c.id);
      const totalAssignments = assignments.filter(a => studentClassIds.includes(a.classroomId));
      const studentSubs = submissions.filter(s => s.studentId === userId);
      const gradedCount = studentSubs.filter(s => s.status === 'graded').length;

      return res.json({
        classroomsCount: studentClasslist.length,
        studentsCount: 1,
        assignmentsCount: totalAssignments.length,
        submissionsCount: studentSubs.length,
        pendingSubmissionsCount: totalAssignments.length - studentSubs.length
      });
    }
  });

  // ==========================================
  // JIT CONNECT ADMIN PANEL API ENDPOINTS
  // ==========================================

  // A. Admin Metrics
  app.get('/api/admin/metrics', (req, res) => {
    const { adminId } = req.query;
    if (!adminId) {
      return res.status(400).json({ error: 'Administrative Identity required.' });
    }
    const admin = users.find(u => u.id === adminId && (u.role === 'super_admin' || u.role === 'admin'));
    if (!admin) {
      return res.status(403).json({ error: 'Access Denied: Only JIT Administrators can fetch operation metrics.' });
    }

    const totalStudents = users.filter(u => u.role === 'student').length;
    const totalLecturers = users.filter(u => u.role === 'lecturer').length;
    const totalAdmins = users.filter(u => u.role === 'super_admin' || u.role === 'admin').length;
    const totalClasses = classrooms.length;
    const totalAssignmentsCount = assignments.length;
    const activeUsersCount = users.filter(u => u.isOnline).length;
    
    // Count distinct departments
    const departments = new Set(users.map(u => u.department || 'General Academics'));
    
    // Growth stats (show empty or clean trend line based strictly on current users list)
    const usageGrowth = totalStudents === 0 ? [] : [
      { month: 'Registration Starts', students: totalStudents, activity: messages.length + submissions.length + 5 }
    ];

    const ungradedCount = submissions.filter(s => s.status === 'pending').length;
    const gradedCount = submissions.filter(s => s.status === 'graded').length;

    return res.json({
      studentsCount: totalStudents,
      lecturersCount: totalLecturers,
      adminsCount: totalAdmins,
      classroomsCount: totalClasses,
      assignmentsCount: totalAssignmentsCount,
      activeUsersCount,
      departmentsCount: departments.size,
      usageGrowth,
      stats: {
        ungradedCount,
        gradedCount,
        totalSubmissions: submissions.length,
        totalMessages: messages.length
      }
    });
  });

  // B. User management endpoints
  app.get('/api/admin/users', (req, res) => {
    const { role, search, adminId } = req.query;
    if (!adminId) {
       return res.status(400).json({ error: 'Administrative Identity required.' });
    }
    const admin = users.find(u => u.id === adminId && (u.role === 'super_admin' || u.role === 'admin'));
    if (!admin) {
      return res.status(403).json({ error: 'Access Denied: Only JIT Administrators can retrieve roster listings.' });
    }

    let filteredUsers = [...users];

    if (role && role !== 'all') {
      filteredUsers = filteredUsers.filter(u => u.role === role);
    }

    if (search) {
      const q = String(search).toLowerCase();
      filteredUsers = filteredUsers.filter(u => 
        u.name.toLowerCase().includes(q) || 
        u.email.toLowerCase().includes(q) || 
        (u.department && u.department.toLowerCase().includes(q))
      );
    }

    return res.json(filteredUsers);
  });

  app.post('/api/admin/users/update', (req, res) => {
    const { id, name, email, department, role, status, adminId } = req.body;
    
    // Admin identity check (supports both super_admin and admin)
    const admin = users.find(u => u.id === adminId && (u.role === 'super_admin' || u.role === 'admin'));
    if (!admin) {
      return res.status(403).json({ error: 'Access Denied: Administrative authority required.' });
    }

    const user = users.find(u => u.id === id);
    if (!user) {
      return res.status(404).json({ error: 'User does not exist.' });
    }

    // Role hierarchy checking
    if (admin.role === 'admin') {
      if (user.role === 'super_admin' || user.role === 'admin') {
        return res.status(403).json({ error: 'Access Denied: Standard Administrators cannot modify other Administrators or Super Administrators.' });
      }
      if (role && (role === 'super_admin' || role === 'admin')) {
        return res.status(403).json({ error: 'Access Denied: Standard Administrators cannot promote users to Administrator roles.' });
      }
    }

    // Ensure Super Admin cannot be suspended, demoted, or deactivated to prevent permanent lockout
    if (user.email === 'fedrickfaustine79@gmail.com') {
      if (role && role !== 'super_admin') {
        return res.status(403).json({ error: 'Access Denied: The default Super Admin role is protected and cannot be changed.' });
      }
      if (status && status !== 'active') {
        return res.status(403).json({ error: 'Access Denied: The default Super Admin account cannot be suspended or deactivated.' });
      }
    }

    const adminLabel = `${admin.name} (${admin.email})`;
    const prevRole = user.role;
    const prevStatus = user.status;

    if (name) user.name = name;
    if (email) {
      const oldEmail = user.email.toLowerCase();
      const newEmail = email.toLowerCase().trim();
      if (oldEmail !== newEmail) {
        userPasswords[newEmail] = userPasswords[oldEmail];
        delete userPasswords[oldEmail];
      }
      user.email = newEmail;
    }
    if (department !== undefined) user.department = department;
    if (role) user.role = role as any;
    if (status) user.status = status as 'active' | 'suspended';

    // Track Audit Log
    let logMessage = `User identity updated: ${user.name}`;
    if (prevRole !== user.role) {
      logMessage = `Role changed for ${user.email} (${prevRole} -> ${user.role})`;
    } else if (prevStatus !== user.status) {
      logMessage = `Portal Status toggle for ${user.email} (${prevStatus || 'active'} -> ${user.status})`;
    }

    auditLogs.push({
      id: `log-${Math.random().toString(36).substring(2, 9)}`,
      action: logMessage,
      userAffected: `${user.name} (${user.email})`,
      adminPerforming: adminLabel,
      timestamp: new Date().toISOString()
    });

    return res.json({ success: true, user });
  });

  app.post('/api/admin/users/delete', (req, res) => {
    const { id, adminId } = req.body;
    const admin = users.find(u => u.id === adminId && (u.role === 'super_admin' || u.role === 'admin'));
    if (!admin) {
      return res.status(403).json({ error: 'Access Denied: Administrative authority required.' });
    }

    const index = users.findIndex(u => u.id === id);
    if (index === -1) {
      return res.status(404).json({ error: 'User not found.' });
    }

    const targetUser = users[index];

    // Standard Admin cannot delete Admin or Super Admin user accounts
    if (admin.role === 'admin') {
      if (targetUser.role === 'admin' || targetUser.role === 'super_admin') {
        return res.status(403).json({ error: 'Access Denied: Standard Administrators cannot delete other Administrators or Super Administrators accounts.' });
      }
    }

    // Protect the primary Super Admin account from deletion under any circumstances
    if (targetUser.email === 'fedrickfaustine79@gmail.com') {
      return res.status(403).json({ error: 'Access Denied: The primary Super Admin account cannot be deleted under any circumstances.' });
    }

    const adminLabel = `${admin.name} (${admin.email})`;

    const removedUser = users[index];
    delete userPasswords[removedUser.email.toLowerCase()];
    users.splice(index, 1);

    // Track Audit Log
    auditLogs.push({
      id: `log-${Math.random().toString(36).substring(2, 9)}`,
      action: 'Account Purged / Deleted permanently',
      userAffected: `${removedUser.name} (${removedUser.email})`,
      adminPerforming: adminLabel,
      timestamp: new Date().toISOString()
    });

    return res.json({ success: true });
  });

  // Lecturer Account creation Endpoint (Only Admin or Super Admin can trigger)
  app.post('/api/admin/users/create-lecturer', async (req, res) => {
    const { adminId, name, email, department } = req.body;
    if (!adminId || !name || !email) {
      return res.status(400).json({ error: 'Admin ID, Lecturer full name, and primary email address are required fields.' });
    }

    const admin = users.find(u => u.id === adminId && (u.role === 'super_admin' || u.role === 'admin'));
    if (!admin) {
      return res.status(403).json({ error: 'Access Denied: JIT Administrative role required to register faculty members.' });
    }

    const lowerEmail = email.toLowerCase().trim();
    if (users.find(u => u.email.toLowerCase() === lowerEmail)) {
      return res.status(409).json({ error: 'An active account is already using this email.' });
    }

    // Generate secure temporary passcode
    const tempPassword = 'JIT@' + Math.random().toString(36).substring(2, 8).toUpperCase();

    const newLecturer: User = {
      id: `u-${Math.random().toString(36).substring(2, 9)}`,
      name,
      email: lowerEmail,
      role: 'lecturer',
      department: department || 'General Academics',
      joinedAt: new Date().toISOString(),
      avatar: '',
      status: 'active',
      mustChangePassword: true // EXPLICIT SECURITY COMPLIANCE
    };

    users.push(newLecturer);
    userPasswords[lowerEmail] = hashPassword(tempPassword);

    const subject = 'JIT Connect Lecturer Account';
    const bodyText = `Welcome to the Faculty of JIT Connect!

An academic teaching account has been created for you by the JIT Connect Super Administration.

Authorized Login Details:
- Entrance Portal: ${req.headers.origin || 'https://jit.edu'}
- Academic Email: ${lowerEmail}
- Temporary Security Password: ${tempPassword}

Strict Regulation: You will be prompted to update this temporary password to a secure personal passphrase immediately on your first portal authentication.

Sincerely,
JIT Connect Operations Office`;

    let emailedSuccessfully = false;
    let smtpErrorDetails = '';

    try {
      if (smtpConfig.auth.user && smtpConfig.auth.pass) {
        const transporter = nodemailer.createTransport({
          host: smtpConfig.host,
          port: smtpConfig.port,
          secure: smtpConfig.secure,
          auth: {
            user: smtpConfig.auth.user,
            pass: smtpConfig.auth.pass
          }
        });

        await transporter.sendMail({
          from: smtpConfig.from,
          to: lowerEmail,
          subject: subject,
          text: bodyText
        });

        emailedSuccessfully = true;
      } else {
        smtpErrorDetails = 'SMTP authentication credentials not specified in Admin dashboard settings';
      }
    } catch (smtpErr: any) {
      smtpErrorDetails = smtpErr.message || 'SMTP Server Connection failed';
    }

    // Save mock/logged mail in sandbox terminal logs for easy verification
    simulatedEmails.push({
      id: `mail-${Date.now()}`,
      to: lowerEmail,
      subject,
      body: bodyText,
      sentAt: new Date().toISOString(),
      smtpStatus: emailedSuccessfully 
        ? 'Delivered securely using custom SMTP server credentials' 
        : `Logged in Sandbox Outbox (Reason: ${smtpErrorDetails})`
    });

    // Track Audit Log
    auditLogs.push({
      id: `log-${Math.random().toString(36).substring(2, 9)}`,
      action: 'Lecturer Faculty Created',
      userAffected: `${name} (${lowerEmail})`,
      adminPerforming: `${admin.name} (${admin.email})`,
      timestamp: new Date().toISOString()
    });

    return res.status(201).json({
      success: true,
      user: newLecturer,
      tempPassword,
      smtpStatus: emailedSuccessfully ? 'delivered' : 'logged in JIT outbox workspace'
    });
  });

  // G. Unified User Creation API (Super Admin can create any; Admin can only create lecturer)
  app.post('/api/admin/users/create', async (req, res) => {
    const { adminId, name, email, department, role } = req.body;
    if (!adminId || !name || !email || !role) {
      return res.status(400).json({ error: 'Admin ID, full name, email address, and role are required fields.' });
    }

    const admin = users.find(u => u.id === adminId && (u.role === 'super_admin' || u.role === 'admin'));
    if (!admin) {
      return res.status(403).json({ error: 'Access Denied: JIT Administrative role required.' });
    }

    // Role restrictions
    if (admin.role === 'admin' && (role === 'admin' || role === 'super_admin')) {
      return res.status(403).json({ error: 'Access Denied: Standard Administrators cannot register Admin or Super Admin accounts.' });
    }

    if (role !== 'admin' && role !== 'super_admin' && role !== 'lecturer' && role !== 'student') {
      return res.status(400).json({ error: 'Invalid user role selected.' });
    }

    const lowerEmail = email.toLowerCase().trim();
    if (users.find(u => u.email.toLowerCase() === lowerEmail)) {
      return res.status(409).json({ error: 'An active account is already using this email.' });
    }

    // Generate secure temporary passcode
    const tempPassword = 'JIT@' + Math.random().toString(36).substring(2, 8).toUpperCase();

    const newUser: User = {
      id: `u-${Math.random().toString(36).substring(2, 9)}`,
      name,
      email: lowerEmail,
      role,
      department: department || 'General Academics',
      joinedAt: new Date().toISOString(),
      avatar: '',
      status: 'active',
      mustChangePassword: true
    };

    users.push(newUser);
    userPasswords[lowerEmail] = hashPassword(tempPassword);

    const subject = `JIT Connect ${role.charAt(0).toUpperCase() + role.slice(1)} Account`;
    const bodyText = `Welcome to the JIT Connect Platform!

An academic account has been created for you by the JIT Connect Administration.

Authorized Login Details:
- Entrance Portal: ${req.headers.origin || 'https://jit.edu'}
- Email: ${lowerEmail}
- Temporary Security Password: ${tempPassword}

Strict Regulation: You will be prompted to update this temporary password to a secure personal passphrase immediately on your first portal login.

Sincerely,
JIT Connect Operations Office`;

    let emailedSuccessfully = false;
    let smtpErrorDetails = '';

    try {
      if (smtpConfig.auth.user && smtpConfig.auth.pass) {
        const transporter = nodemailer.createTransport({
          host: smtpConfig.host,
          port: smtpConfig.port,
          secure: smtpConfig.secure,
          auth: {
            user: smtpConfig.auth.user,
            pass: smtpConfig.auth.pass
          }
        });

        await transporter.sendMail({
          from: smtpConfig.from,
          to: lowerEmail,
          subject: subject,
          text: bodyText
        });

        emailedSuccessfully = true;
      } else {
        smtpErrorDetails = 'SMTP credentials not configured';
      }
    } catch (smtpErr: any) {
      smtpErrorDetails = smtpErr.message || 'SMTP Connection failure';
    }

    // Outbox simulation logger
    simulatedEmails.push({
      id: `mail-${Date.now()}`,
      to: lowerEmail,
      subject,
      body: bodyText,
      sentAt: new Date().toISOString(),
      smtpStatus: emailedSuccessfully 
        ? 'Delivered securely using custom SMTP server credentials' 
        : `Logged in Sandbox Outbox (Reason: ${smtpErrorDetails})`
    });

    // Track Audit Log
    auditLogs.push({
      id: `log-${Math.random().toString(36).substring(2, 9)}`,
      action: `Provisioned ${role.toUpperCase()} Account`,
      userAffected: `${name} (${lowerEmail})`,
      adminPerforming: `${admin.name} (${admin.email})`,
      timestamp: new Date().toISOString()
    });

    return res.status(201).json({
      success: true,
      user: newUser,
      tempPassword,
      smtpStatus: emailedSuccessfully ? 'delivered' : 'logged in JIT outbox workspace'
    });
  });

  // Forced password reset with temporary generated passwords
  app.post('/api/admin/users/reset-password', (req, res) => {
    const { adminId, userId } = req.body;
    if (!adminId || !userId) {
      return res.status(400).json({ error: 'Administrative identity and Target identity required.' });
    }

    const admin = users.find(u => u.id === adminId && (u.role === 'super_admin' || u.role === 'admin'));
    if (!admin) {
      return res.status(403).json({ error: 'Access Denied: Administrative authority required.' });
    }

    const user = users.find(u => u.id === userId);
    if (!user) {
      return res.status(404).json({ error: 'User does not exist in databases.' });
    }

    // Role restrictions
    if (admin.role === 'admin' && (user.role === 'admin' || user.role === 'super_admin')) {
      return res.status(403).json({ error: 'Access Denied: Standard Administrators cannot reset password of other Administrators or Super Administrators.' });
    }

    const tempPassword = 'JIT@' + Math.random().toString(36).substring(2, 8).toUpperCase();
    const emailKey = user.email.toLowerCase();

    userPasswords[emailKey] = hashPassword(tempPassword);
    user.mustChangePassword = true;

    // Track sandboxed/simulated email
    const subject = 'JIT Connect Security Password Reset';
    const bodyText = `Hello, ${user.name}.

A physical administrator reset has been activated for your JIT Connect accounts.

Security Reset Credentials:
- Temporary Authorized Code: ${tempPassword}

Strict Code: You must update this code on your next page access.

Warm regards,
JIT Connect Operations`;

    simulatedEmails.push({
      id: `mail-${Date.now()}`,
      to: user.email,
      subject,
      body: bodyText,
      sentAt: new Date().toISOString(),
      smtpStatus: 'Forced reset logged inside sandbox outbox'
    });

    // Track Audit Log
    auditLogs.push({
      id: `log-${Math.random().toString(36).substring(2, 9)}`,
      action: 'Password Reset Forced & Code Created',
      userAffected: `${user.name} (${user.email})`,
      adminPerforming: `${admin.name} (${admin.email})`,
      timestamp: new Date().toISOString()
    });

    return res.json({ success: true, tempPassword });
  });

  // SMTP Settings GET / POST Endpoints
  app.get('/api/admin/smtp-config', (req, res) => {
    return res.json({
      host: smtpConfig.host,
      port: smtpConfig.port,
      secure: smtpConfig.secure,
      user: smtpConfig.auth.user,
      from: smtpConfig.from,
      passConfigured: !!smtpConfig.auth.pass
    });
  });

  app.post('/api/admin/smtp-config', (req, res) => {
    const { adminId, host, port, secure, user, pass, from } = req.body;
    const admin = users.find(u => u.id === adminId && u.role === 'super_admin');
    if (!admin) {
      return res.status(403).json({ error: 'Unauthorized configuration edit access. Super Admin role required.' });
    }

    smtpConfig.host = host || smtpConfig.host;
    smtpConfig.port = parseInt(port) || smtpConfig.port;
    smtpConfig.secure = secure !== undefined ? !!secure : smtpConfig.secure;
    smtpConfig.from = from || smtpConfig.from;
    smtpConfig.auth.user = user || smtpConfig.auth.user;
    if (pass !== undefined) {
      smtpConfig.auth.pass = pass;
    }

    // Track Audit Log
    auditLogs.push({
      id: `log-${Math.random().toString(36).substring(2, 9)}`,
      action: 'SMTP Email Delivery Server re-configured',
      userAffected: 'SMTP Core Module',
      adminPerforming: `${admin.name} (${admin.email})`,
      timestamp: new Date().toISOString()
    });

    return res.json({ success: true, message: 'SMTP settings updated successfully.' });
  });

  // Simulated outbox for sandbox debugging
  app.get('/api/admin/simulated-emails', (req, res) => {
    const { adminId } = req.query;
    if (!adminId) {
      return res.status(400).json({ error: 'Administrative Identity required.' });
    }
    const admin = users.find(u => u.id === adminId && u.role === 'super_admin');
    if (!admin) {
      return res.status(403).json({ error: 'Access Denied: Only JIT Super Admins can access simulated outboxes.' });
    }
    return res.json(simulatedEmails);
  });

  // Audit Logs query Endpoint
  app.get('/api/admin/audit-logs', (req, res) => {
    const { adminId } = req.query;
    if (!adminId) {
      return res.status(400).json({ error: 'Administrative Identity required.' });
    }
    const admin = users.find(u => u.id === adminId && u.role === 'super_admin');
    if (!admin) {
      return res.status(403).json({ error: 'Access Denied: Only JIT Super Admins can query security audit logs.' });
    }
    // Return newest entries first
    const sortedLogs = [...auditLogs].sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());
    return res.json(sortedLogs);
  });

  // C. Classroom Management Endpoint
  app.get('/api/admin/classrooms', (req, res) => {
    return res.json(classrooms);
  });

  app.post('/api/admin/classrooms/delete', (req, res) => {
    const { id } = req.body;
    const index = classrooms.findIndex(c => c.id === id);
    if (index === -1) {
      return res.status(404).json({ error: 'Classroom not encountered in database.' });
    }

    classrooms.splice(index, 1);
    delete classroomStudents[id];

    return res.json({ success: true });
  });

  // D. Assignment Management Endpoint
  app.get('/api/admin/assignments', (req, res) => {
    const assignmentsMap = assignments.map(a => {
      const associatedClass = classrooms.find(c => c.id === a.classroomId);
      const subCount = submissions.filter(s => s.assignmentId === a.id).length;
      return {
        ...a,
        classroomName: associatedClass ? associatedClass.name : 'Unknown Class',
        inviteCode: associatedClass ? associatedClass.inviteCode : 'N/A',
        submissionCount: subCount
      };
    });
    return res.json(assignmentsMap);
  });

  app.post('/api/admin/assignments/delete', (req, res) => {
    const { id } = req.body;
    const index = assignments.findIndex(a => a.id === id);
    if (index === -1) {
      return res.status(404).json({ error: 'Assignment not found.' });
    }

    assignments.splice(index, 1);
    // Clean submissions
    submissions = submissions.filter(s => s.assignmentId !== id);

    return res.json({ success: true });
  });

  // E. Chat & Content Moderation
  app.get('/api/admin/messages', (req, res) => {
    return res.json(messages);
  });

  app.post('/api/admin/messages/delete', (req, res) => {
    const { id } = req.body;
    const index = messages.findIndex(m => m.id === id);
    if (index === -1) {
      return res.status(404).json({ error: 'Message content not resolved.' });
    }

    messages.splice(index, 1);
    return res.json({ success: true });
  });

  // F. Public Announcements & System-wide Notifications Broadcast
  app.post('/api/admin/broadcast', (req, res) => {
    const { title, description, targetGroup } = req.body;
    if (!title || !description) {
      return res.status(400).json({ error: 'Announcement title and detailed descriptions are required.' });
    }

    let targetUsers = [...users];
    if (targetGroup === 'students') {
      targetUsers = targetUsers.filter(u => u.role === 'student');
    } else if (targetGroup === 'lecturers') {
      targetUsers = targetUsers.filter(u => u.role === 'lecturer');
    }

    targetUsers.forEach(u => {
      notifications.push({
        id: `broadcast-${Math.random().toString(36).substring(2, 9)}`,
        userId: u.id,
        title: title,
        description: description,
        type: 'announcement',
        isRead: false,
        createdAt: new Date().toISOString()
      });
    });

    return res.json({ success: true, affectedCount: targetUsers.length });
  });

  // 10. File Download Route (Virtual Loader)
  app.get('/api/files/download/:fileId', (req, res) => {
    const { fileId } = req.params;
    const file = virtualFileStore[fileId];
    if (!file) {
      return res.status(404).send('Resource file not registered in server storage.');
    }

    // Decode base64
    const fileBuffer = Buffer.from(file.content, 'base64');
    res.setHeader('Content-Type', file.mimeType);
    res.setHeader('Content-Disposition', `attachment; filename="${file.name}"`);
    res.setHeader('Content-Length', fileBuffer.length);
    return res.end(fileBuffer);
  });

  // ==========================================
  // VITE DEVELOPMENT MIDDLEWARE / PRODUCTION STATIC ROUTING
  // ==========================================

  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');

    app.use(express.static(distPath));

    // IMPORTANT: Never return HTML for API routes.
    // For any unknown API route, respond with JSON 404.
    app.use('/api', (req, res) => {
      res.status(404).json({
        error: 'Not Found',
        message: 'The requested API route does not exist.',
        path: req.originalUrl,
      });
    });

    // SPA fallback (non-API routes only)
    app.get('*', (req, res) => {
      if (req.path.startsWith('/api')) {
        return res.status(404).json({
          error: 'Not Found',
          message: 'The requested API route does not exist.',
          path: req.originalUrl,
        });
      }
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }


  app.listen(PORT, '0.0.0.0', () => {
    console.log(`[JIT Connect Core Engine] Booted on port http://localhost:${PORT}`);
  });
}

startServer();
