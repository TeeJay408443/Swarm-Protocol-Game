import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { cert, getApps, initializeApp, type ServiceAccount } from 'firebase-admin/app'
import { getAuth } from 'firebase-admin/auth'

interface FirebaseWebConfig {
  projectId: string
}

function getFirebaseProjectId(): string {
  const configPath = resolve(process.cwd(), 'firebase-applet-config.json')
  const config = JSON.parse(readFileSync(configPath, 'utf8')) as FirebaseWebConfig
  if (!config.projectId) {
    throw new Error('Firebase project ID is missing from firebase-applet-config.json.')
  }
  return config.projectId
}

function getServiceAccount(): ServiceAccount {
  const raw = process.env.FIREBASE_SERVICE_ACCOUNT_JSON
  if (!raw) {
    throw new Error('FIREBASE_SERVICE_ACCOUNT_JSON is not configured in Replit Secrets.')
  }

  let credentials: Record<string, unknown>
  try {
    credentials = JSON.parse(raw) as Record<string, unknown>
  } catch {
    throw new Error('FIREBASE_SERVICE_ACCOUNT_JSON must contain valid service-account JSON.')
  }

  const serviceProjectId = credentials.project_id ?? credentials.projectId
  if (serviceProjectId !== getFirebaseProjectId()) {
    throw new Error('The Firebase service account belongs to a different project.')
  }

  return credentials as ServiceAccount
}

export function getFirebaseAdminAuth() {
  const appName = 'swarm-clerk-firebase-bridge'
  const app =
    getApps().find((existingApp) => existingApp.name === appName) ??
    initializeApp(
      {
        credential: cert(getServiceAccount()),
        projectId: getFirebaseProjectId()
      },
      appName
    )

  return getAuth(app)
}
