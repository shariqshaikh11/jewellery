import React, { createContext, useContext, useEffect, useState } from 'react';
import { onAuthStateChanged, User } from 'firebase/auth';
import { auth, db } from '../lib/firebase';
import { doc, setDoc, serverTimestamp, getDoc } from 'firebase/firestore';
import { handleFirestoreError, OperationType } from '../lib/error-handler';

interface AuthContextType {
  user: User | null;
  loading: boolean;
  isAdmin: boolean;
  refreshAuth: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType>({ 
  user: null, 
  loading: true, 
  isAdmin: false,
  refreshAuth: async () => {}
});

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [isAdmin, setIsAdmin] = useState(false);

  const checkAdminStatus = async (u: User | null) => {
    if (!u) {
      setIsAdmin(false);
      return;
    }

    // Double-check: Hardcoded list for initial shell
    const adminEmails = [
      'shariqshaikh517@gmail.com',
      'shariq133@gmail.com',
      'shariqshaikh715@gmail.com'
    ].map(e => e.toLowerCase());

    const isHardcodedAdmin = !!u.email && adminEmails.includes(u.email.toLowerCase());
    
    if (isHardcodedAdmin) {
      setIsAdmin(true);
      return;
    }

    // Fail-safe: Check Firestore for additional verification if needed
    try {
      const adminDoc = await getDoc(doc(db, 'admins', u.uid));
      setIsAdmin(adminDoc.exists());
    } catch (e) {
      setIsAdmin(false);
    }
  };

  const refreshAuth = async () => {
    setLoading(true);
    await checkAdminStatus(auth.currentUser);
    setLoading(false);
  };

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (u) => {
      setUser(u);
      await checkAdminStatus(u);
      setLoading(false);

      if (u) {
        setDoc(doc(db, 'customers', u.uid), {
          uid: u.uid,
          email: u.email,
          displayName: u.displayName,
          photoURL: u.photoURL,
          lastLogin: serverTimestamp(),
        }, { merge: true }).catch(() => {});
      }
    });

    return () => unsubscribe();
  }, []);

  return (
    <AuthContext.Provider value={{ user, loading, isAdmin, refreshAuth }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);
