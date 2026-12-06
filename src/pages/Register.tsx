import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { Button } from '../components/ui/Button';
import { Input } from '../components/ui/Input';
import { useAuth } from '../context/AuthContext';

export default function Register() {
  const { register } = useAuth();
  const [name, setName] = useState('');
  const [roomNumber, setRoomNumber] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (password.length < 6) {
      setError('Password must be at least 6 characters');
      return;
    }

    if (password !== confirmPassword) {
      setError('Passwords do not match');
      return;
    }

    setLoading(true);
    try {
      await register({
        name,
        email,
        password,
        roomNumber: roomNumber.trim() || undefined,
      });
    } catch (err: any) {
      setError(err.message || 'Registration failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center p-margin-mobile md:p-margin-desktop bg-background text-on-surface">
      <div className="w-full max-w-[480px] bg-surface-container-lowest rounded-xl custom-shadow border border-taupe p-stack-lg flex flex-col items-center">
        {/* Logo & Wordmark */}
        <div className="mb-stack-md text-center">
          <h1 className="font-display-lg text-display-lg text-primary tracking-tight mb-unit">ResolveAI</h1>
          <p className="font-body-md text-body-md text-on-surface-variant">Guest Portal Registration</p>
        </div>

        {/* Form */}
        <form onSubmit={handleRegister} className="w-full flex flex-col gap-stack-sm">
          {error && (
            <div className="p-3 bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-800/50 rounded text-error text-sm text-center">
              {error}
            </div>
          )}

          <Input 
            label="Full Name" 
            id="name" 
            type="text" 
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="e.g. Eleanor Vance" 
            required 
          />

          <Input 
            label="Room / Suite Number" 
            id="roomNumber" 
            type="text" 
            value={roomNumber}
            onChange={(e) => setRoomNumber(e.target.value)}
            placeholder="e.g. 504" 
            required 
          />

          <Input 
            label="Email Address" 
            id="email" 
            type="email" 
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="guest@example.com" 
            required 
          />

          <Input 
            label="Password" 
            id="password" 
            type="password" 
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Create a password" 
            required 
          />

          <Input 
            label="Confirm Password" 
            id="confirmPassword" 
            type="password" 
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
            placeholder="Confirm password" 
            required 
          />

          <Button type="submit" className="mt-stack-sm w-full" disabled={loading}>
            <span>{loading ? 'Creating Account...' : 'Register as Hotel Guest'}</span>
            {!loading && <span className="material-symbols-outlined text-[16px] ml-2">person_add</span>}
          </Button>

          <div className="text-center pt-2">
            <span className="text-xs text-on-surface-variant">Already have an account? </span>
            <Link to="/login" className="text-xs font-semibold text-primary hover:underline">
              Sign In
            </Link>
          </div>
        </form>
      </div>
    </div>
  );
}
