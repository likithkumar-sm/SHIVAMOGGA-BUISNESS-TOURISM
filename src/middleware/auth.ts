import { NextFunction, Request, Response } from 'express';
import { DecodedIdToken } from 'firebase-admin/auth';
import { adminAuth } from '../lib/firebase-admin.ts';
import { db } from '../db/index.ts';
import { users } from '../db/schema.ts';
import { eq } from 'drizzle-orm';

export interface DbUser {
  id: number;
  uid: string;
  email: string;
  name: string;
  role: string;
  preferredLanguage: string;
  phone: string | null;
}

export interface AuthRequest extends Request {
  firebaseUser?: DecodedIdToken;
  dbUser?: DbUser;
}

const INITIAL_ADMIN_EMAIL = (process.env.ADMIN_EMAIL || 'likithakumar600@gmail.com').toLowerCase();

export async function getOrCreateDbUser(decoded: DecodedIdToken): Promise<DbUser> {
  try {
    const email = (decoded.email || '').toLowerCase();
    const displayName = decoded.name || (email ? email.split('@')[0] : 'Traveler');
    const existing = await db.select().from(users).where(eq(users.uid, decoded.uid)).limit(1);

    if (existing.length > 0) {
      const user = existing[0];
      if (email && email === INITIAL_ADMIN_EMAIL && user.role !== 'admin') {
        const updated = await db
          .update(users)
          .set({ role: 'admin', email })
          .where(eq(users.id, user.id))
          .returning();
        return updated[0];
      }
      return user;
    }

    const defaultRole = email === INITIAL_ADMIN_EMAIL ? 'admin' : 'tourist';
    const inserted = await db
      .insert(users)
      .values({
        uid: decoded.uid,
        email: email || `${decoded.uid}@user.local`,
        name: displayName,
        role: defaultRole,
        preferredLanguage: 'en',
      })
      .onConflictDoUpdate({
        target: users.uid,
        set: {
          email: email || `${decoded.uid}@user.local`,
          name: displayName,
        },
      })
      .returning();

    return inserted[0];
  } catch (error) {
    console.error('Database query failed in getOrCreateDbUser:', error);
    throw new Error('Failed to synchronize user account.', { cause: error });
  }
}

export const optionalAuth = async (req: AuthRequest, _res: Response, next: NextFunction) => {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return next();
  }
  const token = authHeader.split('Bearer ')[1];
  try {
    const decoded = await adminAuth.verifyIdToken(token);
    req.firebaseUser = decoded;
    req.dbUser = await getOrCreateDbUser(decoded);
  } catch (err) {
    console.warn('Optional auth token invalid or expired:', err);
  }
  next();
};

export const requireAuth = async (req: AuthRequest, res: Response, next: NextFunction) => {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({ error: 'Authentication required. Please sign in.' });
  }
  const token = authHeader.split('Bearer ')[1];
  try {
    const decoded = await adminAuth.verifyIdToken(token);
    req.firebaseUser = decoded;
    req.dbUser = await getOrCreateDbUser(decoded);
    next();
  } catch (error) {
    console.error('Error verifying Firebase ID token:', error);
    return res.status(401).json({ error: 'Invalid or expired authentication token.' });
  }
};

export const requireRole = (...allowedRoles: string[]) => {
  return (req: AuthRequest, res: Response, next: NextFunction) => {
    if (!req.dbUser) {
      return res.status(401).json({ error: 'Authentication required.' });
    }
    if (!allowedRoles.includes(req.dbUser.role)) {
      return res.status(403).json({ error: 'Insufficient permissions for this action.' });
    }
    next();
  };
};
