/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useRef } from 'react';
import { 
  User, 
  Message, 
  Classroom 
} from '../types';
import { 
  MessageSquare, 
  Users, 
  Send, 
  Paperclip, 
  Search, 
  Download, 
  FileText,
  ArrowLeft,
  Circle
} from 'lucide-react';

interface ChatHubProps {
  currentUser: User;
  classrooms: Classroom[];
}

export default function ChatHub({ currentUser, classrooms }: ChatHubProps) {
  const [activeTab, setActiveTab] = useState<'group' | 'private'>('group');
  
  // Selection
  const [activeClassroom, setActiveClassroom] = useState<Classroom | null>(null);
  const [activeContact, setActiveContact] = useState<User | null>(null);
  const [contacts, setContacts] = useState<User[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  
  // Mobile responsive view toggle
  const [showSidebar, setShowSidebar] = useState(true);
  
  // History
  const [messagesList, setMessagesList] = useState<Message[]>([]);
  const [inputMessage, setInputMessage] = useState('');
  const [isSending, setIsSending] = useState(false);
  
  // Typing Simulator
  const [typingIndicator, setTypingIndicator] = useState<string | null>(null);
  
  const chatEndRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Auto-initialize selected classroom or student on mount
  useEffect(() => {
    if (classrooms.length > 0 && !activeClassroom) {
      setActiveClassroom(classrooms[0]);
    }
  }, [classrooms]);

  // Fetch all users to populate contacts
  useEffect(() => {
    const fetchUsers = async () => {
      try {
        const res = await fetch('/api/users');
        const data = await res.json();
        // filter out current user
        const otherUsers = data.filter((u: User) => u.id !== currentUser.id);
        setContacts(otherUsers);
        if (otherUsers.length > 0 && !activeContact) {
          setActiveContact(otherUsers[0]);
        }
      } catch (e) {
        console.error('Error fetching contacts', e);
      }
    };
    fetchUsers();
  }, [currentUser]);

  // Load active chats on interval (polling for live feel!)
  useEffect(() => {
    let intervalId: any;

    const fetchHistory = async () => {
      try {
        let url = '';
        if (activeTab === 'group' && activeClassroom) {
          url = `/api/chats/history?chatType=group&classroomId=${activeClassroom.id}`;
        } else if (activeTab === 'private' && activeContact) {
          url = `/api/chats/history?chatType=private&user1=${currentUser.id}&user2=${activeContact.id}`;
        } else {
          return;
        }

        const res = await fetch(url);
        const data = await res.json();
        setMessagesList(data);
      } catch (err) {
        console.error('Error polling chat messages:', err);
      }
    };

    fetchHistory();
    intervalId = setInterval(fetchHistory, 2500); // Pulse check

    return () => clearInterval(intervalId);
  }, [activeTab, activeClassroom, activeContact, currentUser]);

  // Scroll to bottom on updates
  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messagesList]);

  // Handle typing simulation
  useEffect(() => {
    if (activeTab === 'private' && activeContact && Math.random() > 0.4) {
      const delay = setTimeout(() => {
        setTypingIndicator(`${activeContact.name} is typing...`);
        const endDelay = setTimeout(() => setTypingIndicator(null), 3000);
        return () => clearTimeout(endDelay);
      }, 7000);
      return () => clearTimeout(delay);
    } else {
      setTypingIndicator(null);
    }
  }, [activeContact, activeTab, messagesList.length]);

  // Submit Message
  const handleSendMessage = async (e?: React.FormEvent, filePayload?: any) => {
    if (e) e.preventDefault();
    if (!inputMessage.trim() && !filePayload) return;

    setIsSending(true);
    const bodyContent: any = {
      chatType: activeTab,
      senderId: currentUser.id,
      senderName: currentUser.name,
      senderRole: currentUser.role,
      content: inputMessage.trim()
    };

    if (activeTab === 'group' && activeClassroom) {
      bodyContent.classroomId = activeClassroom.id;
    } else if (activeTab === 'private' && activeContact) {
      bodyContent.receiverId = activeContact.id;
    }

    if (filePayload) {
      bodyContent.fileData = filePayload;
    }

    try {
      const response = await fetch('/api/chats/send', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(bodyContent)
      });
      const data = await response.json();
      setMessagesList(prev => [...prev, data]);
      setInputMessage('');
    } catch (err) {
      console.error('Error dispatching message:', err);
    } finally {
      setIsSending(false);
    }
  };

  // File Upload Handling
  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onloadend = () => {
      const base64Content = (reader.result as string).split(',')[1];
      const payload = {
        name: file.name,
        size: (file.size / (1024 * 1024)).toFixed(1) + ' MB',
        mimeType: file.type,
        base64Content
      };
      handleSendMessage(undefined, payload);
    };
    reader.readAsDataURL(file);
  };

  // Helper to render user initials/avatar professionally
  const renderUserAvatar = (user: User, sizeClasses = "h-10 w-10 text-xs") => {
    if (user.avatar && user.avatar.trim() !== "") {
      return (
        <img
          src={user.avatar}
          alt={user.name}
          referrerPolicy="no-referrer"
          className={`${sizeClasses} rounded-full object-cover border border-slate-200/50 shadow-xs flex-shrink-0`}
        />
      );
    }
    const initials = user.name
      ? user.name.split(' ').map(n => n[0]).slice(0, 2).join('').toUpperCase()
      : 'U';
    const isLecturer = user.role === 'lecturer';
    return (
      <div className={`${sizeClasses} rounded-full flex items-center justify-center font-bold tracking-tight text-white uppercase shadow-xs flex-shrink-0 transition-all ${
        isLecturer ? 'bg-brand-navy' : 'bg-brand-orange'
      }`}>
        {initials}
      </div>
    );
  };

  // Filter classrooms and contacts based on search query
  const filteredClassrooms = classrooms.filter(c => 
    c.name.toLowerCase().includes(searchQuery.toLowerCase()) || 
    c.subject.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const filteredContacts = contacts.filter(u => 
    u.name.toLowerCase().includes(searchQuery.toLowerCase()) || 
    (u.department && u.department.toLowerCase().includes(searchQuery.toLowerCase()))
  );

  return (
    <div className="flex h-[600px] w-full overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-md" id="jit-chat-hub-panel">
      
      {/* SIDEBAR LISTING */}
      <div className={`w-full md:w-80 flex-shrink-0 border-r border-slate-200 bg-slate-50 flex flex-col transition-all duration-300 ${
        showSidebar ? 'flex' : 'hidden md:flex'
      }`} id="chat-sidebar">
        
        {/* Messenger Mode Selector tabs */}
        <div className="p-3 border-b border-slate-200 bg-white">
          <div className="grid grid-cols-2 gap-1.5 rounded-lg bg-slate-100 p-1">
            <button
              onClick={() => { setActiveTab('group'); setSearchQuery(''); }}
              className={`flex items-center justify-center space-x-2 rounded-md py-2 text-xs font-bold transition-all cursor-pointer ${
                activeTab === 'group' 
                  ? 'bg-white text-brand-navy shadow-xs border border-slate-200/50' 
                  : 'text-slate-500 hover:text-brand-navy hover:bg-white/40'
              }`}
              id="chat-tab-group"
            >
              <Users className="h-3.5 w-3.5" />
              <span>Classes</span>
            </button>
            <button
              onClick={() => { setActiveTab('private'); setSearchQuery(''); }}
              className={`flex items-center justify-center space-x-2 rounded-md py-2 text-xs font-bold transition-all cursor-pointer ${
                activeTab === 'private' 
                  ? 'bg-white text-brand-navy shadow-xs border border-slate-200/50' 
                  : 'text-slate-500 hover:text-brand-navy hover:bg-white/40'
              }`}
              id="chat-tab-private"
            >
              <MessageSquare className="h-3.5 w-3.5" />
              <span>Direct Chats</span>
            </button>
          </div>
        </div>

        {/* Directory Search bar */}
        <div className="px-3 py-2 border-b border-slate-150 bg-white">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-400" />
            <input 
              type="text"
              placeholder={activeTab === 'group' ? "Search academic classes..." : "Search students or faculty..."}
              className="w-full pl-9 pr-3 py-1.5 text-xs text-brand-black bg-slate-50 border border-slate-200 rounded-lg outline-none focus:bg-white focus:border-brand-navy transition-all font-medium"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </div>
        </div>

        {/* Channels/Students scrolling list */}
        <div className="flex-1 overflow-y-auto p-2.5 space-y-1.5" id="chat-channels-list">
          {activeTab === 'group' ? (
            <>
              {filteredClassrooms.length === 0 ? (
                <div className="text-center py-8 text-xs text-slate-400 font-semibold bg-white/50 rounded-lg border border-slate-100 p-4">
                  No matches found.
                </div>
              ) : (
                filteredClassrooms.map((c) => (
                  <button
                    key={c.id}
                    onClick={() => {
                      setActiveClassroom(c);
                      setShowSidebar(false);
                    }}
                    className={`w-full flex items-center space-x-3 rounded-xl p-2.5 text-left transition-all border select-none cursor-pointer ${
                      activeClassroom?.id === c.id 
                        ? 'bg-brand-navy/5 border-brand-navy/15 text-brand-navy shadow-xs font-medium' 
                        : 'bg-white hover:bg-slate-100/70 border-slate-200/50 text-slate-700'
                    }`}
                  >
                    <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand-navy text-white font-extrabold text-[11px] uppercase tracking-wide flex-shrink-0">
                      {c.subject.substring(0, 5)}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex justify-between items-center">
                        <span className="text-xs font-extrabold truncate text-brand-navy">{c.name}</span>
                      </div>
                      <p className="text-[10px] text-slate-500 font-bold truncate mt-0.5">Instructor: {c.lecturerName}</p>
                    </div>
                  </button>
                ))
              )}
            </>
          ) : (
            <>
              {filteredContacts.length === 0 ? (
                <div className="text-center py-8 text-xs text-slate-400 font-semibold bg-white/50 rounded-lg border border-slate-100 p-4">
                  No connections found.
                </div>
              ) : (
                filteredContacts.map((contact) => (
                  <button
                    key={contact.id}
                    onClick={() => {
                      setActiveContact(contact);
                      setShowSidebar(false);
                    }}
                    className={`w-full flex items-center space-x-3 rounded-xl p-2.5 text-left transition-all border select-none cursor-pointer ${
                      activeContact?.id === contact.id 
                        ? 'bg-brand-orange/5 border-brand-orange/15 shadow-xs font-medium' 
                        : 'bg-white hover:bg-slate-100/70 border-slate-200/50 text-slate-700'
                    }`}
                  >
                    <div className="relative flex-shrink-0">
                      {renderUserAvatar(contact, "h-10 w-10 text-xs")}
                      <span className={`absolute -bottom-0.5 -right-0.5 block h-3 w-3 rounded-full border-2 border-white ${
                        contact.isOnline ? 'bg-emerald-550 bg-emerald-500' : 'bg-slate-300'
                      }`} />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex justify-between items-center">
                        <span className="text-xs font-black truncate text-brand-black">{contact.name}</span>
                      </div>
                      <div className="flex items-center justify-between mt-0.5">
                        <span className="text-[10px] text-slate-500 font-semibold capitalize bg-slate-100 px-1.5 py-0.5 rounded">
                          {contact.role}
                        </span>
                        <span className="text-[10px] text-brand-navy font-bold truncate pl-2 opacity-90">{contact.department}</span>
                      </div>
                    </div>
                  </button>
                ))
              )}
            </>
          )}
        </div>
        
        {/* CURRENT logged-in user identification footer */}
        <div className="p-3 bg-white border-t border-slate-200 flex items-center justify-between">
          <div className="flex items-center space-x-2.5 min-w-0">
            {renderUserAvatar(currentUser, "h-9.5 w-9.5 text-[11px]")}
            <div className="min-w-0">
              <div className="text-xs font-black text-brand-black truncate">{currentUser.name}</div>
              <div className="flex items-center space-x-1.5">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 animate-pulse" />
                <span className="text-[10px] text-slate-500 font-bold capitalize">{currentUser.role} Account</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* RIGHT CHAT CONVEYANCE VIEW */}
      <div className={`flex-1 flex flex-col bg-stone-50 transition-all duration-300 ${
        showSidebar ? 'hidden md:flex' : 'flex'
      }`} id="chat-feed-area">
        
        {/* Active room header */}
        <div className="h-14 border-b border-stone-200 bg-white px-4 md:px-6 flex items-center justify-between shadow-xs">
          <div className="flex items-center space-x-3 min-w-0">
            {/* Mobile Back navigation trigger */}
            <button 
              onClick={() => setShowSidebar(true)} 
              className="md:hidden flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 bg-slate-50 text-slate-600 hover:bg-slate-100"
              title="Show channels"
            >
              <ArrowLeft className="h-4 w-4" />
            </button>

            {activeTab === 'group' && activeClassroom ? (
              <div className="flex items-center space-x-3.5 min-w-0">
                <div className="h-9 w-9 bg-brand-navy rounded-lg flex items-center justify-center text-white font-extrabold text-[11px]">
                  {activeClassroom.subject.substring(0, 4)}
                </div>
                <div className="min-w-0">
                  <span className="text-[10px] text-slate-400 uppercase tracking-widest font-black block leading-none">#{activeClassroom.subject} Group Discussion</span>
                  <h4 className="text-xs md:text-sm font-black text-brand-navy leading-normal truncate">{activeClassroom.name} Workspace</h4>
                </div>
              </div>
            ) : activeTab === 'private' && activeContact ? (
              <div className="flex items-center space-x-3 min-w-0">
                <div className="relative">
                  {renderUserAvatar(activeContact, "h-9 w-9 text-xs")}
                  <span className={`absolute -bottom-0.5 -right-0.5 block h-2.5 w-2.5 rounded-full border-2 border-white ${
                    activeContact.isOnline ? 'bg-emerald-500' : 'bg-slate-300'
                  }`} />
                </div>
                <div className="min-w-0">
                  <span className="text-[10px] text-slate-400 capitalize font-medium block leading-none">{activeContact.role}</span>
                  <h4 className="text-xs md:text-sm font-black text-brand-black tracking-tight leading-normal truncate">{activeContact.name}</h4>
                </div>
              </div>
            ) : (
              <div className="text-xs text-slate-400 font-semibold">Select a group or a colleague to converse.</div>
            )}
          </div>
        </div>

        {/* Messaging Logs scroll map */}
        <div className="flex-1 overflow-y-auto p-4 md:p-6 space-y-4 bg-slate-50/50" id="chat-messagelog-viewport">
          {messagesList.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-center p-8">
              <div className="h-16 w-16 rounded-full bg-slate-100 flex items-center justify-center mb-4 border border-slate-200 shadow-xs">
                <MessageSquare className="h-7 w-7 text-slate-400" />
              </div>
              <h5 className="text-xs font-black text-brand-navy uppercase tracking-wider">Beginning of Conversation</h5>
              <p className="text-[11px] text-slate-400 font-medium max-w-xs mt-1">Transmit messages or academic payload files to initiate live conversations inside this channel.</p>
            </div>
          ) : (
            messagesList.map((m) => {
              const isMe = m.senderId === currentUser.id;
              
              // Map elegant message background based on roles
              const bubbleMeBg = currentUser.role === 'lecturer' ? 'bg-brand-navy text-white' : 'bg-brand-orange text-white';
              
              return (
                <div 
                  key={m.id} 
                  className={`flex ${isMe ? 'justify-end' : 'justify-start'} items-end space-x-2.5`}
                  id={`chat-msg-${m.id}`}
                >
                  {!isMe && (
                    <div className="flex-shrink-0 mb-1">
                      {/* Dynamic small initials avatar for others */}
                      <div className="h-8 w-8 rounded-full bg-slate-200 border border-slate-300/60 flex items-center justify-center text-[10px] font-black text-brand-navy uppercase shadow-xs">
                        {m.senderName.split(' ').map(n=>n[0]).slice(0, 2).join('')}
                      </div>
                    </div>
                  )}

                  <div className={`max-w-[75%] md:max-w-[65%] flex flex-col ${isMe ? 'items-end' : 'items-start'}`}>
                    <div className="flex items-center space-x-1.5 text-[9px] text-slate-400 font-bold mb-1 px-1">
                      <span>{isMe ? 'Me' : m.senderName}</span>
                      <span>•</span>
                      <span>{new Date(m.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                    </div>

                    <div className={`rounded-xl px-4 py-2.5 text-xs shadow-xs leading-relaxed ${
                      isMe 
                        ? `${bubbleMeBg} rounded-br-none` 
                        : 'bg-white border border-slate-200 text-brand-black rounded-bl-none'
                    }`}>
                      {/* Message content */}
                      {m.content && <p className="whitespace-pre-wrap font-medium">{m.content}</p>}

                      {/* Photo base64 image representation inside chat applet */}
                      {m.image && (
                        <div className="mt-2.5 rounded-lg overflow-hidden border border-slate-200 max-w-sm">
                          <img src={m.image} alt="Chat Attachment" referrerPolicy="no-referrer" className="max-h-56 w-auto object-cover" />
                        </div>
                      )}

                      {/* Academic Raw File Attachments mapping */}
                      {m.fileName && m.fileUrl && (
                        <div className={`mt-2 flex items-center space-x-2.5 rounded-lg border p-2 min-w-[200px] ${
                          isMe ? 'bg-white/10 border-white/20 text-white' : 'bg-slate-50 border-slate-200 text-slate-800'
                        }`}>
                          <FileText className={`h-8 w-8 flex-shrink-0 ${isMe ? 'text-white' : 'text-brand-orange'}`} />
                          <div className="min-w-0 flex-1">
                            <h5 className="text-[10px] font-black truncate leading-snug">{m.fileName}</h5>
                            <p className={`text-[8px] font-bold ${isMe ? 'text-white/60' : 'text-slate-400'}`}>{m.fileSize}</p>
                          </div>
                          <a 
                            href={m.fileUrl} 
                            download={m.fileName}
                            className={`flex h-7 w-7 items-center justify-center rounded-md border transition-all ${
                              isMe 
                                ? 'bg-white/15 hover:bg-white/30 border-white/20 text-white' 
                                : 'bg-white hover:bg-slate-100 border-slate-200 text-brand-navy shadow-xs'
                            }`}
                          >
                            <Download className="h-3.5 w-3.5" />
                          </a>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              );
            })
          )}
          <div ref={chatEndRef} />
        </div>

        {/* Contact counterpart typing indicator */}
        {typingIndicator && (
          <div className="px-6 py-1 bg-slate-50 text-[10px] font-mono text-slate-400 font-semibold border-t border-slate-100" id="chat-typing-line">
            {typingIndicator}
          </div>
        )}

        {/* Bottom bar message input */}
        <div className="p-3 md:p-4 border-t border-stone-200 bg-white">
          <form onSubmit={handleSendMessage} className="flex items-center space-x-2" id="chat-input-row">
            <input 
              type="file" 
              ref={fileInputRef}
              className="hidden" 
              onChange={handleFileChange}
              id="file-composer-input"
            />
            
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="flex h-10 w-10 items-center justify-center rounded-xl border border-slate-200 bg-slate-50 text-slate-500 hover:text-brand-navy transition-all cursor-pointer"
              title="Attach File/Image"
            >
              <Paperclip className="h-4 w-4" />
            </button>

            <input 
              type="text"
              placeholder={activeTab === 'group' ? "Write a message to group discussion..." : "Write a private chat message..."}
              className="flex-1 h-10 rounded-xl border border-slate-200 bg-slate-50 px-4 text-xs text-brand-black outline-none placeholder-slate-400 transition-all focus:bg-white focus:border-brand-navy focus:ring-1 focus:ring-brand-navy"
              value={inputMessage}
              onChange={(e) => setInputMessage(e.target.value)}
              disabled={isSending}
              id="chat-content-input"
            />

            <button
              type="submit"
              disabled={isSending || !inputMessage.trim()}
              className={`flex h-10 w-10 items-center justify-center rounded-xl text-white transition-all disabled:opacity-50 shadow-xs cursor-pointer ${
                currentUser.role === 'lecturer' 
                  ? 'bg-brand-navy hover:bg-brand-navy/90' 
                  : 'bg-brand-orange hover:bg-brand-orange/90'
              }`}
            >
              <Send className="h-4 w-4" />
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
