import React, { useState, useRef, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Button } from '../components/ui/Button';
import { Input } from '../components/ui/Input';
import { Textarea } from '../components/ui/Textarea';
import { Select } from '../components/ui/Select';
import { Card } from '../components/ui/Card';
import { createGrievance, uploadAttachment, fetchDepartments } from '../lib/api';
import { useAuth } from '../context/AuthContext';
import { Department } from '../types';

export default function RequestAssistance() {
  const navigate = useNavigate();
  const { user, isAuthenticated } = useAuth();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [roomNumber, setRoomNumber] = useState(user?.roomNumber || '402');
  const [category, setCategory] = useState('General');
  const [priority, setPriority] = useState('medium');
  const [contactMethod, setContactMethod] = useState<'In-app' | 'SMS' | 'Email' | 'Phone'>('In-app');
  const [departments, setDepartments] = useState<Department[]>([]);
  const [selectedDeptId, setSelectedDeptId] = useState('');
  
  // Attachment state
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [attachmentData, setAttachmentData] = useState<{
    url: string;
    filename: string;
    fileType: string;
    size: number;
  } | null>(null);
  const [isUploadingFile, setIsUploadingFile] = useState(false);
  const [fileError, setFileError] = useState('');

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    fetchDepartments().then(deps => {
      setDepartments(deps);
      if (deps.length > 0) {
        setSelectedDeptId(deps[0].id);
      }
    }).catch(console.error);
  }, []);

  // Update suggested category & department when title/description changes
  useEffect(() => {
    const text = (title + ' ' + description).toLowerCase();
    if (text.includes('leak') || text.includes('plumb') || text.includes('ac') || text.includes('heat') || text.includes('light') || text.includes('broken')) {
      setCategory('Maintenance');
      const dept = departments.find(d => d.name.toLowerCase().includes('engine') || d.name.toLowerCase().includes('maint'));
      if (dept) setSelectedDeptId(dept.id);
      setPriority('high');
    } else if (text.includes('towel') || text.includes('clean') || text.includes('linen') || text.includes('pillow') || text.includes('sheet')) {
      setCategory('Housekeeping');
      const dept = departments.find(d => d.name.toLowerCase().includes('house'));
      if (dept) setSelectedDeptId(dept.id);
      setPriority('medium');
    } else if (text.includes('food') || text.includes('drink') || text.includes('breakfast') || text.includes('dining') || text.includes('order')) {
      setCategory('Food & Beverage');
      const dept = departments.find(d => d.name.toLowerCase().includes('food') || d.name.toLowerCase().includes('bever'));
      if (dept) setSelectedDeptId(dept.id);
      setPriority('high');
    } else if (text.includes('key') || text.includes('lock') || text.includes('check') || text.includes('bill')) {
      setCategory('Front Desk');
      const dept = departments.find(d => d.name.toLowerCase().includes('front') || d.name.toLowerCase().includes('conc'));
      if (dept) setSelectedDeptId(dept.id);
      setPriority('medium');
    }
  }, [title, description, departments]);

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setFileError('');

    // Type validation
    const allowedTypes = ['image/jpeg', 'image/png', 'image/webp', 'image/gif', 'application/pdf'];
    if (!allowedTypes.includes(file.type)) {
      setFileError('Invalid file type. Please select a JPG, PNG, WEBP, or PDF document.');
      return;
    }

    // Size validation (Max 5MB)
    if (file.size > 5 * 1024 * 1024) {
      setFileError('File exceeds 5MB size limit. Please upload a smaller file.');
      return;
    }

    setSelectedFile(file);
    setIsUploadingFile(true);

    try {
      const uploaded = await uploadAttachment(file);
      setAttachmentData(uploaded);
    } catch (err: any) {
      setFileError(err.message || 'Failed to upload attachment.');
      setSelectedFile(null);
    } finally {
      setIsUploadingFile(false);
    }
  };

  const handleRemoveAttachment = () => {
    setSelectedFile(null);
    setAttachmentData(null);
    setFileError('');
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const handleSubmit = async () => {
    if (!isAuthenticated || !user) {
      setError('You must be signed in to submit a request.');
      navigate('/login');
      return;
    }

    if (!title.trim() || !description.trim() || !roomNumber.trim()) {
      setError('Please fill out all required fields (Title, Description, and Room Number).');
      return;
    }

    setSubmitting(true);
    setError('');
    
    try {
      await createGrievance({
        userId: user.id,
        propertyId: user.propertyId,
        title: title.trim(),
        description: description.trim(),
        roomNumber: roomNumber.trim(),
        category,
        priority,
        departmentId: selectedDeptId || departments[0]?.id,
        contactMethod,
        attachmentUrl: attachmentData?.url || null,
        attachmentName: attachmentData?.filename || null,
        attachmentType: attachmentData?.fileType || null,
        attachmentSize: attachmentData?.size || null,
      });

      navigate('/guest/dashboard');
    } catch (err: any) {
      setError(err.message || 'Failed to submit request. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  const currentDeptName = departments.find(d => d.id === selectedDeptId)?.name || 'Concierge';
  const slaHours = priority === 'urgent' ? 12 : priority === 'high' ? 24 : priority === 'medium' ? 48 : 72;

  return (
    <main className="w-full lg:ml-0 px-margin-mobile md:px-margin-desktop py-stack-lg pb-32 md:pb-stack-lg max-w-7xl mx-auto">
      <header className="mb-stack-lg">
        <h1 className="font-headline-lg text-headline-lg md:font-display-lg md:text-display-lg text-primary mb-2">
          Request Assistance
        </h1>
        <p className="font-body-lg text-body-lg text-on-surface-variant">
          Please provide details about the issue. Our concierge team will address it immediately.
        </p>
      </header>

      <div className="grid grid-cols-1 md:grid-cols-12 gap-gutter">
        {/* Form Canvas */}
        <div className="md:col-span-7 space-y-stack-md">
          {error && (
            <div className="p-3 bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-800 text-error font-body-md text-sm rounded">
              {error}
            </div>
          )}

          <Input 
            label="Short Title *" 
            id="short_title" 
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Brief summary of the issue (e.g. AC cooling issue)" 
            required
          />

          <div className="space-y-unit relative">
            <label htmlFor="description" className="font-label-caps text-label-caps text-primary block uppercase">
              Describe the issue *
            </label>
            <div className="relative">
              <Textarea 
                id="description" 
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="How can we help you today? Please provide any details or timing preferences..." 
                rows={5}
                required
              />
              {/* Voice input control: clearly disabled with tooltip */}
              <div className="absolute bottom-3 right-3 group">
                <button 
                  type="button"
                  disabled
                  aria-label="Voice input coming soon" 
                  className="cursor-not-allowed opacity-50 text-outline-variant bg-surface-container rounded-full p-2 hover:bg-surface-container"
                  title="Voice input coming soon (Planned)"
                >
                  <span className="material-symbols-outlined" style={{ fontVariationSettings: "'wght' 300" }}>mic_off</span>
                </button>
                <div className="absolute bottom-full right-0 mb-2 hidden group-hover:block bg-surface-container-highest text-on-surface text-[11px] font-medium py-1 px-2.5 rounded shadow whitespace-nowrap">
                  Voice input coming soon (Planned)
                </div>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-gutter">
            <Input 
              label="Room / Location *" 
              id="room_number"
              value={roomNumber}
              onChange={(e) => setRoomNumber(e.target.value)}
              placeholder="e.g. Suite 402, Gym, Poolside" 
              required
            />
            <Select 
              label="Preferred Contact Method" 
              id="contact_method"
              value={contactMethod}
              onChange={(e) => setContactMethod(e.target.value as any)}
              options={[
                { value: 'In-app', label: 'In-app Notification' },
                { value: 'SMS', label: 'SMS Text Message' },
                { value: 'Email', label: 'Email' },
                { value: 'Phone', label: 'Phone Call to Suite' },
              ]}
            />
          </div>

          {/* Attachments */}
          <div className="space-y-unit">
            <label className="font-label-caps text-label-caps text-primary block uppercase">Attachments (Photos or PDF)</label>
            <input 
              type="file" 
              ref={fileInputRef} 
              onChange={handleFileChange}
              accept="image/jpeg,image/png,image/webp,image/gif,application/pdf"
              className="hidden" 
            />

            {!attachmentData && (
              <button 
                type="button" 
                onClick={() => fileInputRef.current?.click()}
                disabled={isUploadingFile}
                className="w-full border border-dashed border-taupe rounded py-3.5 flex items-center justify-center gap-2 text-on-surface-variant hover:bg-surface-container-low hover:border-champagne transition-all bg-surface-container-lowest"
              >
                <span className="material-symbols-outlined text-[20px]" style={{ fontVariationSettings: "'wght' 200" }}>add_photo_alternate</span>
                <span className="font-body-md text-sm">
                  {isUploadingFile ? 'Uploading file...' : 'Add Photo or PDF Document (Max 5MB)'}
                </span>
              </button>
            )}

            {attachmentData && (
              <div className="flex items-center justify-between p-3 bg-surface-container-low rounded border border-outline-variant">
                <div className="flex items-center gap-3 overflow-hidden">
                  <span className="material-symbols-outlined text-champagne shrink-0">
                    {attachmentData.fileType.includes('pdf') ? 'picture_as_pdf' : 'image'}
                  </span>
                  <div className="truncate text-sm font-medium text-primary">
                    {attachmentData.filename}
                    <span className="text-xs text-on-surface-variant ml-2">
                      ({Math.round(attachmentData.size / 1024)} KB)
                    </span>
                  </div>
                </div>
                <button 
                  type="button" 
                  onClick={handleRemoveAttachment}
                  className="text-on-surface-variant hover:text-error p-1 rounded transition-colors"
                  title="Remove attachment"
                >
                  <span className="material-symbols-outlined text-[18px]">close</span>
                </button>
              </div>
            )}

            {fileError && (
              <div className="text-xs text-error mt-1">{fileError}</div>
            )}
          </div>

          {/* Actions */}
          <div className="pt-stack-sm flex justify-end gap-4 border-t border-taupe mt-stack-md">
            <Button variant="ghost" onClick={() => navigate('/guest/dashboard')} disabled={submitting}>
              Cancel
            </Button>
            <Button onClick={handleSubmit} disabled={submitting || isUploadingFile}>
              {submitting ? 'Sending...' : 'Send Request'}
              {!submitting && <span className="material-symbols-outlined text-[16px] ml-2" style={{ fontVariationSettings: "'wght' 400" }}>arrow_forward</span>}
            </Button>
          </div>
        </div>

        {/* Dynamic Summary Review Panel */}
        <div className="md:col-span-5 mt-stack-md md:mt-0">
          <Card className="p-6 sticky top-28">
            <div className="flex items-center gap-3 mb-6">
              <div className="w-2 h-2 rounded-full bg-champagne animate-pulse"></div>
              <h3 className="font-title-lg text-title-lg text-primary font-medium tracking-wide">Request Overview</h3>
            </div>
            
            <div className="space-y-5">
              <div className="flex justify-between items-center text-sm">
                <span className="font-label-caps text-label-caps text-on-surface-variant uppercase">Category</span>
                <span className="font-medium text-primary">{category}</span>
              </div>
              
              <div className="flex justify-between items-center text-sm">
                <span className="font-label-caps text-label-caps text-on-surface-variant uppercase">Department</span>
                <span className="font-medium text-primary">{currentDeptName}</span>
              </div>

              <div className="flex justify-between items-center text-sm">
                <span className="font-label-caps text-label-caps text-on-surface-variant uppercase">Contact Method</span>
                <span className="font-medium text-primary">{contactMethod}</span>
              </div>
              
              <div className="flex justify-between items-center text-sm">
                <span className="font-label-caps text-label-caps text-on-surface-variant uppercase">Priority</span>
                <span className={`font-label-caps text-[11px] px-2.5 py-0.5 rounded font-semibold uppercase tracking-wider ${
                  priority === 'urgent' ? 'bg-red-100 text-red-800' :
                  priority === 'high' ? 'bg-amber-100 text-amber-800' :
                  priority === 'medium' ? 'bg-blue-50 text-blue-800' :
                  'bg-surface-variant text-on-surface-variant'
                }`}>
                  {priority.toUpperCase()}
                </span>
              </div>
              
              <div className="flex justify-between items-center pt-4 border-t border-taupe text-sm">
                <span className="font-label-caps text-label-caps text-on-surface-variant uppercase">Target SLA Window</span>
                <span className="font-medium text-primary flex items-center gap-1">
                  <span className="material-symbols-outlined text-[16px] text-champagne">schedule</span>
                  Within {slaHours} Hours
                </span>
              </div>
            </div>
          </Card>
        </div>
      </div>
    </main>
  );
}
