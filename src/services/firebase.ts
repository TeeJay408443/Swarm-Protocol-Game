/**
 * Firebase Initialization, Connection Verification & Structured Error Handling
 */

import { initializeApp, getApps, getApp, type FirebaseApp } from 'firebase/app'
import { getAuth, GoogleAuthProvider, type Auth } from 'firebase/auth'
import {
  initializeFirestore,
  getFirestore,
  doc,
  getDocFromServer,
  type Firestore
} from 'firebase/firestore'
import firebaseConfig from '../../firebase-applet-config.json'

export const OperationType = {
  CREATE: 'create',
  UPDATE: 'update',
  DELETE: 'delete',
  LIST: 'list',
  GET: 'get',
  WRITE: 'write'
} as const

export type OperationType = (typeof OperationType)[keyof typeof OperationType]

export interface FirestoreErrorInfo {
  error: string
  operationType: OperationType
  path: string | null
  authInfo: {
    userId?: string | null
    email?: string | null
    emailVerified?: boolean | null
    isAnonymous?: boolean | null
    tenantId?: string | null
    providerInfo?: {
      providerId?: string | null
      email?: string | null
    }[]
  }
}

export const isBrowserEnvironment = typeof window !== 'undefined'

let app: FirebaseApp
if (getApps().length > 0) {
  app = getApp()
} else {
  app = initializeApp(firebaseConfig)
}

// CRITICAL: Pass firebaseConfig.firestoreDatabaseId to connect to the provisioned named database
let db: Firestore
try {
  db = isBrowserEnvironment
    ? initializeFirestore(app, { experimentalAutoDetectLongPolling: true }, firebaseConfig.firestoreDatabaseId)
    : getFirestore(app, firebaseConfig.firestoreDatabaseId)
} catch {
  db = getFirestore(app, firebaseConfig.firestoreDatabaseId)
}

const auth: Auth = getAuth(app)
const googleProvider = new GoogleAuthProvider()
googleProvider.setCustomParameters({ prompt: 'select_account' })

export { app, db, auth, googleProvider, firebaseConfig }

let connectionTested = false

export async function testConnection(): Promise<void> {
  if (!isBrowserEnvironment || connectionTested) return
  connectionTested = true
  try {
    await getDocFromServer(doc(db, 'test', 'connection'))
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.error('Please check your Firebase configuration: client is offline.')
    }
  }
}

export function isPermissionDeniedError(error: unknown): boolean {
  if (!error) return false
  const msg = error instanceof Error ? error.message : String(error)
  const code = typeof error === 'object' && error !== null && 'code' in error ? String((error as { code: unknown }).code) : ''
  return code === 'permission-denied' || /Missing or insufficient permissions|PERMISSION_DENIED/i.test(msg)
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null
): never {
  const currentUser = auth?.currentUser ?? null
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: currentUser?.uid ?? null,
      email: currentUser?.email ?? null,
      emailVerified: currentUser?.emailVerified ?? null,
      isAnonymous: currentUser?.isAnonymous ?? null,
      tenantId: currentUser?.tenantId ?? null,
      providerInfo:
        currentUser?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: provider.email
        })) || []
    },
    operationType,
    path
  }
  console.error('Firestore Error: ', JSON.stringify(errInfo))
  throw new Error(JSON.stringify(errInfo))
}

if (isBrowserEnvironment) {
  void testConnection()
}
