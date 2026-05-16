import React, { useState } from 'react';
import { signInWithPopup, GoogleAuthProvider, signOut, signInWithEmailAndPassword, createUserWithEmailAndPassword } from 'firebase/auth';
import { auth } from '../lib/firebase';
import { useAuth } from '../components/AuthProvider';
import { motion } from 'motion/react';
import { LogIn, LogOut, ShieldCheck, LayoutDashboard, Mail, Lock, UserPlus } from 'lucide-react';
import toast from 'react-hot-toast';
import { Link, useNavigate } from 'react-router-dom';

export const Login = () => {
  const { user, isAdmin, loading } = useAuth();
  const navigate = useNavigate();
  const [isEmailLogin, setIsEmailLogin] = useState(false);
  const [isRegistering, setIsRegistering] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  // Redirect if admin already logged in
  React.useEffect(() => {
    if (!loading && user && isAdmin) {
      // Small delay to allow toast or transition to show
      const timer = setTimeout(() => {
        navigate('/admin');
      }, 1000);
      return () => clearTimeout(timer);
    }
  }, [user, isAdmin, loading, navigate]);

  if (loading) {
    return (
      <div className="max-w-md mx-auto py-40 flex items-center justify-center">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-gold mx-auto" />
      </div>
    );
  }

  const handleGoogleLogin = async () => {
    const provider = new GoogleAuthProvider();
    try {
      await signInWithPopup(auth, provider);
      toast.success("Signed in successfully!");
    } catch (err: any) {
      if (err.code === 'auth/popup-closed-by-user') {
        toast.error("Sign-in cancelled.");
        return;
      }
      if (err.code === 'auth/cancelled-popup-request') {
        return;
      }
      console.error(err);
      toast.error("Authentication failed.");
    }
  };

  const handleEmailAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    if (password.length < 6) {
      toast.error("Password must be at least 6 characters long.");
      return;
    }
    try {
      if (isRegistering) {
        await createUserWithEmailAndPassword(auth, email, password);
        toast.success("Account created successfully!");
      } else {
        await signInWithEmailAndPassword(auth, email, password);
        toast.success("Signed in successfully!");
      }
    } catch (err: any) {
      console.error(err);
      if (err.code === 'auth/user-not-found' || err.code === 'auth/wrong-password' || err.code === 'auth/invalid-credential') {
        toast.error("Invalid email or password.");
      } else if (err.code === 'auth/email-already-in-use') {
        toast.error("This email is already registered. Please sign in instead.");
        setIsRegistering(false);
      } else if (err.code === 'auth/weak-password') {
        toast.error("Password is too weak. Please use at least 6 characters.");
      } else if (err.code === 'auth/operation-not-allowed') {
        toast.error("Email/Password login is not enabled in Firebase Console.");
        toast("Enable it in Firebase Console > Authentication > Sign-in method", { icon: '⚙️', duration: 6000 });
      } else if (err.code === 'auth/too-many-requests') {
        toast.error("Too many failed attempts. Access has been temporarily disabled.");
      } else {
        toast.error("Authentication failed. Please try again.");
      }
    }
  };

  const handleLogout = async () => {
    try {
      await signOut(auth);
      toast.success("Signed out.");
    } catch (err) {
      console.error(err);
    }
  };

  return (
    <div className="max-w-md mx-auto py-24 md:py-40 px-4">
      <div className="bg-white p-8 md:p-12 border border-ink/5 text-center space-y-10">
        <div className="w-16 h-16 bg-gold/10 rounded-full flex items-center justify-center mx-auto text-gold">
           <ShieldCheck className="w-8 h-8" />
        </div>
        
        <div>
          <h1 className="text-3xl font-serif italic mb-4">{user ? "Manage Account" : (isRegistering ? "Create Account" : "Join SR-Jewel")}</h1>
          <p className="text-xs uppercase tracking-widest font-bold text-ink/40">
            {user ? "Secure Session" : (isRegistering ? "Join our exclusive clientele" : "Sign in to track orders & custom designs")}
          </p>
        </div>

        {user ? (
          <div className="space-y-6 text-left">
            <div className="p-4 bg-paper rounded-sm border border-ink/5">
                <p className="text-[10px] uppercase font-bold tracking-widest text-ink/30 mb-1">Authenticated As</p>
                <p className="text-sm font-bold uppercase tracking-widest truncate text-ink">{user.email}</p>
                <div className="flex items-center gap-2 mt-2">
                  <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse" />
                  <p className="text-[10px] text-ink/40 italic font-bold tracking-widest">Active Session</p>
                </div>
            </div>
            {isAdmin && (
              <div className="space-y-4">
                <p className="text-center text-[10px] text-gold font-bold uppercase tracking-widest animate-pulse">Admin Access Verified</p>
                <Link 
                  to="/admin"
                  className="gold-button w-full py-4 flex items-center justify-center gap-3 shadow-xl shadow-gold/20"
                >
                  Go to Admin Dashboard <LayoutDashboard className="w-4 h-4" />
                </Link>
              </div>
            )}
            <button 
              onClick={handleLogout}
              className="outline-button w-full py-4 flex items-center justify-center gap-3"
            >
              Sign Out <LogOut className="w-4 h-4" />
            </button>
          </div>
        ) : (
          <div className="space-y-6">
            {!isEmailLogin ? (
              <div className="space-y-4">
                <button 
                  onClick={handleGoogleLogin}
                  className="gold-button w-full py-4 flex items-center justify-center gap-3"
                >
                  Continue with Google <LogIn className="w-4 h-4" />
                </button>
                <button 
                  onClick={() => setIsEmailLogin(true)}
                  className="w-full flex items-center justify-center gap-2 text-[10px] uppercase font-bold tracking-widest text-ink/40 hover:text-ink transition-colors"
                >
                  <Mail className="w-3 h-3" /> Use Email & Password
                </button>
              </div>
            ) : (
              <form onSubmit={handleEmailAuth} className="space-y-6 text-left">
                <div className="space-y-4">
                  <div className="space-y-2">
                    <label className="text-[10px] uppercase font-bold tracking-widest text-ink/40 ml-1">Email Address</label>
                    <div className="relative">
                      <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-ink/20" />
                      <input 
                        type="email" 
                        required 
                        value={email}
                        onChange={e => setEmail(e.target.value)}
                        className="w-full pl-10 pr-4 py-3 border-b border-ink/10 focus:border-gold outline-none transition-colors text-sm"
                        placeholder="your@email.com"
                      />
                    </div>
                  </div>
                  <div className="space-y-2">
                    <label className="text-[10px] uppercase font-bold tracking-widest text-ink/40 ml-1">Password</label>
                    <div className="relative">
                      <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-ink/20" />
                      <input 
                        type="password" 
                        required 
                        value={password}
                        onChange={e => setPassword(e.target.value)}
                        className="w-full pl-10 pr-4 py-3 border-b border-ink/10 focus:border-gold outline-none transition-colors text-sm"
                        placeholder="••••••••"
                      />
                    </div>
                  </div>
                </div>

                <button 
                  type="submit"
                  className="gold-button w-full py-4 flex items-center justify-center gap-3"
                >
                  {isRegistering ? "Create Account" : "Sign In"} {isRegistering ? <UserPlus className="w-4 h-4" /> : <LogIn className="w-4 h-4" />}
                </button>

                <div className="flex flex-col gap-4 text-center">
                  <button 
                    type="button"
                    onClick={() => setIsRegistering(!isRegistering)}
                    className="text-[10px] uppercase font-bold tracking-widest text-ink/40 hover:text-gold transition-colors"
                  >
                    {isRegistering ? "Already have an account? Sign In" : "New client? Create an account"}
                  </button>
                  <button 
                    type="button"
                    onClick={() => setIsEmailLogin(false)}
                    className="text-[10px] uppercase font-bold tracking-widest text-ink/20 hover:text-ink transition-colors"
                  >
                    Back to Google Sign In
                  </button>
                </div>
              </form>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
