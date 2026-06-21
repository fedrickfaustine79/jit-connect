/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export interface User {
  id: string;
  name: string;
  email: string;
  role: 'student' | 'lecturer' | 'admin' | 'super_admin';
  avatar?: string;
  department?: string;
  bio?: string;
  joinedAt: string;
  isOnline?: boolean;
  status?: 'active' | 'suspended';
  lastLoginAt?: string;
  mustChangePassword?: boolean;
}

export interface Classroom {
  id: string;
  name: string;
  subject: string;
  room: string;
  inviteCode: string;
  lecturerId: string;
  lecturerName: string;
  studentCount: number;
  bannerColor: string;
}

export interface Assignment {
  id: string;
  classroomId: string;
  title: string;
  description: string;
  deadline: string; // ISO String
  maxPoints: number;
  resources: { name: string; url: string; size: string }[];
  submissionCount?: number;
}

export interface Submission {
  id: string;
  assignmentId: string;
  assignmentTitle: string;
  classroomId: string;
  studentId: string;
  studentName: string;
  submittedAt: string; // ISO String
  fileName: string;
  fileUrl: string;
  fileSize: string;
  status: 'pending' | 'graded';
  grade?: number;
  feedback?: string;
}

export interface Resource {
  id: string;
  classroomId: string;
  title: string;
  fileName: string;
  fileUrl: string;
  fileSize: string;
  uploadedAt: string;
  uploaderName: string;
  category: 'syllabus' | 'lecture' | 'textbook' | 'other';
}

export interface Comment {
  id: string;
  authorName: string;
  authorRole: 'student' | 'lecturer' | 'admin' | 'super_admin';
  content: string;
  createdAt: string;
}

export interface Announcement {
  id: string;
  classroomId: string;
  authorName: string;
  authorRole: 'student' | 'lecturer' | 'admin' | 'super_admin';
  content: string;
  createdAt: string;
  comments: Comment[];
}

export interface Message {
  id: string;
  chatType: 'group' | 'private';
  classroomId?: string; // used for group chats
  senderId: string;
  senderName: string;
  senderRole: 'student' | 'lecturer' | 'admin' | 'super_admin';
  receiverId?: string; // used for private chats
  content: string;
  fileName?: string;
  fileUrl?: string;
  fileSize?: string;
  image?: string; // base64 or photo URL
  createdAt: string;
}

export interface Notification {
  id: string;
  userId: string;
  title: string;
  description: string;
  type: 'assignment' | 'deadline' | 'message' | 'announcement' | 'file' | 'grade';
  classroomId?: string;
  isRead: boolean;
  createdAt: string;
}

export interface JITStats {
  classroomsCount: number;
  studentsCount: number;
  assignmentsCount: number;
  submissionsCount: number;
  pendingSubmissionsCount: number;
}

export interface AuditLog {
  id: string;
  action: string;
  userAffected: string;
  adminPerforming: string;
  timestamp: string;
}

