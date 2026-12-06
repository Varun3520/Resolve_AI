import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { Button } from '../components/ui/Button';
import { Input } from '../components/ui/Input';
import { useAuth } from '../context/AuthContext';

export default function Login() {
  const { login } = useAuth();
  const [email, setEmail] = useState('guest@grandmetropolitan.com');
  const [password, setPassword] = useState('guest123');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    try {
      await login(email, password);
    } catch (err: any) {
      setError(err.message || 'Invalid credentials');
    } finally {
      setLoading(false);
    }
  };

  const handleAdminLogin = async () => {
    setEmail('admin@grandmetropolitan.com');
    setPassword('admin123');
    setLoading(true);
    setError('');
    try {
      await login('admin@grandmetropolitan.com', 'admin123');
    } catch (err: any) {
      setError(err.message || 'Admin login failed');
    } finally {
      setLoading(false);
    }
  };

  const handleGuestQuickLogin = async () => {
    setEmail('guest@grandmetropolitan.com');
    setPassword('guest123');
    setLoading(true);
    setError('');
    try {
      await login('guest@grandmetropolitan.com', 'guest123');
    } catch (err: any) {
      setError(err.message || 'Guest login failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center p-margin-mobile md:p-margin-desktop bg-background text-on-surface">
      <div className="w-full max-w-[480px] bg-surface-container-lowest rounded-xl custom-shadow border border-taupe p-stack-lg flex flex-col items-center">
        {/* Logo & Wordmark */}
        <div className="mb-stack-lg text-center">
          <h1 className="font-display-lg text-display-lg text-primary tracking-tight mb-unit">ResolveAI</h1>
          <p className="font-body-md text-body-md text-on-surface-variant">Exceptional service, resolved intelligently.</p>
        </div>

        {/* Development Auth Notice */}
        <div className="w-full bg-surface-container-low border border-outline-variant/60 rounded-md p-3 mb-stack-md text-xs text-on-surface-variant flex items-start gap-2.5">
          <span className="material-symbols-outlined text-[18px] text-champagne shrink-0 mt-0.5">verified_user</span>
          <div>
            <span className="font-semibold text-primary block">Secure Role-Based Authentication</span>
            <span>BCrypt password hashing & JWT token issuance active. Use presets or your registered account.</span>
          </div>
        </div>

        {/* Login Form */}
        <form onSubmit={handleLogin} className="w-full flex flex-col gap-stack-md">
          {error && (
            <div className="p-3 bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-800/50 rounded text-error text-sm text-center">
              {error}
            </div>
          )}
          
          <Input 
            label="Email Address" 
            id="email" 
            type="email" 
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="Enter your email" 
            required 
          />
          
          <div className="flex flex-col gap-unit w-full">
            <div className="flex justify-between items-center w-full">
              <label htmlFor="password" className="font-label-caps text-label-caps text-on-surface uppercase block">
                Password
              </label>
            </div>
            <Input 
              id="password" 
              type="password" 
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Enter your password" 
              required 
            />
          </div>

          <Button type="submit" className="mt-stack-sm w-full" disabled={loading}>
            <span>{loading ? 'Signing in...' : 'Sign In'}</span>
            {!loading && <span className="material-symbols-outlined text-[16px] ml-2">arrow_forward</span>}
          </Button>

          <div className="text-center pt-2">
            <span className="text-xs text-on-surface-variant">New hotel guest? </span>
            <Link to="/register" className="text-xs font-semibold text-primary hover:underline">
              Create a Guest Account
            </Link>
          </div>

          <div className="relative flex py-2 items-center">
            <div className="flex-grow border-t border-outline-variant"></div>
            <span className="flex-shrink mx-4 text-xs font-label-caps uppercase text-on-surface-variant">Demo Role Presets</span>
            <div className="flex-grow border-t border-outline-variant"></div>
          </div>

          <div className="grid grid-cols-2 gap-3 w-full">
            <Button 
              type="button" 
              variant="outline" 
              className="w-full text-xs"
              onClick={handleGuestQuickLogin}
              disabled={loading}
            >
              <span className="material-symbols-outlined text-[16px] mr-1.5">person</span>
              Guest (402)
            </Button>
            <Button 
              type="button" 
              variant="secondary" 
              className="w-full text-xs"
              onClick={handleAdminLogin}
              disabled={loading}
            >
              <span className="material-symbols-outlined text-[16px] mr-1.5">admin_panel_settings</span>
              Admin
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}
