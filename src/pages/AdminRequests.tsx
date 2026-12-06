import React, { useEffect, useState, useCallback } from 'react';
import { Card } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { Modal } from '../components/ui/Modal';
import { Select } from '../components/ui/Select';
import { Input } from '../components/ui/Input';
import { Badge } from '../components/ui/Badge';
import { 
  fetchGrievances, 
  updateGrievance, 
  fetchDepartments, 
  fetchGrievanceHistory,
  fetchRecommendations,
  approveRecommendation,
  rejectRecommendation,
  investigateGrievance,
  fetchMessages,
  sendMessage
} from '../lib/api';
import { useAuth } from '../context/AuthContext';
import { Grievance, Department, GrievanceHistoryItem, AIRecommendation, GrievanceMessage } from '../types';

export default function AdminRequests() {
  const { user } = useAuth();
  const [grievances, setGrievances] = useState<Grievance[]>([]);
  const [departments, setDepartments] = useState<Department[]>([]);
  const [loading, setLoading] = useState(true);

  // Filters
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [deptFilter, setDeptFilter] = useState('all');
  const [priorityFilter, setPriorityFilter] = useState('all');

  // Edit / Manage Modal State
  const [selectedGrievance, setSelectedGrievance] = useState<Grievance | null>(null);
  const [history, setHistory] = useState<GrievanceHistoryItem[]>([]);
  const [recommendations, setRecommendations] = useState<AIRecommendation[]>([]);
  const [messages, setMessages] = useState<GrievanceMessage[]>([]);
  const [adminMessageInput, setAdminMessageInput] = useState('');
  const [sendingMessage, setSendingMessage] = useState(false);
  const [activeTab, setActiveTab] = useState<'details' | 'ai' | 'messages' | 'history'>('details');

  const [editStatus, setEditStatus] = useState('');
  const [editPriority, setEditPriority] = useState('');
  const [editDepartment, setEditDepartment] = useState('');
  const [internalNote, setInternalNote] = useState('');
  const [updating, setUpdating] = useState(false);
  const [loadingModalData, setLoadingModalData] = useState(false);
  const [actionInProgress, setActionInProgress] = useState<string | null>(null);

  const loadData = useCallback(() => {
    setLoading(true);
    Promise.all([fetchGrievances(), fetchDepartments()])
      .then(([gList, dList]) => {
        setGrievances(gList);
        setDepartments(dList);
      })
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    loadData();
    const handleCreated = () => loadData();
    window.addEventListener('resolveai:grievance_created', handleCreated);
    return () => window.removeEventListener('resolveai:grievance_created', handleCreated);
  }, [loadData]);

  const loadModalDetails = async (g: Grievance) => {
    setLoadingModalData(true);
    try {
      const [hist, recs, msgs] = await Promise.all([
        fetchGrievanceHistory(g.id).catch(() => []),
        fetchRecommendations(g.id).catch(() => []),
        fetchMessages(g.id).catch(() => []),
      ]);
      setHistory(hist);
      setRecommendations(recs);
      setMessages(msgs);
    } catch (e) {
      console.error('Failed to load modal details:', e);
    } finally {
      setLoadingModalData(false);
    }
  };

  const handleOpenGrievance = (g: Grievance) => {
    setSelectedGrievance(g);
    setEditStatus(g.status);
    setEditPriority(g.priority);
    setEditDepartment(g.departmentId);
    setInternalNote('');
    setActiveTab('details');
    loadModalDetails(g);
  };

  const handleUpdate = async () => {
    if (!selectedGrievance) return;
    setUpdating(true);
    
    try {
      await updateGrievance(selectedGrievance.id, {
        status: editStatus,
        priority: editPriority,
        departmentId: editDepartment,
        internalNote: internalNote.trim() || undefined,
      });
      loadData();
      if (selectedGrievance) {
        loadModalDetails(selectedGrievance);
      }
    } catch (e) {
      console.error('Failed to update grievance:', e);
    } finally {
      setUpdating(false);
    }
  };

  const handleApproveRecommendation = async (recId: string) => {
    setActionInProgress(recId);
    try {
      await approveRecommendation(recId);
      loadData();
      if (selectedGrievance) {
        await loadModalDetails(selectedGrievance);
        // Refresh local grievance status
        setSelectedGrievance(prev => prev ? { ...prev, status: 'assigned' } : null);
        setEditStatus('assigned');
      }
    } catch (e: any) {
      alert(`Approval error: ${e.message}`);
    } finally {
      setActionInProgress(null);
    }
  };

  const handleRejectRecommendation = async (recId: string) => {
    const reason = prompt('Optional reason for rejection:', 'Manual staff triage preferred');
    if (reason === null) return;
    setActionInProgress(recId);
    try {
      await rejectRecommendation(recId, reason);
      loadData();
      if (selectedGrievance) {
        await loadModalDetails(selectedGrievance);
      }
    } catch (e: any) {
      alert(`Rejection error: ${e.message}`);
    } finally {
      setActionInProgress(null);
    }
  };

  const handleRunInvestigation = async () => {
    if (!selectedGrievance) return;
    setActionInProgress('investigation');
    try {
      await investigateGrievance(selectedGrievance.id);
      loadData();
      await loadModalDetails(selectedGrievance);
      setActiveTab('ai');
    } catch (e: any) {
      alert(`Investigation error: ${e.message}`);
    } finally {
      setActionInProgress(null);
    }
  };

  const handleSendAdminMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedGrievance || !adminMessageInput.trim()) return;

    setSendingMessage(true);
    try {
      const newMsg = await sendMessage(selectedGrievance.id, adminMessageInput.trim());
      setMessages(prev => [...prev, newMsg]);
      setAdminMessageInput('');
      loadModalDetails(selectedGrievance);
    } catch (e: any) {
      alert(`Message error: ${e.message}`);
    } finally {
      setSendingMessage(false);
    }
  };

  const filtered = grievances.filter(g => {
    const matchesSearch = 
      g.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
      g.description.toLowerCase().includes(searchTerm.toLowerCase()) ||
      g.guestName.toLowerCase().includes(searchTerm.toLowerCase()) ||
      g.roomNumber.toLowerCase().includes(searchTerm.toLowerCase()) ||
      g.id.toLowerCase().includes(searchTerm.toLowerCase());

    const matchesStatus = statusFilter === 'all' || g.status === statusFilter;
    const matchesDept = deptFilter === 'all' || g.departmentId === deptFilter;
    const matchesPriority = priorityFilter === 'all' || g.priority === priorityFilter;

    return matchesSearch && matchesStatus && matchesDept && matchesPriority;
  });

  return (
    <div className="space-y-stack-md">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h2 className="font-headline-lg text-headline-lg text-primary">Grievance & Resolution Log</h2>
          <p className="text-sm text-on-surface-variant">
            AI-assisted guest grievance management, automated policy retrieval, and human-in-the-loop approval.
          </p>
        </div>
      </div>

      {/* Filter Bar */}
      <Card className="p-4 border-outline-variant shadow-none">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <Input 
            id="search"
            placeholder="Search by case ID, guest, room, or issue..."
            value={searchTerm}
            onChange={e => setSearchTerm(e.target.value)}
          />

          <Select 
            id="status-filter"
            value={statusFilter}
            onChange={e => setStatusFilter(e.target.value)}
            options={[
              { value: 'all', label: 'All Statuses' },
              { value: 'open', label: 'Open' },
              { value: 'assigned', label: 'Assigned' },
              { value: 'in_progress', label: 'In Progress' },
              { value: 'resolved', label: 'Resolved' },
              { value: 'escalated', label: 'Escalated' },
              { value: 'closed', label: 'Closed' },
            ]}
          />

          <Select 
            id="dept-filter"
            value={deptFilter}
            onChange={e => setDeptFilter(e.target.value)}
            options={[
              { value: 'all', label: 'All Departments' },
              ...departments.map(d => ({ value: d.id, label: d.name })),
            ]}
          />

          <Select 
            id="priority-filter"
            value={priorityFilter}
            onChange={e => setPriorityFilter(e.target.value)}
            options={[
              { value: 'all', label: 'All Priorities' },
              { value: 'urgent', label: 'Urgent' },
              { value: 'high', label: 'High' },
              { value: 'medium', label: 'Medium' },
              { value: 'low', label: 'Low' },
            ]}
          />
        </div>
      </Card>

      {/* Table */}
      <Card className="border-outline-variant shadow-none overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-surface border-b border-outline-variant">
                {['Case ID', 'Guest / Suite', 'Issue Summary', 'Department', 'Priority', 'Status', 'AI Staged', 'SLA Window'].map(th => (
                  <th key={th} className="font-label-caps text-[10px] text-on-surface-variant uppercase tracking-widest py-3 px-4 font-semibold whitespace-nowrap">
                    {th}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="font-body-md text-body-md text-on-surface">
              {loading ? (
                <tr>
                  <td colSpan={8} className="text-center py-8 text-sm text-on-surface-variant">
                    Loading grievances from database...
                  </td>
                </tr>
              ) : filtered.length === 0 ? (
                <tr>
                  <td colSpan={8} className="text-center py-8 text-sm text-on-surface-variant">
                    No grievances matched your search and filter criteria.
                  </td>
                </tr>
              ) : (
                filtered.map(req => (
                  <tr 
                    key={req.id} 
                    onClick={() => handleOpenGrievance(req)}
                    className="border-b border-outline-variant hover:bg-surface-container-lowest transition-colors group cursor-pointer"
                  >
                    <td className="py-3.5 px-4 font-mono text-xs font-semibold text-primary whitespace-nowrap">
                      {req.id}
                    </td>
                    <td className="py-3.5 px-4 whitespace-nowrap">
                      <div className="font-medium text-sm text-primary">{req.guestName}</div>
                      <div className="text-[11px] text-on-surface-variant font-mono">Suite {req.roomNumber}</div>
                    </td>
                    <td className="py-3.5 px-4 min-w-[200px]">
                      <div className="font-medium text-sm text-primary group-hover:text-champagne transition-colors flex items-center gap-1.5">
                        {req.title}
                        {req.attachmentUrl && (
                          <span className="material-symbols-outlined text-[14px] text-champagne" title="Has attachment">
                            attachment
                          </span>
                        )}
                      </div>
                      <div className="text-xs text-on-surface-variant truncate max-w-xs">{req.description}</div>
                    </td>
                    <td className="py-3.5 px-4 text-xs text-on-surface-variant whitespace-nowrap">
                      {req.department}
                    </td>
                    <td className="py-3.5 px-4 whitespace-nowrap">
                      <Badge variant={req.priority}>{req.priority}</Badge>
                    </td>
                    <td className="py-3.5 px-4 whitespace-nowrap">
                      {req.status === 'in_progress' ? (
                        <span className="inline-flex items-center gap-1.5 text-xs font-medium text-blue-700 bg-blue-50 px-2 py-0.5 rounded">
                          <span className="w-1.5 h-1.5 rounded-full bg-blue-600"></span> In Progress
                        </span>
                      ) : req.status === 'resolved' ? (
                        <span className="inline-flex items-center gap-1 text-xs font-medium text-emerald-800 bg-emerald-50 px-2 py-0.5 rounded">
                          <span className="material-symbols-outlined text-[14px]">done</span> Resolved
                        </span>
                      ) : req.status === 'escalated' ? (
                        <span className="inline-flex items-center gap-1 text-xs font-medium text-red-800 bg-red-50 px-2 py-0.5 rounded">
                          <span className="material-symbols-outlined text-[14px]">priority_high</span> Escalated
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1.5 text-xs font-medium text-amber-800 bg-amber-50 px-2 py-0.5 rounded">
                          <span className="w-1.5 h-1.5 rounded-full bg-amber-600"></span> {req.status}
                        </span>
                      )}
                    </td>
                    <td className="py-3.5 px-4 whitespace-nowrap">
                      {req.aiCategory ? (
                        <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-purple-700 bg-purple-50 dark:bg-purple-950/40 px-2 py-0.5 rounded border border-purple-200 dark:border-purple-800/40">
                          <span className="material-symbols-outlined text-[12px]">psychology</span>
                          {req.aiCategory}
                        </span>
                      ) : (
                        <span className="text-xs text-on-surface-variant">-</span>
                      )}
                    </td>
                    <td className="py-3.5 px-4 text-xs whitespace-nowrap">
                      {req.sla ? (
                        <span className={`px-2 py-0.5 rounded text-[11px] font-medium ${
                          req.sla.isBreached 
                            ? 'bg-red-50 text-red-700 font-semibold' 
                            : 'bg-emerald-50 text-emerald-800'
                        }`}>
                          {req.sla.remainingFormatted}
                        </span>
                      ) : '-'}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </Card>

      {/* Grievance Management & AI Control Modal */}
      <Modal
        isOpen={Boolean(selectedGrievance)}
        onClose={() => setSelectedGrievance(null)}
        title={`Grievance Control Center: ${selectedGrievance?.id}`}
        maxWidth="max-w-4xl"
        footer={
          <div className="flex gap-3 w-full justify-between items-center">
            <Button 
              variant="outline" 
              size="sm"
              onClick={handleRunInvestigation}
              disabled={actionInProgress === 'investigation'}
            >
              <span className="material-symbols-outlined text-[16px] mr-1.5 text-purple-600">smart_toy</span>
              {actionInProgress === 'investigation' ? 'AI Investigating...' : 'Trigger AI Agent'}
            </Button>
            <div className="flex gap-2">
              <Button variant="ghost" onClick={() => setSelectedGrievance(null)} disabled={updating}>Close</Button>
              <Button onClick={handleUpdate} disabled={updating}>{updating ? 'Saving...' : 'Save Manual Changes'}</Button>
            </div>
          </div>
        }
      >
        {selectedGrievance && (
          <div className="space-y-4">
            {/* Header Summary Strip */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3 p-3 bg-surface-container-low rounded border border-outline-variant text-xs">
              <div>
                <span className="font-label-caps uppercase text-on-surface-variant block mb-0.5">Guest & Room</span>
                <span className="font-semibold text-primary">{selectedGrievance.guestName}</span>
                <div className="text-on-surface-variant font-mono">Suite {selectedGrievance.roomNumber}</div>
              </div>
              <div>
                <span className="font-label-caps uppercase text-on-surface-variant block mb-0.5">Logged At</span>
                <span className="text-primary">{new Date(selectedGrievance.createdAt).toLocaleString()}</span>
              </div>
              <div>
                <span className="font-label-caps uppercase text-on-surface-variant block mb-0.5">Contact Method</span>
                <span className="font-medium text-primary">{selectedGrievance.contactMethod || 'In-app'}</span>
              </div>
              <div>
                <span className="font-label-caps uppercase text-on-surface-variant block mb-0.5">SLA Remaining</span>
                <span className={`font-semibold ${selectedGrievance.sla?.isBreached ? 'text-error' : 'text-emerald-700'}`}>
                  {selectedGrievance.sla?.remainingFormatted || 'Active'}
                </span>
              </div>
            </div>

            {/* Modal Tabs */}
            <div className="flex border-b border-outline-variant gap-2">
              <button
                type="button"
                onClick={() => setActiveTab('details')}
                className={`pb-2 px-3 text-xs font-semibold uppercase tracking-wider transition-colors border-b-2 ${
                  activeTab === 'details' ? 'border-primary text-primary' : 'border-transparent text-on-surface-variant hover:text-primary'
                }`}
              >
                Grievance Details
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('ai')}
                className={`pb-2 px-3 text-xs font-semibold uppercase tracking-wider transition-colors border-b-2 flex items-center gap-1.5 ${
                  activeTab === 'ai' ? 'border-purple-600 text-purple-700 font-bold' : 'border-transparent text-on-surface-variant hover:text-purple-600'
                }`}
              >
                <span className="material-symbols-outlined text-[14px]">psychology</span>
                AI Triage & Recommendations ({recommendations.length})
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('messages')}
                className={`pb-2 px-3 text-xs font-semibold uppercase tracking-wider transition-colors border-b-2 flex items-center gap-1.5 ${
                  activeTab === 'messages' ? 'border-primary text-primary' : 'border-transparent text-on-surface-variant hover:text-primary'
                }`}
              >
                <span className="material-symbols-outlined text-[14px]">chat</span>
                Guest Messages ({messages.length})
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('history')}
                className={`pb-2 px-3 text-xs font-semibold uppercase tracking-wider transition-colors border-b-2 ${
                  activeTab === 'history' ? 'border-primary text-primary' : 'border-transparent text-on-surface-variant hover:text-primary'
                }`}
              >
                Audit Log ({history.length})
              </button>
            </div>

            {/* TAB 1: DETAILS */}
            {activeTab === 'details' && (
              <div className="space-y-4">
                <div className="p-3 bg-surface rounded border border-outline-variant">
                  <h4 className="text-sm font-semibold text-primary mb-1">{selectedGrievance.title}</h4>
                  <p className="text-xs text-on-surface whitespace-pre-wrap">{selectedGrievance.description}</p>
                  
                  {selectedGrievance.attachmentUrl && (
                    <div className="mt-2 pt-2 border-t border-outline-variant/50">
                      <a 
                        href={selectedGrievance.attachmentUrl} 
                        target="_blank" 
                        rel="noreferrer"
                        className="inline-flex items-center gap-1.5 text-xs text-primary font-medium hover:underline bg-surface-container-high px-2.5 py-1 rounded"
                      >
                        <span className="material-symbols-outlined text-[14px]">attachment</span>
                        View Attachment ({selectedGrievance.attachmentName || 'Document'})
                      </a>
                    </div>
                  )}
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                  <Select 
                    label="Status" 
                    id="edit_status_req"
                    value={editStatus}
                    onChange={e => setEditStatus(e.target.value)}
                    options={[
                      { value: 'open', label: 'Open' },
                      { value: 'assigned', label: 'Assigned' },
                      { value: 'in_progress', label: 'In Progress' },
                      { value: 'resolved', label: 'Resolved' },
                      { value: 'escalated', label: 'Escalated' },
                      { value: 'closed', label: 'Closed' },
                    ]}
                  />

                  <Select 
                    label="Priority (SLA)" 
                    id="edit_priority_req"
                    value={editPriority}
                    onChange={e => setEditPriority(e.target.value)}
                    options={[
                      { value: 'low', label: 'Low (72h)' },
                      { value: 'medium', label: 'Medium (48h)' },
                      { value: 'high', label: 'High (24h)' },
                      { value: 'urgent', label: 'Urgent (12h)' },
                    ]}
                  />
                  
                  <Select 
                    label="Assign Department" 
                    id="edit_department_req"
                    value={editDepartment}
                    onChange={e => setEditDepartment(e.target.value)}
                    options={departments.map(d => ({ value: d.id, label: d.name }))}
                  />
                </div>

                <div>
                  <label htmlFor="req-modal-note" className="text-xs font-label-caps uppercase text-on-surface-variant block mb-1">
                    Internal Operational Note (Appended to Audit Trail)
                  </label>
                  <textarea 
                    id="req-modal-note"
                    className="w-full bg-surface border border-outline-variant rounded p-2.5 text-xs text-on-surface focus:outline-none focus:border-primary"
                    rows={2}
                    value={internalNote}
                    onChange={e => setInternalNote(e.target.value)}
                    placeholder="e.g. Spoke with Chief Engineer; replacement valve ordered."
                  />
                </div>
              </div>
            )}

            {/* TAB 2: AI TRIAGE & RECOMMENDATIONS (HUMAN-IN-THE-LOOP) */}
            {activeTab === 'ai' && (
              <div className="space-y-4">
                {/* AI Triage Banner */}
                <div className="p-4 bg-purple-50/70 dark:bg-purple-950/30 border border-purple-200 dark:border-purple-800/50 rounded-lg space-y-3">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <span className="material-symbols-outlined text-purple-700">neurology</span>
                      <span className="font-semibold text-sm text-purple-950 dark:text-purple-200">Gemini Automated Triage Assessment</span>
                    </div>
                    <span className="text-[11px] font-mono text-purple-700 bg-purple-100 dark:bg-purple-900/50 px-2 py-0.5 rounded">
                      Model: Gemini 2.5 Flash
                    </span>
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs pt-1">
                    <div className="p-2 bg-white/70 dark:bg-surface rounded border border-purple-100">
                      <span className="text-on-surface-variant block text-[10px] uppercase">AI Category</span>
                      <strong className="text-primary">{selectedGrievance.aiCategory || 'Unclassified'}</strong>
                    </div>
                    <div className="p-2 bg-white/70 dark:bg-surface rounded border border-purple-100">
                      <span className="text-on-surface-variant block text-[10px] uppercase">Assessed Priority</span>
                      <strong className="text-primary uppercase">{selectedGrievance.aiPriority || selectedGrievance.priority}</strong>
                    </div>
                    <div className="p-2 bg-white/70 dark:bg-surface rounded border border-purple-100">
                      <span className="text-on-surface-variant block text-[10px] uppercase">Guest Sentiment</span>
                      <strong className="text-primary">{selectedGrievance.aiSentiment || 'Neutral'}</strong>
                    </div>
                    <div className="p-2 bg-white/70 dark:bg-surface rounded border border-purple-100">
                      <span className="text-on-surface-variant block text-[10px] uppercase">Recommended Dept</span>
                      <strong className="text-primary">{selectedGrievance.aiDepartmentName || 'Pending'}</strong>
                    </div>
                  </div>

                  {selectedGrievance.aiReasoning && (
                    <div className="text-xs text-purple-950 dark:text-purple-200 bg-white/60 dark:bg-surface/60 p-2.5 rounded border border-purple-100">
                      <span className="font-semibold block mb-0.5">Triage Rationale:</span>
                      <p>{selectedGrievance.aiReasoning}</p>
                    </div>
                  )}

                  {/* Policy RAG Citations */}
                  {selectedGrievance.ragCitations && (
                    <div className="text-xs pt-1 border-t border-purple-200/60 dark:border-purple-800/30">
                      <span className="font-semibold text-purple-900 dark:text-purple-300 block mb-1">Hotel SOP Policies Referenced (ChromaDB Vector Retrieval):</span>
                      <div className="flex flex-wrap gap-1.5">
                        {(() => {
                          try {
                            const cites = JSON.parse(selectedGrievance.ragCitations);
                            return Array.isArray(cites) ? cites.map((c: string, idx: number) => (
                              <span key={idx} className="bg-purple-100/90 dark:bg-purple-900/60 text-purple-800 dark:text-purple-200 px-2 py-0.5 rounded text-[11px] font-mono flex items-center gap-1">
                                <span className="material-symbols-outlined text-[12px]">menu_book</span>
                                {c}
                              </span>
                            )) : <span>{selectedGrievance.ragCitations}</span>;
                          } catch {
                            return <span>{selectedGrievance.ragCitations}</span>;
                          }
                        })()}
                      </div>
                    </div>
                  )}
                </div>

                {/* Staged AI Recommendations (Human-in-the-Loop) */}
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <h5 className="font-label-caps text-xs uppercase text-on-surface-variant tracking-wider flex items-center gap-1.5">
                      <span className="material-symbols-outlined text-[16px] text-amber-600">verified_user</span>
                      Human-in-the-Loop Action Approval
                    </h5>
                    <span className="text-[11px] text-on-surface-variant">
                      AI cannot execute operational changes without authorized staff approval.
                    </span>
                  </div>

                  {recommendations.length === 0 ? (
                    <div className="p-4 bg-surface-container-low rounded border border-outline-variant text-center space-y-2">
                      <p className="text-xs text-on-surface-variant">No staged AI recommendations yet for this case.</p>
                      <Button size="sm" variant="outline" onClick={handleRunInvestigation} disabled={actionInProgress === 'investigation'}>
                        {actionInProgress === 'investigation' ? 'Investigating...' : 'Generate AI Resolution Plan'}
                      </Button>
                    </div>
                  ) : (
                    <div className="space-y-3">
                      {recommendations.map(rec => {
                        const isPending = rec.status === 'pending';
                        const isApproved = rec.status === 'approved';
                        const isRejected = rec.status === 'rejected';

                        let parsedActions: string[] = [];
                        try {
                          parsedActions = rec.proposedActions ? JSON.parse(rec.proposedActions) : [];
                        } catch {
                          parsedActions = rec.proposedActions ? [rec.proposedActions] : [];
                        }

                        return (
                          <div 
                            key={rec.id} 
                            className={`p-4 rounded-lg border text-xs space-y-3 transition-colors ${
                              isPending 
                                ? 'bg-amber-50/60 dark:bg-amber-950/20 border-amber-300 dark:border-amber-700/60'
                                : isApproved
                                ? 'bg-emerald-50/60 dark:bg-emerald-950/20 border-emerald-300 dark:border-emerald-700/60'
                                : 'bg-surface-container-low border-outline-variant'
                            }`}
                          >
                            <div className="flex items-center justify-between">
                              <div className="flex items-center gap-2">
                                <span className="font-mono font-semibold text-primary">{rec.id}</span>
                                <span className={`px-2 py-0.5 rounded font-semibold uppercase text-[10px] ${
                                  isPending ? 'bg-amber-100 text-amber-800' : isApproved ? 'bg-emerald-100 text-emerald-800' : 'bg-red-100 text-red-800'
                                }`}>
                                  {rec.status}
                                </span>
                              </div>
                              <span className="text-[11px] text-on-surface-variant font-mono">
                                {new Date(rec.createdAt).toLocaleString()}
                              </span>
                            </div>

                            <div>
                              <strong className="block text-primary mb-1 text-sm">{rec.summary}</strong>
                              <div className="flex gap-4 text-xs text-on-surface-variant">
                                <span>Target Dept: <strong className="text-primary">{rec.recommendedDepartment || 'Unspecified'}</strong></span>
                                <span>Suggested Priority: <strong className="text-primary uppercase">{rec.recommendedPriority || 'Unchanged'}</strong></span>
                              </div>
                            </div>

                            {/* Proposed Actions */}
                            {parsedActions.length > 0 && (
                              <div className="bg-white/80 dark:bg-surface/80 p-2.5 rounded border border-outline-variant/60">
                                <span className="font-semibold text-primary block mb-1">Proposed Resolution Steps:</span>
                                <ul className="list-disc pl-4 space-y-1 text-on-surface">
                                  {parsedActions.map((action, aIdx) => (
                                    <li key={aIdx}>{action}</li>
                                  ))}
                                </ul>
                              </div>
                            )}

                            {/* Draft Response */}
                            {rec.guestResponseDraft && (
                              <div className="bg-white/80 dark:bg-surface/80 p-2.5 rounded border border-outline-variant/60">
                                <span className="font-semibold text-primary block mb-1">Draft Response for Guest:</span>
                                <p className="italic text-on-surface whitespace-pre-wrap">{rec.guestResponseDraft}</p>
                              </div>
                            )}

                            {/* Approval Controls */}
                            {isPending && (
                              <div className="pt-2 flex items-center justify-end gap-2 border-t border-amber-200 dark:border-amber-800/40">
                                <Button 
                                  size="sm" 
                                  variant="outline" 
                                  className="text-xs text-error border-error/50 hover:bg-error/10"
                                  onClick={() => handleRejectRecommendation(rec.id)}
                                  disabled={actionInProgress === rec.id}
                                >
                                  Reject Plan
                                </Button>
                                <Button 
                                  size="sm" 
                                  className="text-xs bg-emerald-700 hover:bg-emerald-800 text-white"
                                  onClick={() => handleApproveRecommendation(rec.id)}
                                  disabled={actionInProgress === rec.id}
                                >
                                  <span className="material-symbols-outlined text-[14px] mr-1">check_circle</span>
                                  {actionInProgress === rec.id ? 'Approving...' : 'Approve & Execute Plan'}
                                </Button>
                              </div>
                            )}

                            {isApproved && (
                              <div className="text-[11px] text-emerald-800 dark:text-emerald-300 flex items-center gap-1.5 pt-1">
                                <span className="material-symbols-outlined text-[14px]">done_all</span>
                                Approved and operationalized. Case automatically moved to 'assigned'.
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* TAB 3: GUEST-ADMIN MESSAGING */}
            {activeTab === 'messages' && (
              <div className="space-y-3">
                <div className="h-64 overflow-y-auto p-3 bg-surface rounded border border-outline-variant space-y-3">
                  {messages.length === 0 ? (
                    <div className="h-full flex items-center justify-center text-xs text-on-surface-variant">
                      No communication records yet. Send a direct update below.
                    </div>
                  ) : (
                    messages.map(m => {
                      const isStaff = m.senderRole === 'admin' || m.senderRole === 'staff';
                      return (
                        <div 
                          key={m.id} 
                          className={`flex flex-col ${isStaff ? 'items-end' : 'items-start'}`}
                        >
                          <div className={`max-w-[80%] rounded-lg p-2.5 text-xs ${
                            isStaff 
                              ? 'bg-primary text-on-primary' 
                              : 'bg-surface-container-high text-on-surface'
                          }`}>
                            <div className="flex items-center justify-between gap-3 text-[10px] opacity-75 mb-1">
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

                <form onSubmit={handleSendAdminMessage} className="flex gap-2">
                  <Input 
                    id="admin-reply-input"
                    placeholder={`Reply directly to ${selectedGrievance.guestName}...`}
                    value={adminMessageInput}
                    onChange={e => setAdminMessageInput(e.target.value)}
                    className="flex-1 text-xs"
                    disabled={sendingMessage}
                  />
                  <Button type="submit" size="sm" disabled={sendingMessage || !adminMessageInput.trim()}>
                    {sendingMessage ? 'Sending...' : 'Send'}
                  </Button>
                </form>
              </div>
            )}

            {/* TAB 4: AUDIT TIMELINE */}
            {activeTab === 'history' && (
              <div className="space-y-2">
                <span className="text-xs font-label-caps uppercase text-on-surface-variant block mb-1">
                  Immutable Audit Log & Action History
                </span>
                {loadingModalData ? (
                  <div className="text-xs text-on-surface-variant">Loading timeline...</div>
                ) : history.length === 0 ? (
                  <div className="text-xs text-on-surface-variant">No actions recorded yet.</div>
                ) : (
                  <div className="max-h-64 overflow-y-auto space-y-2 text-xs pr-1">
                    {history.map((h) => (
                      <div key={h.id} className="p-2.5 bg-surface-container-low rounded border border-outline-variant/60 text-xs">
                        <div className="flex justify-between items-center text-[11px] text-on-surface-variant mb-0.5">
                          <span className="font-semibold text-primary">{h.changedByName || 'Staff'}</span>
                          <span className="font-mono">{new Date(h.timestamp).toLocaleString()}</span>
                        </div>
                        <p className="text-on-surface">{h.action}</p>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>
        )}
      </Modal>
    </div>
  );
}
