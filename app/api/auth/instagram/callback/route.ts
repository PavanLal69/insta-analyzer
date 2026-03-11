import { NextRequest, NextResponse } from 'next/server';
import * as https from 'https';

// Helper: POST with form data using native https (avoids undici TLS issues)
function httpsPost(url: string, body: string): Promise<string> {
    return new Promise((resolve, reject) => {
        const parsed = new URL(url);
        const req = https.request({
            hostname: parsed.hostname,
            path: parsed.pathname + parsed.search,
            port: 443,
            method: 'POST',
            headers: {
                'Content-Type': 'application/x-www-form-urlencoded',
                'Content-Length': Buffer.byteLength(body),
            },
        }, (res) => {
            let data = '';
            res.setEncoding('utf8');
            res.on('data', c => data += c);
            res.on('end', () => resolve(data));
        });
        req.setTimeout(15000, () => { req.destroy(); reject(new Error('timeout')); });
        req.on('error', reject);
        req.write(body);
        req.end();
    });
}

function httpsGet(url: string, headers: Record<string, string>): Promise<string> {
    return new Promise((resolve, reject) => {
        const parsed = new URL(url);
        const req = https.request({
            hostname: parsed.hostname,
            path: parsed.pathname + parsed.search,
            port: 443,
            method: 'GET',
            headers,
        }, (res) => {
            if (res.statusCode && res.statusCode >= 300 && res.statusCode < 400 && res.headers.location) {
                resolve(httpsGet(res.headers.location, headers));
                res.resume();
                return;
            }
            let data = '';
            res.setEncoding('utf8');
            res.on('data', c => data += c);
            res.on('end', () => resolve(data));
        });
        req.setTimeout(15000, () => { req.destroy(); reject(new Error('timeout')); });
        req.on('error', reject);
        req.end();
    });
}

// GET /api/auth/instagram/callback?code=...
// Instagram redirects here after user approves the app.
// This exchanges the code → short-lived token → long-lived token, then stores it in a cookie.
export async function GET(req: NextRequest) {
    const { searchParams } = new URL(req.url);
    const code  = searchParams.get('code');
    const error = searchParams.get('error_description') ?? searchParams.get('error');

    const redirectBase = process.env.INSTAGRAM_REDIRECT_URI
        ?? 'http://localhost:3000/api/auth/instagram/callback';
    const appBase = redirectBase.split('/api/')[0]; // e.g. http://localhost:3000

    if (error || !code) {
        return NextResponse.redirect(`${appBase}/dashboard/settings?oauth_error=${encodeURIComponent(error ?? 'cancelled')}`);
    }

    const appId     = process.env.INSTAGRAM_APP_ID ?? '';
    const appSecret = process.env.INSTAGRAM_APP_SECRET ?? '';

    if (!appId || !appSecret) {
        return NextResponse.redirect(`${appBase}/dashboard/settings?oauth_error=missing_credentials`);
    }

    try {
        // ── Step 1: Exchange code → short-lived access token ──────────────────
        const tokenBody = new URLSearchParams({
            client_id:     appId,
            client_secret: appSecret,
            grant_type:    'authorization_code',
            redirect_uri:  redirectBase,
            code,
        }).toString();

        const tokenRaw = await httpsPost('https://api.instagram.com/oauth/access_token', tokenBody);
        const tokenJson = JSON.parse(tokenRaw);

        if (tokenJson.error_type || !tokenJson.access_token) {
            console.error('[IG OAuth] Token exchange failed:', tokenRaw);
            return NextResponse.redirect(`${appBase}/dashboard/settings?oauth_error=${encodeURIComponent(tokenJson.error_message ?? 'token_exchange_failed')}`);
        }

        const shortToken = tokenJson.access_token as string;
        const igUserId   = tokenJson.user_id as string;

        // ── Step 2: Exchange short-lived → long-lived token (valid 60 days) ───
        const longRaw = await httpsGet(
            `https://graph.instagram.com/access_token?grant_type=ig_exchange_token&client_secret=${appSecret}&access_token=${shortToken}`,
            { 'Accept': 'application/json' }
        );
        const longJson = JSON.parse(longRaw);
        const accessToken = (longJson.access_token ?? shortToken) as string;
        const expiresIn   = (longJson.expires_in ?? 5183944) as number; // ~60 days in seconds

        // ── Step 3: Fetch username from Basic Display API ─────────────────────
        let igUsername = '';
        try {
            const meRaw = await httpsGet(
                `https://graph.instagram.com/me?fields=id,username&access_token=${accessToken}`,
                { 'Accept': 'application/json' }
            );
            igUsername = JSON.parse(meRaw)?.username ?? '';
        } catch { /* non-fatal */ }

        // ── Step 4: Store token in an HttpOnly cookie ─────────────────────────
        const cookieMaxAge = expiresIn; // seconds
        const res = NextResponse.redirect(`${appBase}/dashboard/settings?oauth_success=1&ig_user=${encodeURIComponent(igUsername)}`);
        res.cookies.set('ig_access_token', accessToken, {
            httpOnly: true,
            secure: false, // set to true in production with HTTPS
            sameSite: 'lax',
            path: '/',
            maxAge: cookieMaxAge,
        });
        res.cookies.set('ig_user_id', igUserId, {
            httpOnly: true,
            secure: false,
            sameSite: 'lax',
            path: '/',
            maxAge: cookieMaxAge,
        });
        res.cookies.set('ig_username', igUsername, {
            httpOnly: false, // readable by JS for display purposes
            secure: false,
            sameSite: 'lax',
            path: '/',
            maxAge: cookieMaxAge,
        });

        console.log(`[IG OAuth] Connected @${igUsername} (user_id=${igUserId}), token expires in ${Math.floor(expiresIn / 86400)} days`);
        return res;

    } catch (e: any) {
        console.error('[IG OAuth] Callback error:', e?.message ?? e);
        return NextResponse.redirect(`${appBase}/dashboard/settings?oauth_error=${encodeURIComponent(e?.message ?? 'unknown_error')}`);
    }
}
