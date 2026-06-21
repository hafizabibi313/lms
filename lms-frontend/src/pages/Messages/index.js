// src/pages/Messages.js
import './style.css';
import { useState, useEffect, useRef } from 'react';
import { FiSend, FiMessageSquare, FiPlus, FiSearch, FiX } from 'react-icons/fi';
import Sidebar from '../../components/Sidebar';
import API from '../../api/axios';
import { useAuth } from '../../context/AuthContext';
import toast from 'react-hot-toast';

export default function Messages() {
  const { user }      = useAuth();
  const [inbox,       setInbox]       = useState([]);
  const [active,      setActive]      = useState(null);
  const [messages,    setMessages]    = useState([]);
  const [text,        setText]        = useState('');
  const [loading,     setLoading]     = useState(true);
  const [showNew,     setShowNew]     = useState(false);
  const [allUsers,    setAllUsers]    = useState([]);
  const [userSearch,  setUserSearch]  = useState('');
  const bottomRef = useRef(null);

  useEffect(() => { fetchInbox(); fetchAllUsers(); }, []);
  useEffect(() => { if (active) fetchConversation(active.user_id); }, [active]);
  useEffect(() => { bottomRef.current?.scrollIntoView({ behavior: 'smooth' }); }, [messages]);

  const fetchInbox = async () => {
    try {
      const res = await API.get('/messages/inbox');
      setInbox(res.data.data || []);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const fetchAllUsers = async () => {
    try {
      const res = await API.get('/users/all');
      setAllUsers(res.data.data || []);
    } catch (err) {
      console.error('fetchAllUsers error:', err);
    }
  };

  const fetchConversation = async (userId) => {
    try {
      const res = await API.get(`/messages/conversation/${userId}`);
      setMessages(res.data.data || []);
    } catch (err) {
      console.error(err);
    }
  };

  const sendMessage = async () => {
    if (!text.trim() || !active) return;
    try {
      await API.post('/messages', {
        receiver_id:  active.user_id,
        message_text: text.trim()
      });
      setText('');
      fetchConversation(active.user_id);
      fetchInbox();
    } catch (err) {
      toast.error('Failed to send message.');
    }
  };

  const startConversation = (u) => {
    setActive({ user_id: u.user_id, full_name: u.full_name, role: u.role });
    setShowNew(false);
    setUserSearch('');
  };

  const initials = (name) =>
    name?.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2);

  // Combine allUsers + inbox contacts (for non-admin)
  const inboxExtras = inbox.filter(i => !allUsers.find(u => u.user_id === i.user_id));
  const combinedUsers = [
    ...allUsers,
    ...inboxExtras.map(i => ({ user_id: i.user_id, full_name: i.full_name, role: i.role, email: '' }))
  ];
  const displayUsers = combinedUsers.filter(u =>
    u.full_name.toLowerCase().includes(userSearch.toLowerCase()) ||
    (u.email || '').toLowerCase().includes(userSearch.toLowerCase())
  );

  return (
    <div className="layout">
      <Sidebar />
      <main className="main-content" style={{ padding: 0 }}>
        <div style={{ display: 'flex', height: '100vh' }}>

          {/* ── LEFT: Inbox ── */}
          <div style={{
            width: 300, borderRight: '1px solid #E2E8F0',
            background: '#fff', display: 'flex', flexDirection: 'column', flexShrink: 0
          }}>
            <div style={{
              padding: '16px', borderBottom: '1px solid #E2E8F0',
              display: 'flex', alignItems: 'center', justifyContent: 'space-between'
            }}>
              <h2 style={{ fontSize: 16, fontWeight: 700 }}>Messages</h2>
              <button className="btn btn-primary btn-sm" onClick={() => setShowNew(true)}>
                <FiPlus /> New
              </button>
            </div>

            <div style={{ flex: 1, overflowY: 'auto' }}>
              {loading ? (
                <div className="loading-page"><div className="spinner" /></div>
              ) : inbox.length === 0 ? (
                <div className="empty-state" style={{ padding: 32 }}>
                  <FiMessageSquare size={36} color="#CBD5E1" />
                  <h3 style={{ marginTop: 10 }}>No conversations</h3>
                  <p>Click <strong>+ New</strong> to start chatting!</p>
                </div>
              ) : inbox.map(conv => (
                <div
                  key={conv.user_id}
                  onClick={() => setActive(conv)}
                  style={{
                    padding: '12px 16px', cursor: 'pointer',
                    display: 'flex', alignItems: 'center', gap: 10,
                    background: active?.user_id === conv.user_id ? '#EFF6FF' : 'transparent',
                    borderBottom: '1px solid #F1F5F9', transition: 'background 0.15s'
                  }}
                >
                  <div className="avatar" style={{ flexShrink: 0 }}>{initials(conv.full_name)}</div>
                  <div style={{ flex: 1, overflow: 'hidden' }}>
                    <div style={{ fontWeight: 600, fontSize: 13 }}>{conv.full_name}</div>
                    <div style={{ fontSize: 12, color: '#94A3B8', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                      {conv.last_message}
                    </div>
                  </div>
                  {conv.unread_count > 0 && (
                    <span style={{
                      background: '#2563EB', color: '#fff', borderRadius: '50%',
                      width: 20, height: 20, display: 'flex', alignItems: 'center',
                      justifyContent: 'center', fontSize: 10, fontWeight: 700, flexShrink: 0
                    }}>
                      {conv.unread_count}
                    </span>
                  )}
                </div>
              ))}
            </div>
          </div>

          {/* ── RIGHT: Chat ── */}
          {active ? (
            <div style={{ flex: 1, display: 'flex', flexDirection: 'column', background: '#F8FAFC', minWidth: 0 }}>
              <div style={{
                padding: '14px 20px', background: '#fff',
                borderBottom: '1px solid #E2E8F0',
                display: 'flex', alignItems: 'center', gap: 10
              }}>
                <div className="avatar">{initials(active.full_name)}</div>
                <div>
                  <div style={{ fontWeight: 600 }}>{active.full_name}</div>
                  <div style={{ fontSize: 12, color: '#94A3B8', textTransform: 'capitalize' }}>{active.role}</div>
                </div>
              </div>

              <div style={{ flex: 1, overflowY: 'auto', padding: '16px 20px', display: 'flex', flexDirection: 'column', gap: 10 }}>
                {messages.length === 0 && (
                  <div className="empty-state">
                    
                    <p>Say hello to {active.full_name}!</p>
                  </div>
                )}
                {messages.map(msg => {
                  const isMe = msg.sender_id === user?.user_id;
                  return (
                    <div key={msg.message_id} style={{ display: 'flex', justifyContent: isMe ? 'flex-end' : 'flex-start' }}>
                      <div style={{
                        maxWidth: '65%', padding: '10px 14px', borderRadius: 12,
                        background: isMe ? '#2563EB' : '#fff',
                        color: isMe ? '#fff' : '#1E293B',
                        boxShadow: '0 1px 2px rgba(0,0,0,0.08)',
                        fontSize: 14, lineHeight: 1.5,
                        borderBottomRightRadius: isMe ? 4 : 12,
                        borderBottomLeftRadius:  isMe ? 12 : 4,
                      }}>
                        {msg.message_text}
                        <div style={{ fontSize: 10, opacity: 0.6, marginTop: 4, textAlign: 'right' }}>
                          {new Date(msg.sent_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                        </div>
                      </div>
                    </div>
                  );
                })}
                <div ref={bottomRef} />
              </div>

              <div style={{
                padding: '12px 20px', background: '#fff',
                borderTop: '1px solid #E2E8F0',
                display: 'flex', gap: 10, alignItems: 'center'
              }}>
                <input
                  className="form-control"
                  placeholder={`Message ${active.full_name}...`}
                  value={text}
                  onChange={e => setText(e.target.value)}
                  onKeyDown={e => e.key === 'Enter' && !e.shiftKey && sendMessage()}
                />
                <button className="btn btn-primary" onClick={sendMessage} disabled={!text.trim()} style={{ flexShrink: 0 }}>
                  <FiSend />
                </button>
              </div>
            </div>
          ) : (
            <div style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', background: '#F8FAFC' }}>
              <div className="empty-state">
                
                <h3>Start a Conversation</h3>
                <p>Select from inbox or click <strong>+ New</strong> to message someone.</p>
                <button className="btn btn-primary" style={{ marginTop: 16 }} onClick={() => setShowNew(true)}>
                  <FiPlus /> New Message
                </button>
              </div>
            </div>
          )}
        </div>

        {/* ── NEW MESSAGE MODAL ── */}
        {showNew && (
          <div className="modal-overlay" onClick={() => setShowNew(false)}>
            <div className="modal" style={{ maxWidth: 420 }} onClick={e => e.stopPropagation()}>
              <div className="modal-header">
                <h3 className="modal-title">New Message</h3>
                <button className="modal-close" onClick={() => { setShowNew(false); setUserSearch(''); }}>
                  <FiX />
                </button>
              </div>
              <p style={{ fontSize: 13, color: '#64748B', marginBottom: 12 }}>
                Select a person to start a conversation:
              </p>
              <div style={{ position: 'relative', marginBottom: 16 }}>
                <FiSearch style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)', color: '#94A3B8' }} />
                <input
                  className="form-control"
                  style={{ paddingLeft: 36 }}
                  placeholder="Search by name or email..."
                  value={userSearch}
                  onChange={e => setUserSearch(e.target.value)}
                  autoFocus
                />
              </div>
              <div style={{ maxHeight: 320, overflowY: 'auto' }}>
                {displayUsers.length === 0 ? (
                  <div className="empty-state" style={{ padding: 24 }}>
                    <p>No users found.</p>
                  </div>
                ) : displayUsers.map(u => (
                  <div
                    key={u.user_id}
                    onClick={() => startConversation(u)}
                    style={{
                      display: 'flex', alignItems: 'center', gap: 12,
                      padding: '10px 12px', borderRadius: 8, cursor: 'pointer',
                      marginBottom: 4, transition: 'background 0.15s'
                    }}
                    onMouseEnter={e => e.currentTarget.style.background = '#EFF6FF'}
                    onMouseLeave={e => e.currentTarget.style.background = 'transparent'}
                  >
                    <div className="avatar" style={{ width: 38, height: 38, fontSize: 14 }}>
                      {initials(u.full_name)}
                    </div>
                    <div style={{ flex: 1 }}>
                      <div style={{ fontWeight: 600, fontSize: 14 }}>{u.full_name}</div>
                      <div style={{ fontSize: 12, color: '#94A3B8' }}>
                        {u.email && <span>{u.email} · </span>}
                        <span style={{ textTransform: 'capitalize' }}>{u.role}</span>
                      </div>
                    </div>
                    <span style={{ fontSize: 12, color: '#2563EB', fontWeight: 500 }}>Message →</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

      </main>
    </div>
  );
}
