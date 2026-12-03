import { createServer as createHttpServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import express from 'express';
import { clerkClient, clerkMiddleware, getAuth } from '@clerk/express';
import { publishableKeyFromHost } from '@clerk/shared/keys';
import { getFirebaseAdminAuth } from './services/firebaseAdmin.js';
import { CLERK_PROXY_PATH, clerkProxyMiddleware, getClerkProxyHost } from './middlewares/clerkProxyMiddleware.js';
const app = express();
const projectRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const distDirectory = path.join(projectRoot, 'dist');
const appName = 'Swarm Protocol';
app.set('trust proxy', true);
// The proxy must run before body parsing so Clerk requests are streamed unchanged.
app.use(CLERK_PROXY_PATH, clerkProxyMiddleware());
app.use(clerkMiddleware((req) => ({
    publishableKey: publishableKeyFromHost(getClerkProxyHost(req) ?? '', process.env.CLERK_PUBLISHABLE_KEY)
})));
app.use(express.json({ limit: '16kb' }));
app.get('/api/health', (_req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    res.json({ ok: true });
});
app.post('/api/auth/firebase-token', async (req, res) => {
    const requestOrigin = req.get('origin');
    const requestHost = getClerkProxyHost(req);
    let originHost = '';
    try {
        originHost = requestOrigin ? new URL(requestOrigin).host : '';
    }
    catch {
        // The origin check below rejects malformed or missing origins.
    }
    if (!requestHost || originHost.toLowerCase() !== requestHost.toLowerCase()) {
        res.status(403).json({ error: 'Cloud account linking must come from this app.' });
        return;
    }
    const { userId } = getAuth(req);
    if (!userId) {
        res.status(401).json({ error: 'Sign in with Clerk before starting cloud sync.' });
        return;
    }
    try {
        const clerkUser = await clerkClient.users.getUser(userId);
        const primaryEmail = clerkUser.primaryEmailAddress;
        if (!primaryEmail || primaryEmail.verification?.status !== 'verified') {
            res.status(403).json({ error: 'Verify your email address before syncing cloud progress.' });
            return;
        }
        const email = primaryEmail.emailAddress.trim().toLowerCase();
        const adminAuth = getFirebaseAdminAuth();
        let firebaseUser;
        try {
            firebaseUser = await adminAuth.getUserByEmail(email);
        }
        catch (error) {
            const code = typeof error === 'object' && error !== null && 'code' in error
                ? String(error.code)
                : '';
            if (code !== 'auth/user-not-found')
                throw error;
            try {
                firebaseUser = await adminAuth.createUser({
                    email,
                    emailVerified: true,
                    displayName: clerkUser.fullName?.slice(0, 128) || email.split('@')[0]
                });
            }
            catch (createError) {
                const createCode = typeof createError === 'object' && createError !== null && 'code' in createError
                    ? String(createError.code)
                    : '';
                if (createCode !== 'auth/email-already-exists')
                    throw createError;
                firebaseUser = await adminAuth.getUserByEmail(email);
            }
        }
        if (firebaseUser.disabled) {
            res.status(403).json({ error: 'This account is disabled. Contact the game administrator.' });
            return;
        }
        if (!firebaseUser.emailVerified) {
            firebaseUser = await adminAuth.updateUser(firebaseUser.uid, { emailVerified: true });
        }
        const firebaseCustomToken = await adminAuth.createCustomToken(firebaseUser.uid, {
            authSource: 'clerk'
        });
        res.setHeader('Cache-Control', 'no-store');
        res.json({ firebaseCustomToken });
    }
    catch (error) {
        const code = typeof error === 'object' && error !== null && 'code' in error
            ? String(error.code)
            : 'unknown';
        console.error('Firebase identity bridge failed:', code);
        res.status(500).json({
            error: 'Cloud sync could not connect to Firebase. Check the server Firebase Auth permissions.'
        });
    }
});
app.use('/api', (_req, res) => {
    res.status(404).json({ error: 'API route not found.' });
});
async function attachFrontend() {
    if (process.env.NODE_ENV === 'production') {
        app.use(express.static(distDirectory, { index: false }));
        app.use((req, res, next) => {
            if (req.method !== 'GET') {
                next();
                return;
            }
            res.sendFile(path.join(distDirectory, 'index.html'), (error) => {
                if (error)
                    next(error);
            });
        });
        return;
    }
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
        server: { middlewareMode: true },
        appType: 'custom'
    });
    app.use(vite.middlewares);
    app.use(async (req, res, next) => {
        if (req.method !== 'GET' || req.path.startsWith('/api/')) {
            next();
            return;
        }
        try {
            const template = await readFile(path.join(projectRoot, 'index.html'), 'utf8');
            const html = await vite.transformIndexHtml(req.originalUrl, template);
            res.status(200).type('html').send(html);
        }
        catch (error) {
            vite.ssrFixStacktrace(error);
            next(error);
        }
    });
}
async function start() {
    await attachFrontend();
    const port = Number(process.env.PORT) || 5000;
    const server = createHttpServer(app);
    server.listen(port, '0.0.0.0', () => {
        console.log(`${appName} listening on port ${port}`);
    });
}
void start().catch((error) => {
    console.error('Application startup failed:', error instanceof Error ? error.message : 'unknown error');
    process.exitCode = 1;
});
