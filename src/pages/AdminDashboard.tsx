import React, { useEffect, useState, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { Card } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { Modal } from '../components/ui/Modal';
import { Select } from '../components/ui/Select';
import { Badge } from '../components/ui/Badge';
import { BarChart, Bar, XAxis, ResponsiveContainer, Cell, Tooltip } from 'recharts';
import { fetchAnalytics, fetchGrievances, updateGrievance, fetchDepartments, fetchGrievanceHistory } from '../lib/api';
import { useAuth } from '../context/AuthContext';
import { Grievance, Department, GrievanceHistoryItem, AnalyticsSummary } from '../types';

export default function AdminDashboard() {
  const navigate = useNavigate();
  const { user } = useAuth();

  const [analytics, setAnalytics] = useState<AnalyticsSummary>({
    totalRequests: 0,
    open: 0,
    inProgress: 0,
    resolved: 0,
    criticalIssues: 0,
    slaBreaches: 0,
    slaComplianceRate: 100,
    avgResponseMinutes: 14,
    trend7Days: [],
    departmentDistribution: [],
    operationalInsight: {
      headline: 'Analyzing operational metrics...',
      detail: 'Operational patterns will update based on active requests.',
      recommendedAction: 'Review open requests.',
    },
  });
  
  const [grievances, setGrievances] = useState<Grievance[]>([]);
  const [departments, setDepartments] = useState<Department[]>([]);
  const [selectedGrievance, setSelectedGrievance] = useState<Grievance | null>(null);
  const [history, setHistory] = useState<GrievanceHistoryItem[]>([]);
  const [updating, setUpdating] = useState(false);
  const [loadingHistory, setLoadingHistory] = useState(false);

  // Edit states
  const [editStatus, setEditStatus] = useState('');
  const [editPriority, setEditPriority] = useState('');
  const [editDepartment, setEditDepartment] = useState('');
  const [internalNote, setInternalNote] = useState('');

  const loadData = useCallback(() => {
    fetchAnalytics().then(setAnalytics).catch(console.error);
    fetchGrievances().then(setGrievances).catch(console.error);
    fetchDepartments().then(setDepartments).catch(console.error);
  }, []);

  useEffect(() => {
    loadData();
    const handleCreated = () => loadData();
    window.addEventListener('resolveai:grievance_created', handleCreated);
    return () => window.removeEventListener('resolveai:grievance_created', handleCreated);
  }, [loadData]);
  
  const handleOpenGrievance = async (g: Grievance) => {
    setSelectedGrievance(g);
    setEditStatus(g.status);
    setEditPriority(g.priority);
    setEditDepartment(g.departmentId);
    setInternalNote('');
    
    setLoadingHistory(true);
    try {
      const hist = await fetchGrievanceHistory(g.id);
      setHistory(hist);
    } catch (e) {
      console.error(e);
      setHistory([]);
    } finally {
      setLoadingHistory(false);
    }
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
        changedBy: user?.name || user?.id || 'admin',
      });
      setSelectedGrievance(null);
      loadData();
    } catch (e) {
      console.error('Failed to update grievance:', e);
    } finally {
      setUpdating(false);
    }
  };

  const chartData = analytics.trend7Days?.length ? analytics.trend7Days : [
    { name: 'Mon', count: 0 },
    { name: 'Tue', count: 0 },
    { name: 'Wed', count: 0 },
    { name: 'Thu', count: 0 },
    { name: 'Fri', count: 0 },
    { name: 'Sat', count: 0 },
    { name: 'Sun', count: 0 },
  ];

  return (
    <>
      {/* Bento Grid Top Section */}
      <div className="grid grid-cols-1 md:grid-cols-12 gap-gutter mb-stack-lg">
        {/* Operational Insight Card (Spans 4 cols on desktop) */}
        <div className="md:col-span-4 min-w-0 bg-surface-container-lowest border border-outline-variant rounded-xl p-stack-md flex flex-col justify-between custom-shadow relative overflow-hidden">
          <div className="absolute top-0 left-0 w-full h-1 bg-secondary opacity-50"></div>
          <div>
            <div className="flex items-center gap-2 text-secondary mb-stack-sm">
              <span className="material-symbols-outlined text-[18px]">auto_awesome</span>
              <span className="font-label-caps text-label-caps uppercase tracking-widest">Operational Intelligence</span>
            </div>
            <p className="font-title-lg text-title-lg text-primary leading-snug mb-3">
              "{analytics.operationalInsight?.headline}"
            </p>
            <p className="font-body-md text-sm text-on-surface-variant mb-2">
              {analytics.operationalInsight?.detail}
            </p>
            <p className="text-xs text-primary font-medium bg-surface-container-low p-2 rounded border border-outline-variant/60">
              <span className="font-semibold text-champagne block uppercase text-[10px] tracking-wider mb-0.5">Recommended Action</span>
              {analytics.operationalInsight?.recommendedAction}
            </p>
          </div>
          <div className="mt-stack-md flex flex-col gap-2 items-start">
            <button 
              onClick={() => navigate('/admin/requests')}
              className="text-secondary font-label-caps text-label-caps uppercase flex items-center gap-1 hover:opacity-80 transition-opacity"
            >
              View Active Grievances <span className="material-symbols-outlined text-[14px]">arrow_forward</span>
            </button>
          </div>
        </div>

        {/* KPI Cards (Spans 8 cols on desktop) */}
        <div className="md:col-span-8 min-w-0 grid grid-cols-2 lg:grid-cols-3 gap-gutter">
          <Card className="p-stack-md flex flex-col justify-center border-outline-variant shadow-none">
            <span className="font-label-caps text-label-caps text-on-surface-variant uppercase tracking-widest mb-1">Total Requests</span>
            <span className="font-display-lg text-display-lg text-primary">{analytics.totalRequests}</span>
          </Card>
          <Card className="p-stack-md flex flex-col justify-center border-outline-variant shadow-none">
            <span className="font-label-caps text-label-caps text-on-surface-variant uppercase tracking-widest mb-1">Open / Unassigned</span>
            <span className="font-display-lg text-display-lg text-primary">{analytics.open}</span>
          </Card>
          <Card className="p-stack-md flex flex-col justify-center border-outline-variant shadow-none">
            <span className="font-label-caps text-label-caps text-on-surface-variant uppercase tracking-widest mb-1">In Progress</span>
            <span className="font-display-lg text-display-lg text-primary">{analytics.inProgress}</span>
          </Card>
          <Card className="p-stack-md flex flex-col justify-center border-outline-variant shadow-none">
            <span className="font-label-caps text-label-caps text-on-surface-variant uppercase tracking-widest mb-1">Resolved</span>
            <span className="font-display-lg text-display-lg text-primary">{analytics.resolved}</span>
          </Card>
          <Card className={`${analytics.slaBreaches > 0 ? 'bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-900' : 'border-outline-variant'} p-stack-md flex flex-col justify-center shadow-none`}>
            <span className="font-label-caps text-label-caps text-error uppercase tracking-widest mb-1">SLA Breaches</span>
            <div className="flex items-center gap-2">
              <span className="font-display-lg text-display-lg text-error">{analytics.slaBreaches}</span>
              <span className="material-symbols-outlined text-error text-[20px]">warning</span>
            </div>
          </Card>
          <Card className="p-stack-md flex flex-col justify-center border-outline-variant shadow-none">
            <span className="font-label-caps text-label-caps text-on-surface-variant uppercase tracking-widest mb-1">Critical / Urgent</span>
            <div className="flex items-center gap-2">
              <span className="font-display-lg text-display-lg text-primary">{analytics.criticalIssues}</span>
              <span className="material-symbols-outlined text-champagne text-[20px]">priority_high</span>
            </div>
          </Card>
        </div>
      </div>

      {/* Charts Section */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-gutter mb-stack-lg">
        {/* Request Trends (Span 2) */}
        <Card className="lg:col-span-2 min-w-0 p-stack-md border-outline-variant shadow-none">
          <div className="flex justify-between items-center mb-stack-md">
            <h3 className="font-label-caps text-label-caps text-primary uppercase tracking-widest">Request Trends (Last 7 Days)</h3>
            <span className="text-xs text-on-surface-variant font-medium">Real-time DB Counts</span>
          </div>
          
          <div className="h-48 w-full mt-4">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData} margin={{ top: 0, right: 0, left: 0, bottom: 0 }}>
                <XAxis 
                  dataKey="name" 
                  axisLine={{ stroke: 'var(--color-outline-variant)' }} 
                  tickLine={false}
                  tick={{ fontSize: 10, fill: 'var(--color-on-surface-variant)', fontWeight: 600, letterSpacing: '0.08em', textTransform: 'uppercase', fontFamily: 'Inter' }}
                  dy={10}
                />
                <Tooltip 
                  cursor={{ fill: 'rgba(0,0,0,0.04)' }}
                  contentStyle={{ backgroundColor: 'var(--color-surface-container-highest)', border: '1px solid var(--color-outline-variant)', borderRadius: '6px', fontSize: '12px' }}
                />
                <Bar dataKey="count" radius={[3, 3, 0, 0]}>
                  {chartData.map((entry, index) => (
                    <Cell 
                      key={`cell-${index}`} 
                      fill={index === chartData.length - 1 ? '#c89d5c' : 
                            index % 2 === 0 ? '#5a6270' : 
                            '#8a92a0'} 
                    />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>

        {/* Department Distribution (Span 1) */}
        <Card className="lg:col-span-1 min-w-0 p-stack-md border-outline-variant shadow-none flex flex-col justify-between">
          <h3 className="font-label-caps text-label-caps text-primary uppercase tracking-widest mb-stack-md">Department Distribution</h3>
          <div className="flex-1 flex flex-col gap-3.5 justify-center">
            {analytics.departmentDistribution && analytics.departmentDistribution.length > 0 ? (
              analytics.departmentDistribution.map((dept, i) => (
                <div key={i}>
                  <div className="flex justify-between font-label-caps text-[10px] mb-1">
                    <span className="text-on-surface font-medium">{dept.name}</span>
                    <span className="text-on-surface-variant">{dept.percentage}% ({dept.count})</span>
                  </div>
                  <div className="w-full bg-surface-variant h-1.5 rounded-full overflow-hidden">
                    <div 
                      className={`h-full ${
                        i === 0 ? 'bg-primary' :
                        i === 1 ? 'bg-champagne' :
                        i === 2 ? 'bg-secondary-fixed-dim' :
                        'bg-outline-variant'
                      }`} 
                      style={{ width: `${dept.percentage}%` }}
                    ></div>
                  </div>
                </div>
              ))
            ) : (
              <div className="text-xs text-on-surface-variant text-center py-4">
                No department records logged.
              </div>
            )}
          </div>
        </Card>
      </div>

      {/* Recent Requests Table */}
      <Card className="border-outline-variant shadow-none overflow-hidden">
        <div className="p-stack-md border-b border-outline-variant flex justify-between items-center bg-surface">
          <div>
            <h2 className="font-headline-md text-headline-md text-primary">Recent Grievances & Tickets</h2>
            <p className="text-xs text-on-surface-variant mt-0.5">Click any row to modify status, priority, department, or view history.</p>
          </div>
          <button 
            onClick={() => navigate('/admin/requests')}
            className="font-label-caps text-label-caps text-primary border border-outline-variant px-3 py-1.5 rounded hover:bg-surface-container transition-colors uppercase"
          >
            View All ({grievances.length})
          </button>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-surface border-b border-outline-variant">
                {['Case ID', 'Guest', 'Issue & Details', 'Room', 'Priority', 'Department', 'Status', 'SLA Window'].map(th => (
                  <th key={th} className="font-label-caps text-[10px] text-on-surface-variant uppercase tracking-widest py-3 px-stack-md font-semibold whitespace-nowrap">
                    {th}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="font-body-md text-body-md text-on-surface">
              {grievances.slice(0, 8).map((req) => (
                <tr 
                  key={req.id} 
                  onClick={() => handleOpenGrievance(req)}
                  className="border-b border-outline-variant hover:bg-surface-container-lowest transition-colors group cursor-pointer"
                >
                  <td className="py-3.5 px-stack-md text-on-surface-variant font-mono text-xs whitespace-nowrap">
                    <span className="font-semibold text-primary">{req.id}</span>
                  </td>
                  <td className="py-3.5 px-stack-md font-medium text-sm whitespace-nowrap">
                    {req.guestName}
                  </td>
                  <td className="py-3.5 px-stack-md min-w-[220px]">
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
                  <td className="py-3.5 px-stack-md text-on-surface-variant text-xs whitespace-nowrap font-mono">{req.roomNumber}</td>
                  <td className="py-3.5 px-stack-md whitespace-nowrap">
                    <Badge variant={req.priority}>{req.priority}</Badge>
                  </td>
                  <td className="py-3.5 px-stack-md text-on-surface-variant text-xs whitespace-nowrap">{req.department}</td>
                  <td className="py-3.5 px-stack-md whitespace-nowrap">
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
                  <td className="py-3.5 px-stack-md text-xs whitespace-nowrap">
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
              ))}
            </tbody>
          </table>
        </div>
      </Card>

      {/* Grievance Management Modal */}
      <Modal
        isOpen={Boolean(selectedGrievance)}
        onClose={() => setSelectedGrievance(null)}
        title={`Manage Grievance: ${selectedGrievance?.id}`}
        maxWidth="max-w-2xl"
        footer={
          <div className="flex gap-3 w-full justify-end">
            <Button variant="ghost" onClick={() => setSelectedGrievance(null)} disabled={updating}>Cancel</Button>
            <Button onClick={handleUpdate} disabled={updating}>{updating ? 'Saving...' : 'Save Changes'}</Button>
          </div>
        }
      >
        {selectedGrievance && (
          <div className="space-y-4">
            <div className="grid grid-cols-3 gap-3 p-3 bg-surface-container-low rounded border border-outline-variant text-xs">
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
                <span className="font-label-caps uppercase text-on-surface-variant block mb-0.5">Contact Preference</span>
                <span className="font-medium text-primary">{selectedGrievance.contactMethod || 'In-app'}</span>
              </div>
            </div>
            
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
                label="Update Status" 
                id="edit_status"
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
                label="Priority" 
                id="edit_priority"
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
                id="edit_department"
                value={editDepartment}
                onChange={e => setEditDepartment(e.target.value)}
                options={departments.map(d => ({ value: d.id, label: d.name }))}
              />
            </div>

            <div>
              <label htmlFor="modal-note" className="text-xs font-label-caps uppercase text-on-surface-variant block mb-1">
                Internal Audit Note (Will be recorded in history)
              </label>
              <textarea 
                id="modal-note"
                className="w-full bg-surface border border-outline-variant rounded p-2.5 text-xs text-on-surface focus:outline-none focus:border-primary"
                rows={2}
                value={internalNote}
                onChange={e => setInternalNote(e.target.value)}
                placeholder="e.g. Dispatched technician to inspect valve; guest notified."
              />
            </div>

            <div className="border-t border-outline-variant pt-3">
              <span className="text-xs font-label-caps uppercase text-on-surface-variant block mb-2">Discrete Audit Timeline</span>
              {loadingHistory ? (
                <div className="text-xs text-on-surface-variant">Loading timeline...</div>
              ) : history.length === 0 ? (
                <div className="text-xs text-on-surface-variant">No actions recorded yet.</div>
              ) : (
                <div className="max-h-36 overflow-y-auto space-y-2 text-xs pr-1">
                  {history.map((h) => (
                    <div key={h.id} className="p-2 bg-surface-container-low rounded border border-outline-variant/60 text-xs">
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
          </div>
        )}
      </Modal>
    </>
  );
}
