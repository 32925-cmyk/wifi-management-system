import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { onAuthStateChanged, type User as FirebaseUser } from 'firebase/auth';
import { doc, getDoc, setDoc, updateDoc } from 'firebase/firestore';
import {
  auth,
  db,
  handleFirestoreError,
  logOut,
  OperationType,
  signInWithGoogle,
  testConnection,
} from '../lib/firebase.ts';
import { ROLE_PERMISSIONS, type RolePermissions, type UserProfile, type UserRole } from '../types/nexwave.ts';

interface AuthContextValue {
  authReady: boolean;
  firebaseUser: FirebaseUser | null;
  profile: UserProfile | null;
  isDemoPreview: boolean;
  activeRole: UserRole;
  permissions: RolePermissions;
  workspaceId: string | null;
  authError: string | null;
  signInGoogle: () => Promise<void>;
  enterDemoPreview: (role?: UserRole) => void;
  switchDemoRole: (role: UserRole) => Promise<void>;
  signOutUser: () => Promise<void>;
  clearAuthError: () => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

const DEMO_PROFILE: UserProfile = {
  uid: 'demo-preview-user',
  email: 'ops.preview@nexwave.internal',
  displayName: 'Elena Morales',
  photoUrl: '/src/assets/images/avatar_admin_user_1798639994320.jpg',
  role: 'SUPER_ADMIN',
  activeDemoRole: 'SUPER_ADMIN',
  workspaceId: 'demo-preview-user',
};

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [authReady, setAuthReady] = useState(false);
  const [firebaseUser, setFirebaseUser] = useState<FirebaseUser | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [isDemoPreview, setIsDemoPreview] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  useEffect(() => {
    void testConnection();
    const unsub = onAuthStateChanged(auth, async (user) => {
      setFirebaseUser(user);
      if (!user) {
        setProfile((prev) => (isDemoPreview ? prev : null));
        setAuthReady(true);
        return;
      }

      setIsDemoPreview(false);
      const userPath = `users/${user.uid}`;
      try {
        const snap = await getDoc(doc(db, 'users', user.uid));
        if (snap.exists()) {
          setProfile(snap.data() as UserProfile);
        } else {
          const isBootstrapAdmin = user.email === 'saqibsb13b@gmail.com' && user.emailVerified;
          const initialRole: UserRole = isBootstrapAdmin ? 'SUPER_ADMIN' : 'OPERATOR';
          const now = new Date().toISOString();
          const newProfile: UserProfile = {
            uid: user.uid,
            email: user.email || 'user@nexwave.app',
            displayName: user.displayName || user.email?.split('@')[0] || 'NEXWAVE User',
            photoUrl: user.photoURL || '/src/assets/images/avatar_admin_user_1798639994320.jpg',
            role: initialRole,
            activeDemoRole: 'SUPER_ADMIN',
            workspaceId: user.uid,
            createdAt: now,
            updatedAt: now,
          };
          await setDoc(doc(db, 'users', user.uid), newProfile);
          setProfile(newProfile);
        }
      } catch (error) {
        setAuthError(error instanceof Error ? error.message : 'Unable to load user profile');
        try {
          handleFirestoreError(error, OperationType.GET, userPath);
        } catch {
          // logged with full context
        }
      } finally {
        setAuthReady(true);
      }
    });

    return () => unsub();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const signInGoogle = useCallback(async () => {
    setAuthError(null);
    try {
      await signInWithGoogle();
    } catch (error) {
      const msg = error instanceof Error ? error.message : 'Google sign-in failed.';
      setAuthError(msg);
      throw error;
    }
  }, []);

  const enterDemoPreview = useCallback((role: UserRole = 'SUPER_ADMIN') => {
    setAuthError(null);
    setIsDemoPreview(true);
    setProfile({ ...DEMO_PROFILE, activeDemoRole: role });
  }, []);

  const switchDemoRole = useCallback(
    async (role: UserRole) => {
      if (!profile) return;
      const updated = { ...profile, activeDemoRole: role, updatedAt: new Date().toISOString() };
      setProfile(updated);
      if (firebaseUser && !isDemoPreview) {
        try {
          await updateDoc(doc(db, 'users', firebaseUser.uid), {
            activeDemoRole: role,
            updatedAt: updated.updatedAt,
          });
        } catch (error) {
          handleFirestoreError(error, OperationType.UPDATE, `users/${firebaseUser.uid}`);
        }
      }
    },
    [firebaseUser, isDemoPreview, profile],
  );

  const signOutUser = useCallback(async () => {
    setIsDemoPreview(false);
    setProfile(null);
    if (firebaseUser) {
      await logOut();
    }
  }, [firebaseUser]);

  const activeRole: UserRole = profile?.activeDemoRole ?? 'OPERATOR';
  const permissions = useMemo(() => ROLE_PERMISSIONS[activeRole], [activeRole]);
  const workspaceId = profile?.workspaceId ?? null;

  const value = useMemo(
    () => ({
      authReady,
      firebaseUser,
      profile,
      isDemoPreview,
      activeRole,
      permissions,
      workspaceId,
      authError,
      signInGoogle,
      enterDemoPreview,
      switchDemoRole,
      signOutUser,
      clearAuthError: () => setAuthError(null),
    }),
    [
      authReady,
      firebaseUser,
      profile,
      isDemoPreview,
      activeRole,
      permissions,
      workspaceId,
      authError,
      signInGoogle,
      enterDemoPreview,
      switchDemoRole,
      signOutUser,
    ],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
