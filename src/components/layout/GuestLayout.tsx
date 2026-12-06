import React from 'react';
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { Avatar } from '../ui/Avatar';
import { useAuth } from '../../context/AuthContext';

export default function GuestLayout() {
  const location = useLocation();
  const navigate = useNavigate();
  const { user, logout } = useAuth();

  return (
    <div className="text-primary font-body-md bg-background min-h-screen flex flex-col pb-24 md:pb-0">
      {/* Top Navigation (Desktop Only) */}
      <nav className="hidden md:flex justify-between items-center w-full px-margin-desktop h-20 max-w-container-max mx-auto bg-surface border-b border-outline-variant sticky top-0 z-50">
        <div 
          onClick={() => navigate('/guest/dashboard')}
          className="font-headline-md text-headline-md font-medium text-primary tracking-tight cursor-pointer"
        >
          ResolveAI
        </div>
        <div className="flex items-center gap-gutter h-full">
          <NavLink 
            to="/guest/dashboard" 
            className={({ isActive }) => `font-label-caps text-label-caps uppercase h-full flex items-center transition-colors duration-200 ${isActive ? 'text-primary border-b-2 border-primary opacity-80 font-semibold' : 'text-on-surface-variant hover:text-primary'}`}
          >
            Dashboard
          </NavLink>
          <NavLink 
            to="/guest/request" 
            className={({ isActive }) => `font-label-caps text-label-caps uppercase h-full flex items-center transition-colors duration-200 ${isActive ? 'text-primary border-b-2 border-primary opacity-80 font-semibold' : 'text-on-surface-variant hover:text-primary'}`}
          >
            Request Assistance
          </NavLink>
          <NavLink 
            to="/guest/messages" 
            className={({ isActive }) => `font-label-caps text-label-caps uppercase h-full flex items-center transition-colors duration-200 ${isActive ? 'text-primary border-b-2 border-primary opacity-80 font-semibold' : 'text-on-surface-variant hover:text-primary'}`}
          >
            Service Messages
          </NavLink>
        </div>
        <div className="flex items-center gap-stack-sm">
          <div className="text-right mr-1">
            <div className="text-xs font-semibold text-primary">{user?.name || 'Guest'}</div>
            <div className="text-[11px] text-on-surface-variant">Suite {user?.roomNumber || '402'}</div>
          </div>
          <button 
            title="Sign Out"
            onClick={logout}
            className="p-2 text-on-surface-variant hover:text-primary rounded-full transition-colors"
          >
            <span className="material-symbols-outlined text-[20px]">logout</span>
          </button>
          <Avatar alt={user?.name || 'Guest'} className="ml-1" />
        </div>
      </nav>

      {/* Main Content */}
      <Outlet />

      {/* Bottom Navigation (Mobile Only) */}
      <nav className="md:hidden fixed bottom-0 left-0 w-full flex justify-around items-center h-16 px-4 bg-surface border-t border-outline-variant shadow-sm z-50">
        <NavLink 
          to="/guest/dashboard" 
          className={({ isActive }) => `flex flex-col items-center justify-center p-2 rounded w-full transition-transform duration-150 ${isActive ? 'text-primary font-bold scale-95' : 'text-on-surface-variant active:bg-surface-container-low'}`}
        >
          <span className={`material-symbols-outlined mb-1 ${location.pathname === '/guest/dashboard' ? 'icon-fill' : ''}`}>home</span>
          <span className="font-label-caps text-label-caps text-[10px] uppercase">Home</span>
        </NavLink>
        <NavLink 
          to="/guest/request" 
          className={({ isActive }) => `flex flex-col items-center justify-center p-2 rounded w-full transition-transform duration-150 ${isActive ? 'text-primary font-bold scale-95' : 'text-on-surface-variant active:bg-surface-container-low'}`}
        >
          <span className={`material-symbols-outlined mb-1 ${location.pathname === '/guest/request' ? 'icon-fill' : ''}`}>add_circle</span>
          <span className="font-label-caps text-label-caps text-[10px] uppercase">Report</span>
        </NavLink>
        <NavLink 
          to="/guest/messages" 
          className={({ isActive }) => `flex flex-col items-center justify-center p-2 rounded w-full transition-transform duration-150 ${isActive ? 'text-primary font-bold scale-95' : 'text-on-surface-variant active:bg-surface-container-low'}`}
        >
          <span className={`material-symbols-outlined mb-1 ${location.pathname === '/guest/messages' ? 'icon-fill' : ''}`}>chat</span>
          <span className="font-label-caps text-label-caps text-[10px] uppercase">Updates</span>
        </NavLink>
        <button 
          onClick={logout}
          className="flex flex-col items-center justify-center text-on-surface-variant active:bg-surface-container-low p-2 rounded w-full"
        >
          <span className="material-symbols-outlined mb-1">logout</span>
          <span className="font-label-caps text-label-caps text-[10px] uppercase">Logout</span>
        </button>
      </nav>
    </div>
  );
}
