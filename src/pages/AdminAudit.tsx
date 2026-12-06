import React, { useEffect, useState } from 'react';
import { Card } from '../components/ui/Card';
import { Input } from '../components/ui/Input';
import { fetchAuditLogs } from '../lib/api';
import { GrievanceHistoryItem } from '../types';

export default function AdminAudit() {
  const [logs, setLogs] = useState<Array<GrievanceHistoryItem & { grievanceTitle: string; roomNumber: string }>>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');

  useEffect(() => {
    setLoading(true);
    fetchAuditLogs()
      .then(setLogs)
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  const filtered = logs.filter(l => 
    l.action.toLowerCase().includes(search.toLowerCase()) ||
    (l.changedByName && l.changedByName.toLowerCase().includes(search.toLowerCase())) ||
    l.grievanceId.toLowerCase().includes(search.toLowerCase()) ||
    (l.grievanceTitle && l.grievanceTitle.toLowerCase().includes(search.toLowerCase())) ||
    (l.roomNumber && l.roomNumber.toLowerCase().includes(search.toLowerCase()))
  );

  return (
    <div className="space-y-stack-md">
      <div>
        <h2 className="font-headline-lg text-headline-lg text-primary">System Audit Trail</h2>
        <p className="text-sm text-on-surface-variant">
          Complete, unalterable historical log of all grievance status changes, priority shifts, reassignments, and internal notes.
        </p>
      </div>

      <Card className="p-4 border-outline-variant shadow-none">
        <Input 
          id="audit-search"
          placeholder="Filter audit entries by user, case ID, room, or action description..."
          value={search}
          onChange={e => setSearch(e.target.value)}
        />
      </Card>

      <Card className="border-outline-variant shadow-none overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-surface border-b border-outline-variant">
                {['Timestamp', 'Case ID', 'Suite', 'Action Performed', 'Actor / Staff'].map(th => (
                  <th key={th} className="font-label-caps text-[10px] text-on-surface-variant uppercase tracking-widest py-3 px-4 font-semibold whitespace-nowrap">
                    {th}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="font-body-md text-body-md text-on-surface">
              {loading ? (
                <tr>
                  <td colSpan={5} className="text-center py-8 text-sm text-on-surface-variant">
                    Loading audit trail from database...
                  </td>
                </tr>
              ) : filtered.length === 0 ? (
                <tr>
                  <td colSpan={5} className="text-center py-8 text-sm text-on-surface-variant">
                    No audit records match your search.
                  </td>
                </tr>
              ) : (
                filtered.map(entry => (
                  <tr key={entry.id} className="border-b border-outline-variant hover:bg-surface-container-lowest transition-colors">
                    <td className="py-3.5 px-4 font-mono text-xs text-on-surface-variant whitespace-nowrap">
                      {new Date(entry.timestamp).toLocaleString()}
                    </td>
                    <td className="py-3.5 px-4 font-mono text-xs font-semibold text-primary whitespace-nowrap">
                      {entry.grievanceId}
                    </td>
                    <td className="py-3.5 px-4 text-xs font-mono text-on-surface-variant whitespace-nowrap">
                      Suite {entry.roomNumber}
                    </td>
                    <td className="py-3.5 px-4 text-xs text-primary font-medium">
                      <div className="text-sm font-normal text-on-surface">{entry.action}</div>
                      {entry.grievanceTitle && (
                        <div className="text-[11px] text-on-surface-variant truncate max-w-sm mt-0.5">
                          Ref: {entry.grievanceTitle}
                        </div>
                      )}
                    </td>
                    <td className="py-3.5 px-4 text-xs whitespace-nowrap">
                      <span className="px-2 py-0.5 rounded bg-surface-container-high text-primary font-medium">
                        {entry.changedByName || 'Duty Staff'}
                      </span>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}
