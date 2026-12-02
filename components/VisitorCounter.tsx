'use client';

import React, { useEffect, useState } from 'react';
import { Users } from 'lucide-react';
import {
  doc,
  getDoc,
  onSnapshot,
  runTransaction,
  serverTimestamp,
} from 'firebase/firestore';
import {
  db,
  handleFirestoreError,
  isPermissionDeniedError,
  OperationType,
  testConnection,
} from '@/lib/firebase';

const VISITOR_DOC_PATH = 'metrics/visitors';
const SESSION_STORAGE_KEY = 'calibra.visitor_counted.v1';

let sharedCount: number | null = null;
let listenerCount = 0;
let unsubscribeFirestore: (() => void) | null = null;
let cleanupTimer: ReturnType<typeof setTimeout> | null = null;
let visitSyncStarted = false;
const subscribers = new Set<() => void>();

function notifySubscribers() {
  subscribers.forEach((cb) => cb());
}

function ensureSharedListener() {
  if (typeof window === 'undefined') return;

  if (cleanupTimer !== null) {
    clearTimeout(cleanupTimer);
    cleanupTimer = null;
  }

  void testConnection();
  const visitorRef = doc(db, 'metrics', 'visitors');

  if (!unsubscribeFirestore) {
    unsubscribeFirestore = onSnapshot(
      visitorRef,
      (snapshot) => {
        if (snapshot.exists()) {
          const data = snapshot.data();
          if (typeof data?.count === 'number' && Number.isFinite(data.count)) {
            sharedCount = data.count;
            notifySubscribers();
          }
        }
      },
      (error) => {
        if (isPermissionDeniedError(error)) {
          try {
            handleFirestoreError(error, OperationType.GET, VISITOR_DOC_PATH);
          } catch {
            // Keep UI functional if rules reject read
          }
        }
      }
    );
  }

  if (visitSyncStarted) return;
  visitSyncStarted = true;

  const recordOrFetchVisit = async () => {
    let alreadyCounted = false;
    try {
      alreadyCounted =
        window.sessionStorage.getItem(SESSION_STORAGE_KEY) === '1';
    } catch {
      // sessionStorage may be blocked in restricted contexts
    }

    if (alreadyCounted) {
      try {
        const snap = await getDoc(visitorRef);
        if (snap.exists()) {
          const data = snap.data();
          if (typeof data?.count === 'number' && Number.isFinite(data.count)) {
            sharedCount = data.count;
            notifySubscribers();
          }
        }
      } catch (error) {
        if (isPermissionDeniedError(error)) {
          try {
            handleFirestoreError(error, OperationType.GET, VISITOR_DOC_PATH);
          } catch {
            // Graceful fallback
          }
        }
      }
      return;
    }

    try {
      const nextValue = await runTransaction(db, async (tx) => {
        const snap = await tx.get(visitorRef);
        if (!snap.exists()) {
          tx.set(visitorRef, {
            count: 1,
            updatedAt: serverTimestamp(),
          });
          return 1;
        }
        const existingCount = snap.data()?.count;
        const nextCount =
          typeof existingCount === 'number' &&
          Number.isInteger(existingCount) &&
          existingCount >= 1
            ? existingCount + 1
            : 1;
        tx.update(visitorRef, {
          count: nextCount,
          updatedAt: serverTimestamp(),
        });
        return nextCount;
      });

      sharedCount = nextValue;
      notifySubscribers();

      try {
        window.sessionStorage.setItem(SESSION_STORAGE_KEY, '1');
      } catch {
        // ignore storage write failures
      }
    } catch (error) {
      if (isPermissionDeniedError(error)) {
        try {
          handleFirestoreError(error, OperationType.WRITE, VISITOR_DOC_PATH);
        } catch {
          // Graceful fallback
        }
      } else {
        // Fallback read so count still displays if write failed transiently
        try {
          const snap = await getDoc(visitorRef);
          if (snap.exists()) {
            const data = snap.data();
            if (typeof data?.count === 'number' && Number.isFinite(data.count)) {
              sharedCount = data.count;
              notifySubscribers();
            }
          }
        } catch {
          // ignore offline read errors
        }
      }
    }
  };

  void recordOrFetchVisit();
}

export default function VisitorCounter({
  className = '',
}: {
  className?: string;
}) {
  const [count, setCount] = useState<number | null>(() => sharedCount);

  useEffect(() => {
    const sync = () => {
      setCount(sharedCount);
    };
    subscribers.add(sync);
    listenerCount += 1;
    ensureSharedListener();
    Promise.resolve().then(sync);

    return () => {
      subscribers.delete(sync);
      listenerCount = Math.max(0, listenerCount - 1);
      if (listenerCount === 0 && unsubscribeFirestore) {
        cleanupTimer = setTimeout(() => {
          if (listenerCount === 0 && unsubscribeFirestore) {
            unsubscribeFirestore();
            unsubscribeFirestore = null;
          }
        }, 250);
      }
    };
  }, []);

  const formattedCount =
    count !== null ? count.toLocaleString('en-US') : '—';
  const label = count === 1 ? 'visitor' : 'visitors';

  return (
    <span
      className={`inline-flex items-center gap-1.5 font-mono tabular-nums text-xs text-slate-600 dark:text-slate-300 whitespace-nowrap ${className}`}
      aria-label={
        count !== null
          ? `${formattedCount} total app ${label}`
          : 'Loading visitor count'
      }
    >
      <Users
        className="w-3.5 h-3.5 text-amber-600 dark:text-amber-500 shrink-0"
        aria-hidden="true"
      />
      <span>
        {formattedCount} {label}
      </span>
    </span>
  );
}
