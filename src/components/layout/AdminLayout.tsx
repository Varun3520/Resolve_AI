import React, { useState, useEffect } from 'react';
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { Avatar } from '../ui/Avatar';
import { Modal } from '../ui/Modal';
import { Button } from '../ui/Button';
import { Input } from '../ui/Input';
import { Textarea } from '../ui/Textarea';
import { Select } from '../ui/Select';
import { useAuth } from '../../context/AuthContext';
import { fetchDepartments, createGrievance } from '../../lib/api';
import { Department } from '../../types';

export default function AdminLayout() {
  const location = useLocation();
  const navigate = useNavigate();
  const { user, logout } = useAuth();

  // New Grievance Modal State
  const [isNewModalOpen, setIsNewModalOpen] = useState(false);
  const [departments, setDepartments] = useState<Department[]>([]);
  const [newTitle, setNewTitle] = useState('');
  const [newRoom, setNewRoom] = useState('');
  const [newCategory, setNewCategory] = useState('General');
  const [newPriority, setNewPriority] = useState('medium');
  const [newDepartmentId, setNewDepartmentId] = useState('');
  const [newContactMethod, setNewContactMethod] = useState('In-app');
  const [newDescription, setNewDescription] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState('');
  const [submitSuccess, setSubmitSuccess] = useState(false);

  useEffect(() => {
    fetchDepartments().then(deps => {
      setDepartments(deps);
      if (deps.length > 0) setNewDepartmentId(deps[0].id);
    }).catch(console.error);
  }, []);

  const handleCreateGrievance = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    setIsSubmitting(true);
    setSubmitError('');
    try {
      await createGrievance({
        userId: user.id,
        propertyId: user.propertyId,
        title: newTitle,
        description: newDescription,
        roomNumber: newRoom,
        category: newCategory,
        priority: newPriority,
        departmentId: newDepartmentId,
        contactMethod: newContactMethod,
      });
      setSubmitSuccess(true);
      setTimeout(() => {
        setIsNewModalOpen(false);
        setSubmitSuccess(false);
        setNewTitle('');
        setNewRoom('');
        setNewDescription('');
        // Trigger window reload or navigation update if on requests page
        window.dispatchEvent(new CustomEvent('resolveai:grievance_created'));
      }, 700);
    } catch (err: any) {
      setSubmitError(err.message || 'Failed to create grievance');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="bg-background text-on-surface antialiased overflow-hidden flex h-screen font-body-md">
      {/* DESKTOP SIDE NAV */}
      <nav className="hidden md:flex flex-col h-full py-stack-lg px-4 gap-stack-sm w-64 fixed left-0 top-0 border-r border-outline-variant bg-surface-container-lowest z-30">
        <div className="mb-stack-lg px-2 flex items-center gap-3">
          <Avatar fallback="M" size="md" className="rounded bg-primary-container text-on-primary" />
          <div>
            <div className="font-title-lg text-[16px] text-primary">{user?.name || 'Admin'}</div>
            <div className="font-body-md text-sm text-on-surface-variant">ResolveAI Command</div>
          </div>
        </div>

        <div className="flex-1 flex flex-col gap-unit">
          <NavLink 
            to="/admin/dashboard" 
            className={({ isActive }) => `flex items-center gap-3 px-3 py-2 rounded-md transition-all duration-200 ${isActive ? 'text-primary font-semibold bg-surface-container-high' : 'text-on-surface-variant hover:bg-surface-container'}`}
          >
            <span className={`material-symbols-outlined ${location.pathname === '/admin/dashboard' ? 'icon-fill' : ''}`}>dashboard</span>
            <span className="font-label-caps text-label-caps uppercase">Overview</span>
          </NavLink>
          <NavLink 
            to="/admin/requests" 
            className={({ isActive }) => `flex items-center gap-3 px-3 py-2 rounded-md transition-all duration-200 ${isActive ? 'text-primary font-semibold bg-surface-container-high' : 'text-on-surface-variant hover:bg-surface-container'}`}
          >
            <span className={`material-symbols-outlined ${location.pathname === '/admin/requests' ? 'icon-fill' : ''}`}>table_chart</span>
            <span className="font-label-caps text-label-caps uppercase">Grievances</span>
          </NavLink>
          <NavLink 
            to="/admin/analytics" 
            className={({ isActive }) => `flex items-center gap-3 px-3 py-2 rounded-md transition-all duration-200 ${isActive ? 'text-primary font-semibold bg-surface-container-high' : 'text-on-surface-variant hover:bg-surface-container'}`}
          >
            <span className={`material-symbols-outlined ${location.pathname === '/admin/analytics' ? 'icon-fill' : ''}`}>analytics</span>
            <span className="font-label-caps text-label-caps uppercase">Analytics</span>
          </NavLink>
          <NavLink 
            to="/admin/audit" 
            className={({ isActive }) => `flex items-center gap-3 px-3 py-2 rounded-md transition-all duration-200 ${isActive ? 'text-primary font-semibold bg-surface-container-high' : 'text-on-surface-variant hover:bg-surface-container'}`}
          >
            <span className={`material-symbols-outlined ${location.pathname === '/admin/audit' ? 'icon-fill' : ''}`}>history</span>
            <span className="font-label-caps text-label-caps uppercase">Audit Log</span>
          </NavLink>
        </div>

        <button 
          onClick={() => setIsNewModalOpen(true)}
          className="mt-auto mb-stack-md w-full bg-primary-container text-on-primary py-3 rounded-DEFAULT font-label-caps text-label-caps uppercase tracking-widest hover:opacity-90 transition-opacity flex items-center justify-center gap-2"
        >
          <span className="material-symbols-outlined text-[18px]">add_circle</span>
          <span>New Grievance</span>
        </button>

        <button 
          onClick={logout} 
          className="flex items-center gap-3 px-3 py-2 text-on-surface-variant hover:text-primary transition-colors"
        >
          <span className="material-symbols-outlined">logout</span>
          <span className="font-label-caps text-label-caps uppercase">Sign Out</span>
        </button>
      </nav>

      {/* MOBILE BOTTOM NAV */}
      <nav className="md:hidden fixed bottom-0 left-0 w-full flex justify-around items-center h-16 px-4 pb-2 pt-2 bg-surface border-t border-outline-variant shadow-sm z-50">
        <NavLink 
          to="/admin/dashboard" 
          className={({ isActive }) => `flex flex-col items-center justify-center scale-95 transition-transform duration-150 p-1 rounded ${isActive ? 'text-primary font-bold' : 'text-on-surface-variant active:bg-surface-container-low'}`}
        >
          <span className={`material-symbols-outlined ${location.pathname === '/admin/dashboard' ? 'icon-fill' : ''}`}>dashboard</span>
          <span className="font-label-caps text-[10px] mt-1 uppercase">Overview</span>
        </NavLink>
        <NavLink 
          to="/admin/requests" 
          className={({ isActive }) => `flex flex-col items-center justify-center scale-95 transition-transform duration-150 p-1 rounded ${isActive ? 'text-primary font-bold' : 'text-on-surface-variant active:bg-surface-container-low'}`}
        >
          <span className={`material-symbols-outlined ${location.pathname === '/admin/requests' ? 'icon-fill' : ''}`}>table_chart</span>
          <span className="font-label-caps text-[10px] mt-1 uppercase">Requests</span>
        </NavLink>
        <NavLink 
          to="/admin/analytics" 
          className={({ isActive }) => `flex flex-col items-center justify-center scale-95 transition-transform duration-150 p-1 rounded ${isActive ? 'text-primary font-bold' : 'text-on-surface-variant active:bg-surface-container-low'}`}
        >
          <span className={`material-symbols-outlined ${location.pathname === '/admin/analytics' ? 'icon-fill' : ''}`}>analytics</span>
          <span className="font-label-caps text-[10px] mt-1 uppercase">Analytics</span>
        </NavLink>
        <NavLink 
          to="/admin/audit" 
          className={({ isActive }) => `flex flex-col items-center justify-center scale-95 transition-transform duration-150 p-1 rounded ${isActive ? 'text-primary font-bold' : 'text-on-surface-variant active:bg-surface-container-low'}`}
        >
          <span className={`material-symbols-outlined ${location.pathname === '/admin/audit' ? 'icon-fill' : ''}`}>history</span>
          <span className="font-label-caps text-[10px] mt-1 uppercase">Audit</span>
        </NavLink>
      </nav>

      {/* MAIN CANVAS */}
      <main className="flex-1 min-w-0 flex flex-col md:ml-64 relative h-screen bg-background">
        {/* Header */}
        <header className="flex flex-col md:flex-row justify-between items-start md:items-end px-margin-mobile md:px-margin-desktop pt-margin-desktop pb-stack-md z-10 shrink-0">
          <div className="max-w-2xl">
            <h1 className="font-headline-lg-mobile md:font-headline-lg text-headline-lg-mobile md:text-headline-lg text-primary mb-1">Good day, {user?.name || 'Administrator'}.</h1>
            <div className="flex items-center gap-2 text-on-surface-variant">
              <span className="font-title-lg text-title-lg">{user?.hotelName || 'The Grand Metropolitan'}</span>
              <span className="text-xs px-2 py-0.5 rounded bg-surface-container-high text-primary font-medium">Operations Center</span>
            </div>
          </div>
          <div className="hidden md:flex items-center gap-3 mt-4 md:mt-0">
            <button 
              onClick={() => setIsNewModalOpen(true)}
              className="px-3.5 py-2 rounded bg-primary text-on-primary text-xs font-label-caps uppercase flex items-center gap-1.5 hover:opacity-90 transition-opacity"
            >
              <span className="material-symbols-outlined text-[16px]">add</span>
              Log Request
            </button>
            <Avatar alt={user?.name || 'Admin'} />
          </div>
        </header>

        {/* Scrollable Content Area */}
        <div className="flex-1 overflow-y-auto px-margin-mobile md:px-margin-desktop pb-24 md:pb-margin-desktop">
          <Outlet />
        </div>
      </main>

      {/* New Grievance Modal */}
      <Modal 
        isOpen={isNewModalOpen} 
        onClose={() => setIsNewModalOpen(false)}
        title="Log New Guest Request"
        maxWidth="max-w-xl"
      >
        <form onSubmit={handleCreateGrievance} className="flex flex-col gap-4">
          {submitError && (
            <div className="p-3 bg-red-50 dark:bg-red-950/40 border border-red-200 text-error text-sm rounded">
              {submitError}
            </div>
          )}
          {submitSuccess && (
            <div className="p-3 bg-green-50 dark:bg-green-950/40 border border-green-200 text-green-800 dark:text-green-300 text-sm rounded">
              Grievance logged successfully!
            </div>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <Input 
              label="Room / Suite Number *"
              id="new-room"
              value={newRoom}
              onChange={(e) => setNewRoom(e.target.value)}
              placeholder="e.g. 402, Penthouse A"
              required
            />
            <Select 
              label="Category"
              id="new-category"
              value={newCategory}
              onChange={(e) => setNewCategory(e.target.value)}
              options={[
                { value: 'General', label: 'General Assistance' },
                { value: 'Maintenance', label: 'Maintenance / Engineering' },
                { value: 'Housekeeping', label: 'Housekeeping / Linens' },
                { value: 'Food & Beverage', label: 'Food & Beverage' },
                { value: 'Front Desk', label: 'Front Desk / Concierge' },
                { value: 'Billing', label: 'Billing / Folio' },
              ]}
            />
          </div>

          <Input 
            label="Request Title *"
            id="new-title"
            value={newTitle}
            onChange={(e) => setNewTitle(e.target.value)}
            placeholder="Brief summary of the issue"
            required
          />

          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <Select 
              label="Priority *"
              id="new-priority"
              value={newPriority}
              onChange={(e) => setNewPriority(e.target.value)}
              options={[
                { value: 'low', label: 'Low (72h SLA)' },
                { value: 'medium', label: 'Medium (48h SLA)' },
                { value: 'high', label: 'High (24h SLA)' },
                { value: 'urgent', label: 'Urgent (12h SLA)' },
              ]}
            />
            <Select 
              label="Department *"
              id="new-dept"
              value={newDepartmentId}
              onChange={(e) => setNewDepartmentId(e.target.value)}
              options={departments.map(d => ({ value: d.id, label: d.name }))}
            />
            <Select 
              label="Contact Method"
              id="new-contact"
              value={newContactMethod}
              onChange={(e) => setNewContactMethod(e.target.value)}
              options={[
                { value: 'In-app', label: 'In-app' },
                { value: 'SMS', label: 'SMS' },
                { value: 'Email', label: 'Email' },
                { value: 'Phone', label: 'Phone' },
              ]}
            />
          </div>

          <Textarea 
            label="Detailed Description *"
            id="new-desc"
            value={newDescription}
            onChange={(e) => setNewDescription(e.target.value)}
            placeholder="Provide context or guest comments..."
            rows={3}
            required
          />

          <div className="flex justify-end gap-2 pt-2 border-t border-outline-variant">
            <Button type="button" variant="outline" onClick={() => setIsNewModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={isSubmitting || submitSuccess}>
              {isSubmitting ? 'Logging...' : 'Submit Request'}
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
