import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Card } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { Input } from '../components/ui/Input';
import { useAuth } from '../context/AuthContext';
import { fetchGrievances, fetchGrievanceHistory, fetchMessages, sendMessage } from '../lib/api';
import { Grievance, GrievanceHistoryItem, GrievanceMessage } from '../types';

export default function GuestMessages() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [grievances, setGrievances] = useState<Grievance[]>([]);
  const [selectedGrievanceId, setSelectedGrievanceId] = useState<string>('');
  const [messages, setMessages] = useState<GrievanceMessage[]>([]);
  const [history, setHistory] = useState<GrievanceHistoryItem[]>([]);
  const [newMessage, setNewMessage] = useState('');
  const [loadingGrievances, setLoadingGrievances] = useState(true);
  const [loadingMessages, setLoadingMessages] = useState(false);
  const [sending, setSending] = useState(false);
  const [activeTab, setActiveTab] = useState<'chat' | 'timeline'>('chat');

  useEffect(() => {
    if (user?.id) {
      setLoadingGrievances(true);
      fetchGrievances({ userId: user.id })
        .then((list) => {
          setGrievances(list);
          if (list.length > 0) {
            setSelectedGrievanceId(list[0].id);
          }
        })
        .catch(console.error)
        .finally(() => setLoadingGrievances(false));
    }
  }, [user?.id]);

  useEffect(() => {
    if (selectedGrievanceId) {
      setLoadingMessages(true);
      Promise.all([
        fetchMessages(selectedGrievanceId).catch(() => []),
        fetchGrievanceHistory(selectedGrievanceId).catch(() => []),
      ])
        .then(([msgs, hist]) => {
          setMessages(msgs);
          setHistory(hist);
        })
        .finally(() => setLoadingMessages(false));
    } else {
      setMessages([]);
      setHistory([]);
    }
  }, [selectedGrievanceId]);

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedGrievanceId || !newMessage.trim()) return;

    setSending(true);
    try {
      const msg = await sendMessage(selectedGrievanceId, newMessage.trim());
      setMessages(prev => [...prev, msg]);
      setNewMessage('');
    } catch (err: any) {
      alert(`Failed to send message: ${err.message}`);
    } finally {
      setSending(false);
    }
  };

  const selectedGrievance = grievances.find(g => g.id === selectedGrievanceId);

  return (
    <main className="w-full max-w-container-max mx-auto px-margin-mobile md:px-margin-desktop py-stack-lg pb-32 md:pb-stack-lg">
      <header className="mb-stack-lg flex flex-col md:flex-row justify-between items-start md:items-end gap-4">
        <div>
          <h1 className="font-headline-lg text-headline-lg md:font-display-lg md:text-display-lg text-primary mb-2">
            Guest Concierge & Messages
          </h1>
          <p className="font-body-lg text-body-lg text-on-surface-variant">
            Direct real-time communication with the hotel duty manager and service staff.
          </p>
        </div>
        <Button onClick={() => navigate('/guest/request')}>
          <span className="material-symbols-outlined text-[18px] mr-2">add_circle</span>
          New Request
        </Button>
      </header>

      {loadingGrievances ? (
        <Card className="p-8 text-center text-sm text-on-surface-variant">
          Loading your service tickets...
        </Card>
      ) : grievances.length === 0 ? (
        <Card className="p-12 text-center text-on-surface-variant max-w-xl mx-auto space-y-4">
          <span className="material-symbols-outlined text-4xl text-champagne">chat_bubble_outline</span>
          <h3 className="font-title-lg text-title-lg text-primary">No Active Requests</h3>
          <p className="text-sm">You do not have any open inquiries or grievance tickets registered yet.</p>
          <Button onClick={() => navigate('/guest/request')}>
            Submit an Inquiry / Request
          </Button>
        </Card>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-gutter">
          {/* Left Column: Tickets List */}
          <div className="lg:col-span-1 space-y-3">
            <h2 className="font-label-caps text-label-caps text-on-surface-variant uppercase flex items-center gap-2">
              <span className="material-symbols-outlined text-[16px]">receipt_long</span> Your Requests ({grievances.length})
            </h2>

            <div className="space-y-2 max-h-[600px] overflow-y-auto pr-1">
              {grievances.map(g => {
                const isSelected = g.id === selectedGrievanceId;
                return (
                  <Card 
                    key={g.id}
                    onClick={() => setSelectedGrievanceId(g.id)}
                    className={`p-4 cursor-pointer transition-all border ${
                      isSelected 
                        ? 'border-primary shadow-sm bg-surface-container-lowest' 
                        : 'border-outline-variant hover:border-outline bg-surface'
                    }`}
                  >
                    <div className="flex justify-between items-start mb-1.5">
                      <span className="font-mono text-xs font-semibold text-primary">{g.id}</span>
                      <span className={`text-[10px] uppercase font-bold px-2 py-0.5 rounded ${
                        g.status === 'resolved' 
                          ? 'bg-emerald-100 text-emerald-800' 
                          : g.status === 'escalated'
                          ? 'bg-red-100 text-red-800'
                          : 'bg-amber-100 text-amber-800'
                      }`}>
                        {g.status}
                      </span>
                    </div>
                    <h4 className="font-medium text-sm text-primary mb-1 line-clamp-1">{g.title}</h4>
                    <p className="text-xs text-on-surface-variant line-clamp-2 mb-2">{g.description}</p>
                    <div className="flex justify-between items-center text-[11px] text-on-surface-variant pt-2 border-t border-outline-variant/50">
                      <span>{g.department}</span>
                      <span className="font-mono">{new Date(g.createdAt).toLocaleDateString()}</span>
                    </div>
                  </Card>
                );
              })}
            </div>
          </div>

          {/* Right Column: Active Conversation & Updates */}
          <div className="lg:col-span-2 space-y-4">
            {selectedGrievance && (
              <Card className="p-5 flex flex-col h-[600px] border-outline-variant">
                {/* Conversation Header */}
                <div className="pb-3 border-b border-outline-variant flex flex-col sm:flex-row justify-between items-start sm:items-center gap-2">
                  <div>
                    <div className="flex items-center gap-2">
                      <h3 className="font-title-lg text-title-lg text-primary">{selectedGrievance.title}</h3>
                      <span className="font-mono text-xs text-on-surface-variant">({selectedGrievance.id})</span>
                    </div>
                    <span className="text-xs text-on-surface-variant">
                      Assigned Department: <strong className="text-primary">{selectedGrievance.department}</strong> | Suite: <strong className="text-primary">{selectedGrievance.roomNumber}</strong>
                    </span>
                  </div>

                  <div className="flex bg-surface-container-low p-0.5 rounded border border-outline-variant text-xs">
                    <button
                      type="button"
                      onClick={() => setActiveTab('chat')}
                      className={`px-3 py-1 rounded font-medium transition-colors ${
                        activeTab === 'chat' ? 'bg-primary text-on-primary' : 'text-on-surface-variant hover:text-primary'
                      }`}
                    >
                      Live Chat ({messages.length})
                    </button>
                    <button
                      type="button"
                      onClick={() => setActiveTab('timeline')}
                      className={`px-3 py-1 rounded font-medium transition-colors ${
                        activeTab === 'timeline' ? 'bg-primary text-on-primary' : 'text-on-surface-variant hover:text-primary'
                      }`}
                    >
                      Audit Trail ({history.length})
                    </button>
                  </div>
                </div>

                {/* Body: Chat Tab */}
                {activeTab === 'chat' && (
                  <>
                    <div className="flex-1 overflow-y-auto p-4 space-y-3">
                      {loadingMessages ? (
                        <div className="h-full flex items-center justify-center text-xs text-on-surface-variant">
                          Loading messages...
                        </div>
                      ) : messages.length === 0 ? (
                        <div className="h-full flex flex-col items-center justify-center text-center text-on-surface-variant space-y-2">
                          <span className="material-symbols-outlined text-3xl text-outline">forum</span>
                          <p className="text-xs">No direct messages sent yet for this request.</p>
                          <p className="text-[11px]">Send a note below to reach hotel management.</p>
                        </div>
                      ) : (
                        messages.map(m => {
                          const isMe = m.senderId === user?.id;
                          return (
                            <div 
                              key={m.id} 
                              className={`flex flex-col ${isMe ? 'items-end' : 'items-start'}`}
                            >
                              <div className={`max-w-[85%] rounded-xl p-3 text-xs ${
                                isMe 
                                  ? 'bg-primary text-on-primary rounded-br-none' 
                                  : 'bg-surface-container-high text-on-surface rounded-bl-none border border-outline-variant/60'
                              }`}>
                                <div className="flex items-center justify-between gap-4 text-[10px] opacity-75 mb-1">
                                  <span className="font-semibold">{m.senderName} ({m.senderRole})</span>
                                  <span className="font-mono">{new Date(m.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                                </div>
                                <p className="whitespace-pre-wrap">{m.messageText}</p>
                              </div>
                            </div>
                          );
                        })
                      )}
                    </div>

                    {/* Input Area */}
                    <form onSubmit={handleSendMessage} className="pt-3 border-t border-outline-variant flex gap-2">
                      <Input 
                        id="guest-chat-input"
                        placeholder="Message hotel management regarding this request..."
                        value={newMessage}
                        onChange={e => setNewMessage(e.target.value)}
                        className="flex-1 text-xs"
                        disabled={sending}
                      />
                      <Button type="submit" disabled={sending || !newMessage.trim()}>
                        <span>{sending ? 'Sending...' : 'Send'}</span>
                        {!sending && <span className="material-symbols-outlined text-[16px] ml-1.5">send</span>}
                      </Button>
                    </form>
                  </>
                )}

                {/* Body: Timeline Tab */}
                {activeTab === 'timeline' && (
                  <div className="flex-1 overflow-y-auto p-4 space-y-3">
                    {history.length === 0 ? (
                      <div className="text-xs text-on-surface-variant text-center py-8">
                        No official history milestones logged yet.
                      </div>
                    ) : (
                      history.map(item => (
                        <div key={item.id} className="p-3 bg-surface-container-low rounded border border-outline-variant text-xs">
                          <div className="flex justify-between items-center text-[11px] text-on-surface-variant mb-1">
                            <span className="font-semibold text-primary">{item.changedByName || 'Duty Staff'}</span>
                            <span className="font-mono">{new Date(item.timestamp).toLocaleString()}</span>
                          </div>
                          <p className="text-on-surface">{item.action}</p>
                        </div>
                      ))
                    )}
                  </div>
                )}
              </Card>
            )}
          </div>
        </div>
      )}
    </main>
  );
}
