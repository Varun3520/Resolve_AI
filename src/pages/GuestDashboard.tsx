import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Button } from '../components/ui/Button';
import { Card } from '../components/ui/Card';
import { Badge } from '../components/ui/Badge';
import { Modal } from '../components/ui/Modal';
import { fetchGrievances, fetchGrievanceHistory } from '../lib/api';
import { useAuth } from '../context/AuthContext';
import { Grievance, GrievanceHistoryItem } from '../types';

export default function GuestDashboard() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [selectedRequest, setSelectedRequest] = useState<Grievance | null>(null);
  const [requestHistory, setRequestHistory] = useState<GrievanceHistoryItem[]>([]);
  const [loadingHistory, setLoadingHistory] = useState(false);
  const [activeTabModal, setActiveTabModal] = useState<string | null>(null);
  const [grievances, setGrievances] = useState<Grievance[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (user?.id) {
      setLoading(true);
      fetchGrievances({ userId: user.id })
        .then(setGrievances)
        .catch(console.error)
        .finally(() => setLoading(false));
    }
  }, [user?.id]);

  const handleOpenDetail = async (req: Grievance) => {
    setSelectedRequest(req);
    setLoadingHistory(true);
    try {
      const hist = await fetchGrievanceHistory(req.id);
      setRequestHistory(hist);
    } catch (e) {
      console.error(e);
      setRequestHistory([]);
    } finally {
      setLoadingHistory(false);
    }
  };

  const guestName = user?.name || 'Valued Guest';
  const firstName = guestName.split(' ')[0] || 'Guest';

  const activeRequests = grievances.filter(r => r.status !== 'resolved' && r.status !== 'closed');
  const resolvedRequests = grievances.filter(r => r.status === 'resolved' || r.status === 'closed');

  return (
    <main className="flex-grow w-full max-w-container-max mx-auto px-margin-mobile md:px-margin-desktop pt-8 md:pt-12">
      {/* Header Section */}
      <header className="mb-stack-lg">
        <h1 className="font-headline-lg-mobile md:font-headline-lg text-headline-lg-mobile md:text-headline-lg text-primary mb-2">
          Good day, {firstName}
        </h1>
        <p className="font-body-lg text-body-lg text-on-surface-variant max-w-2xl">
          Suite {user?.roomNumber || '402'} • {user?.hotelName || 'The Grand Metropolitan'}
        </p>
      </header>

      {/* Bento Grid Layout for Dashboard Actions & Info */}
      <div className="grid grid-cols-1 md:grid-cols-12 gap-gutter mb-stack-lg">
        {/* Primary Action Card */}
        <div className="col-span-1 md:col-span-8 bg-surface-container-lowest rounded-xl custom-shadow border border-taupe p-8 flex flex-col md:flex-row items-center md:items-start justify-between relative overflow-hidden group hover:border-primary transition-colors duration-300">
          <div className="absolute -right-12 -top-12 w-64 h-64 bg-secondary-fixed opacity-10 rounded-full blur-3xl group-hover:opacity-20 transition-opacity"></div>
          
          <div className="flex-1 pr-0 md:pr-8 mb-6 md:mb-0 relative z-10 text-center md:text-left">
            <h2 className="font-title-lg text-title-lg text-primary mb-2">Need Concierge Assistance?</h2>
            <p className="font-body-md text-body-md text-on-surface-variant mb-6 max-w-md mx-auto md:mx-0">
              Submit a service request or maintenance inquiry. Our guest response team handles all tickets with guaranteed response windows.
            </p>
            <Button onClick={() => navigate('/guest/request')} className="w-full md:w-auto">
              <span className="material-symbols-outlined text-[18px] mr-2">add_circle</span>
              Request Assistance
            </Button>
          </div>
          
          {/* Action Image */}
          <div className="w-full md:w-1/3 h-48 md:h-full relative rounded-lg overflow-hidden flex-shrink-0 bg-surface-container">
            <img 
              src="https://lh3.googleusercontent.com/aida-public/AB6AXuCVQ7LTWt00wVwMz-b6egXNFUqS2qd4KCjjpG3mwLSxvdkOj-QzJ0CcXutoMmNh7Vp2UXfGEEganjrsZPlP5OJ32rSJPf1fE-O56_HtOzMMgqcqmfCrJbcIBUXeVVcSumoOa5F6dtVjqhKC3Pz6GnakL6YpD9u_p97-fYJNQGHRFFvrQG7ueaJexY6M5ptDb5oNZYgRphqEosfiYLXVi6HxmMAIud9XIYweS5g_YIiLXkUK7RH-CTcF" 
              alt="Concierge Assistance" 
              referrerPolicy="no-referrer"
              className="absolute inset-0 w-full h-full object-cover" 
            />
          </div>
        </div>

        {/* Quick Links / Stay Info */}
        <div className="col-span-1 md:col-span-4 flex flex-col gap-4">
          <button 
            onClick={() => setActiveTabModal('requests')}
            className="bg-surface-container-lowest rounded-lg custom-shadow border border-taupe p-5 flex items-center justify-between hover:bg-surface transition-colors group text-left w-full"
          >
            <div className="flex items-center gap-4">
              <div className="w-10 h-10 rounded-full bg-surface-variant flex items-center justify-center text-primary">
                <span className="material-symbols-outlined icon-fill">history</span>
              </div>
              <div>
                <h3 className="font-title-lg text-[16px] text-primary">Active Grievances</h3>
                <p className="font-label-caps text-[10px] text-on-surface-variant mt-1 uppercase">{activeRequests.length} ACTIVE IN PROGRESS</p>
              </div>
            </div>
            <span className="material-symbols-outlined text-outline-variant group-hover:text-primary transition-colors">arrow_forward</span>
          </button>
          
          <button 
            onClick={() => navigate('/guest/messages')}
            className="bg-surface-container-lowest rounded-lg custom-shadow border border-taupe p-5 flex items-center justify-between hover:bg-surface transition-colors group text-left w-full"
          >
            <div className="flex items-center gap-4">
              <div className="w-10 h-10 rounded-full bg-surface-variant flex items-center justify-center text-primary relative">
                <span className="material-symbols-outlined icon-fill">chat</span>
                {activeRequests.length > 0 && (
                  <span className="absolute top-0 right-0 w-2.5 h-2.5 bg-champagne rounded-full border border-surface-container-lowest"></span>
                )}
              </div>
              <div>
                <h3 className="font-title-lg text-[16px] text-primary">Service Messages</h3>
                <p className="font-label-caps text-[10px] text-on-surface-variant mt-1 uppercase">Updates & Notes</p>
              </div>
            </div>
            <span className="material-symbols-outlined text-outline-variant group-hover:text-primary transition-colors">arrow_forward</span>
          </button>
          
          <button 
            onClick={() => setActiveTabModal('amenities')}
            className="bg-surface-container-lowest rounded-lg custom-shadow border border-taupe p-5 flex items-center justify-between hover:bg-surface transition-colors group text-left w-full"
          >
            <div className="flex items-center gap-4">
              <div className="w-10 h-10 rounded-full bg-surface-variant flex items-center justify-center text-primary">
                <span className="material-symbols-outlined icon-fill">info</span>
              </div>
              <div>
                <h3 className="font-title-lg text-[16px] text-primary">Property Information</h3>
                <p className="font-label-caps text-[10px] text-on-surface-variant mt-1 uppercase">AMENITIES & SERVICES</p>
              </div>
            </div>
            <span className="material-symbols-outlined text-outline-variant group-hover:text-primary transition-colors">arrow_forward</span>
          </button>
        </div>
      </div>

      {/* Request Tracking Section */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-gutter mb-12">
        {/* Active Requests List */}
        <div>
          <h3 className="font-label-caps text-label-caps text-on-surface-variant mb-stack-sm flex items-center gap-2 uppercase">
            <span className="material-symbols-outlined text-[16px]">sync</span> Active Requests ({activeRequests.length})
          </h3>
          
          {loading ? (
            <div className="p-8 text-center text-on-surface-variant text-sm bg-surface-container-lowest rounded-lg border border-taupe">
              Loading your requests...
            </div>
          ) : activeRequests.length === 0 ? (
            <div className="p-8 text-center text-on-surface-variant text-sm bg-surface-container-lowest rounded-lg border border-taupe">
              <p className="mb-2">You currently have no active requests.</p>
              <Button variant="outline" size="sm" onClick={() => navigate('/guest/request')}>
                Submit a Request
              </Button>
            </div>
          ) : (
            <div className="flex flex-col gap-4">
              {activeRequests.map(req => (
                <Card 
                  key={req.id} 
                  onClick={() => handleOpenDetail(req)}
                  className="p-5 hover:border-primary transition-all cursor-pointer group"
                >
                  <div className="flex justify-between items-start mb-3">
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 rounded bg-surface-variant flex items-center justify-center">
                        <span className="material-symbols-outlined text-[18px]">
                          {req.department?.includes('Food') ? 'restaurant' : req.department?.includes('Housekeeping') ? 'cleaning_services' : 'ac_unit'}
                        </span>
                      </div>
                      <div>
                        <h4 className="font-title-lg text-[16px] text-primary group-hover:text-champagne transition-colors">{req.title}</h4>
                        <p className="text-[11px] text-on-surface-variant font-mono">{req.id} • Room {req.roomNumber}</p>
                      </div>
                    </div>
                    <Badge variant={req.priority}>{req.priority}</Badge>
                  </div>
                  <div className="pl-11">
                    <p className="font-body-md text-body-md text-on-surface-variant mb-3 line-clamp-2">
                      {req.description}
                    </p>
                    <div className="flex flex-wrap items-center gap-2 text-[12px]">
                      <span className="px-2.5 py-1 rounded bg-surface-container-high text-primary font-medium border border-outline-variant/50">
                        {req.department || 'Concierge'}
                      </span>
                      {req.sla && (
                        <span className={`px-2.5 py-1 rounded font-medium ${
                          req.sla.isBreached 
                            ? 'bg-red-50 text-red-700 border border-red-200' 
                            : 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                        }`}>
                          {req.sla.remainingFormatted}
                        </span>
                      )}
                    </div>
                  </div>
                </Card>
              ))}
            </div>
          )}
        </div>

        {/* Recently Resolved List */}
        <div>
          <h3 className="font-label-caps text-label-caps text-on-surface-variant mb-stack-sm flex items-center gap-2 uppercase">
            <span className="material-symbols-outlined text-[16px]">check_circle</span> Resolved Requests ({resolvedRequests.length})
          </h3>
          
          {loading ? (
            <div className="p-8 text-center text-on-surface-variant text-sm bg-surface-container-lowest rounded-lg border border-taupe">
              Loading resolved requests...
            </div>
          ) : resolvedRequests.length === 0 ? (
            <div className="p-8 text-center text-on-surface-variant text-sm bg-surface-container-lowest rounded-lg border border-taupe">
              No resolved requests yet.
            </div>
          ) : (
            <div className="flex flex-col gap-4">
              {resolvedRequests.map(req => (
                <Card 
                  key={req.id} 
                  onClick={() => handleOpenDetail(req)}
                  className="p-5 opacity-90 hover:opacity-100 hover:border-primary transition-all cursor-pointer"
                >
                  <div className="flex justify-between items-start mb-3">
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 rounded bg-surface-variant flex items-center justify-center">
                        <span className="material-symbols-outlined text-[18px]">done_all</span>
                      </div>
                      <div>
                        <h4 className="font-title-lg text-[16px] text-primary">{req.title}</h4>
                        <p className="text-[11px] text-on-surface-variant font-mono">{req.id}</p>
                      </div>
                    </div>
                    <Badge variant="resolved" className="flex items-center gap-1">
                      <span className="material-symbols-outlined text-[12px]">done</span> Completed
                    </Badge>
                  </div>
                  <div className="pl-11">
                    <p className="font-body-md text-body-md text-on-surface-variant text-[13px] line-clamp-2">
                      {req.description}
                    </p>
                    <button className="text-champagne font-label-caps text-[10px] uppercase mt-2 hover:underline">
                      VIEW FULL AUDIT & DETAILS
                    </button>
                  </div>
                </Card>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Request Detail Modal */}
      <Modal
        isOpen={Boolean(selectedRequest)}
        onClose={() => setSelectedRequest(null)}
        title={selectedRequest?.title || 'Request Details'}
        maxWidth="max-w-xl"
        footer={
          <Button onClick={() => setSelectedRequest(null)}>
            Close
          </Button>
        }
      >
        {selectedRequest && (
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-2 py-2 border-b border-outline-variant text-sm">
              <div>
                <span className="font-label-caps text-on-surface-variant uppercase text-xs block">Case Reference</span>
                <span className="font-mono font-semibold text-primary">{selectedRequest.id}</span>
              </div>
              <div>
                <span className="font-label-caps text-on-surface-variant uppercase text-xs block">Room / Location</span>
                <span className="font-medium text-primary">{selectedRequest.roomNumber}</span>
              </div>
            </div>

            <div className="grid grid-cols-3 gap-2 py-2 border-b border-outline-variant text-sm">
              <div>
                <span className="font-label-caps text-on-surface-variant uppercase text-xs block">Department</span>
                <span className="text-primary font-medium">{selectedRequest.department}</span>
              </div>
              <div>
                <span className="font-label-caps text-on-surface-variant uppercase text-xs block">Priority</span>
                <Badge variant={selectedRequest.priority}>{selectedRequest.priority}</Badge>
              </div>
              <div>
                <span className="font-label-caps text-on-surface-variant uppercase text-xs block">Contact via</span>
                <span className="text-primary font-medium">{selectedRequest.contactMethod || 'In-app'}</span>
              </div>
            </div>

            <div className="py-2 border-b border-outline-variant">
              <span className="text-xs font-label-caps text-on-surface-variant uppercase block mb-1">Issue Description</span>
              <p className="text-sm text-primary whitespace-pre-wrap">{selectedRequest.description}</p>
            </div>

            {/* Uploaded Attachment */}
            {selectedRequest.attachmentUrl && (
              <div className="py-2 border-b border-outline-variant">
                <span className="text-xs font-label-caps text-on-surface-variant uppercase block mb-1.5">Attached Document / Photo</span>
                <a 
                  href={selectedRequest.attachmentUrl} 
                  target="_blank" 
                  rel="noreferrer"
                  className="inline-flex items-center gap-2 p-2.5 rounded bg-surface-container border border-outline-variant text-xs text-primary hover:bg-surface-container-high transition-colors"
                >
                  <span className="material-symbols-outlined text-champagne text-[18px]">attachment</span>
                  <span className="font-medium">{selectedRequest.attachmentName || 'View Attachment'}</span>
                  <span className="material-symbols-outlined text-[14px]">open_in_new</span>
                </a>
              </div>
            )}

            {/* SLA Status Banner */}
            {selectedRequest.sla && (
              <div className="p-3 bg-surface-container-low rounded border border-outline-variant text-xs flex items-center justify-between">
                <div>
                  <span className="font-semibold text-primary block">Service Level Agreement</span>
                  <span className="text-on-surface-variant">{selectedRequest.sla.targetHours}h Target Resolution Window</span>
                </div>
                <span className={`px-2 py-1 rounded font-medium ${
                  selectedRequest.sla.isBreached 
                    ? 'bg-red-50 text-red-700' 
                    : 'bg-emerald-50 text-emerald-800'
                }`}>
                  {selectedRequest.sla.badgeLabel}
                </span>
              </div>
            )}

            {/* Timeline / History */}
            <div>
              <span className="text-xs font-label-caps text-on-surface-variant uppercase block mb-2">Activity History</span>
              {loadingHistory ? (
                <div className="text-xs text-on-surface-variant">Loading timeline...</div>
              ) : requestHistory.length === 0 ? (
                <div className="text-xs text-on-surface-variant">No activity logged yet.</div>
              ) : (
                <div className="space-y-2 max-h-48 overflow-y-auto pr-1">
                  {requestHistory.map(item => (
                    <div key={item.id} className="p-2.5 bg-surface-container-low rounded border border-outline-variant/60 text-xs">
                      <div className="flex justify-between items-center text-[11px] text-on-surface-variant mb-1">
                        <span className="font-semibold text-primary">{item.changedByName || 'Staff'}</span>
                        <span>{new Date(item.timestamp).toLocaleString()}</span>
                      </div>
                      <p className="text-primary">{item.action}</p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}
      </Modal>

      {/* Info Modal */}
      <Modal
        isOpen={Boolean(activeTabModal)}
        onClose={() => setActiveTabModal(null)}
        title={
          activeTabModal === 'amenities' ? 'Hotel Amenities & Info' :
          activeTabModal === 'messages' ? 'Concierge Communication' : 'Request Summary'
        }
        footer={<Button onClick={() => setActiveTabModal(null)}>Close</Button>}
      >
        {activeTabModal === 'amenities' && (
          <div className="space-y-3 text-sm text-on-surface">
            <div className="p-3 bg-surface-container rounded-lg">
              <strong className="block text-primary font-semibold">High-Speed Wi-Fi</strong>
              <p className="text-xs text-on-surface-variant mt-0.5">Network: GrandMetro_Guest • Passcode: Luxury2026</p>
            </div>
            <div className="p-3 bg-surface-container rounded-lg">
              <strong className="block text-primary font-semibold">Dining & Room Service</strong>
              <p className="text-xs text-on-surface-variant mt-0.5">24/7 in-room dining available. Dial 0 on your suite telephone.</p>
            </div>
            <div className="p-3 bg-surface-container rounded-lg">
              <strong className="block text-primary font-semibold">Wellness & Spa</strong>
              <p className="text-xs text-on-surface-variant mt-0.5">Level 4 • Open daily from 6:00 AM to 10:00 PM.</p>
            </div>
          </div>
        )}
        {activeTabModal === 'requests' && (
          <div className="text-sm text-on-surface-variant space-y-2">
            <p>You have {activeRequests.length} active grievance/service tickets currently being processed by our staff.</p>
            <p className="text-xs">Each request is assigned to the appropriate department with real-time status tracking.</p>
          </div>
        )}
      </Modal>
    </main>
  );
}
