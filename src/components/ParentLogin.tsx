// src/components/ParentLogin.tsx
// Parent & Teacher Authentication Portal with Google and Email Login

import React, { useState } from 'react';
import { Mail, Lock, LogIn, UserPlus, LogOut, ShieldCheck } from 'lucide-react';
import { signInWithGoogle, signInWithEmail, signUpWithEmail, signOutParent } from '../firebase';
import { audioSynth } from '../utils/audioSynth';
import type { ParentUser } from '../types';

interface ParentLoginProps {
  parentUser: ParentUser | null;
  onParentLogin: (user: ParentUser) => void;
  onParentLogout: () => void;
  onOpenAdminPortal: () => void;
  setMascotText: (text: string) => void;
}

export default function ParentLogin({
  parentUser,
  onParentLogin,
  onParentLogout,
  onOpenAdminPortal,
  setMascotText
}: ParentLoginProps) {
  const [mode, setMode] = useState<'signin' | 'signup'>('signin');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const handleGoogleSignIn = async () => {
    audioSynth.playClick();
    setLoading(true);
    setErrorMsg('');
    try {
      const user = await signInWithGoogle();
      audioSynth.playCorrect();
      onParentLogin(user);
      setMascotText(`Welcome, ${user.displayName}! You are signed in to the Parent Portal. 🔐`);
    } catch (err: any) {
      setErrorMsg(err.message || 'Google sign-in failed.');
      audioSynth.playIncorrect();
    } finally {
      setLoading(false);
    }
  };

  const handleEmailAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email || !password) {
      setErrorMsg('Please fill in both email and password.');
      audioSynth.playIncorrect();
      return;
    }
    if (password.length < 6) {
      setErrorMsg('Password should be at least 6 characters long.');
      audioSynth.playIncorrect();
      return;
    }

    audioSynth.playClick();
    setLoading(true);
    setErrorMsg('');

    try {
      let user: ParentUser;
      if (mode === 'signin') {
        user = await signInWithEmail(email.trim(), password);
      } else {
        user = await signUpWithEmail(email.trim(), password);
      }
      audioSynth.playCorrect();
      onParentLogin(user);
      setMascotText(`Welcome, ${user.displayName}! Access the Teacher & Parent Portal! 🚀`);
    } catch (err: any) {
      console.error(err);
      setErrorMsg(err.message || 'Authentication failed.');
      audioSynth.playIncorrect();
    } finally {
      setLoading(false);
    }
  };

  const handleSignOut = async () => {
    audioSynth.playClick();
    await signOutParent();
    onParentLogout();
    setMascotText('Signed out from Parent Portal. Select a student profile to play! 🌟');
  };

  if (parentUser) {
    return (
      <div style={styles.card} className="glass-panel anim-pop">
        <div style={styles.signedInHeader}>
          <ShieldCheck size={32} color="#10b981" />
          <div>
            <h3 style={styles.signedInTitle}>Parent / Teacher Signed In</h3>
            <p style={styles.signedInEmail}>{parentUser.email || parentUser.displayName}</p>
          </div>
        </div>

        <div style={styles.actionRow}>
          <button
            onClick={() => {
              audioSynth.playClick();
              onOpenAdminPortal();
            }}
            className="btn-kids btn-kids-primary"
            style={{ width: '100%' }}
          >
            Go to Admin & Teacher Portal 🛠️
          </button>

          <button
            onClick={handleSignOut}
            style={styles.signOutBtn}
          >
            <LogOut size={16} /> Sign Out
          </button>
        </div>
      </div>
    );
  }

  return (
    <div style={styles.card} className="glass-panel anim-pop">
      <h2 style={styles.title}>Parent & Teacher Portal 🔐</h2>
      <p style={styles.subtitle}>Sign in with Google or Email to access progress reports and lesson tools.</p>

      {errorMsg && <div style={styles.errorBox}>{errorMsg}</div>}

      {/* Google Sign In */}
      <button
        type="button"
        onClick={handleGoogleSignIn}
        disabled={loading}
        style={styles.googleBtn}
      >
        <svg width="20" height="20" viewBox="0 0 24 24" style={{ marginRight: 10 }}>
          <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/>
          <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/>
          <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"/>
          <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"/>
        </svg>
        {loading ? 'Connecting...' : 'Sign in with Google'}
      </button>

      <div style={styles.divider}>
        <span style={styles.dividerText}>OR WITH EMAIL</span>
      </div>

      {/* Email / Password Form */}
      <form onSubmit={handleEmailAuth} style={styles.form}>
        <div style={styles.inputWrapper}>
          <input
            type="email"
            placeholder="Parent / Teacher Email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            style={styles.input}
            required
          />
          <Mail size={18} color="#94a3b8" style={styles.inputIcon} />
        </div>

        <div style={styles.inputWrapper}>
          <input
            type="password"
            placeholder="Password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            style={styles.input}
            required
          />
          <Lock size={18} color="#94a3b8" style={styles.inputIcon} />
        </div>

        <button
          type="submit"
          disabled={loading}
          className="btn-kids btn-kids-primary"
          style={styles.submitBtn}
        >
          {mode === 'signin' ? <LogIn size={18} /> : <UserPlus size={18} />}
          {loading ? 'Authenticating...' : mode === 'signin' ? 'Sign In with Email' : 'Create Parent Account'}
        </button>
      </form>

      <div style={styles.toggleFooter}>
        {mode === 'signin' ? (
          <p style={styles.footerText}>
            Don't have a parent account?{' '}
            <button type="button" onClick={() => setMode('signup')} style={styles.linkBtn}>
              Sign Up
            </button>
          </p>
        ) : (
          <p style={styles.footerText}>
            Already have an account?{' '}
            <button type="button" onClick={() => setMode('signin')} style={styles.linkBtn}>
              Sign In
            </button>
          </p>
        )}
      </div>
    </div>
  );
}

const styles: Record<string, React.CSSProperties> = {
  card: {
    maxWidth: '420px',
    margin: '0 auto',
    padding: '24px',
    borderRadius: '24px',
    backgroundColor: '#ffffff',
    boxShadow: '0 12px 32px rgba(79, 70, 229, 0.12)',
    border: '3px solid #e0e7ff',
  },
  title: {
    fontSize: '1.4rem',
    fontWeight: '800',
    color: '#1e293b',
    marginBottom: '6px',
    textAlign: 'center',
  },
  subtitle: {
    fontSize: '0.9rem',
    color: '#64748b',
    marginBottom: '20px',
    textAlign: 'center',
  },
  errorBox: {
    backgroundColor: '#fef2f2',
    color: '#ef4444',
    border: '1px solid #fecaca',
    padding: '10px 14px',
    borderRadius: '12px',
    fontSize: '0.85rem',
    marginBottom: '16px',
    textAlign: 'center',
  },
  googleBtn: {
    width: '100%',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    padding: '12px 16px',
    borderRadius: '14px',
    border: '2px solid #e2e8f0',
    backgroundColor: '#ffffff',
    color: '#1e293b',
    fontWeight: '700',
    fontSize: '0.95rem',
    cursor: 'pointer',
    transition: 'all 0.2s ease',
    boxShadow: '0 4px 12px rgba(0,0,0,0.04)',
  },
  divider: {
    display: 'flex',
    alignItems: 'center',
    margin: '20px 0',
    textAlign: 'center',
  },
  dividerText: {
    fontSize: '0.75rem',
    fontWeight: '800',
    color: '#94a3b8',
    letterSpacing: '1px',
    width: '100%',
  },
  form: {
    display: 'flex',
    flexDirection: 'column',
    gap: '14px',
  },
  inputWrapper: {
    position: 'relative',
    display: 'flex',
    alignItems: 'center',
  },
  input: {
    width: '100%',
    padding: '12px 16px 12px 42px',
    borderRadius: '14px',
    border: '2px solid #e2e8f0',
    fontSize: '0.95rem',
    color: '#1e293b',
    outline: 'none',
  },
  inputIcon: {
    position: 'absolute',
    left: '14px',
  },
  submitBtn: {
    width: '100%',
    padding: '12px 20px',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    gap: '8px',
  },
  toggleFooter: {
    marginTop: '16px',
    textAlign: 'center',
  },
  footerText: {
    fontSize: '0.85rem',
    color: '#64748b',
  },
  linkBtn: {
    background: 'none',
    border: 'none',
    color: '#4f46e5',
    fontWeight: '700',
    cursor: 'pointer',
    textDecoration: 'underline',
  },
  signedInHeader: {
    display: 'flex',
    alignItems: 'center',
    gap: '14px',
    marginBottom: '20px',
  },
  signedInTitle: {
    fontSize: '1.1rem',
    fontWeight: '800',
    color: '#1e293b',
  },
  signedInEmail: {
    fontSize: '0.85rem',
    color: '#64748b',
  },
  actionRow: {
    display: 'flex',
    flexDirection: 'column',
    gap: '10px',
  },
  signOutBtn: {
    background: 'none',
    border: 'none',
    color: '#ef4444',
    fontWeight: '700',
    fontSize: '0.85rem',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    gap: '6px',
    cursor: 'pointer',
    padding: '8px',
  }
};
