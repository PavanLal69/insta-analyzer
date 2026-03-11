import { NextRequest, NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import { writeFileSync, readFileSync, existsSync } from 'fs';
import { join } from 'path';

// ── GET: return current connection status ─────────────────────────────────────
export async function GET() {
    // Check OAuth cookie first (preferred method)
    const cookieStore = await cookies();
    const oauthToken = cookieStore.get('ig_access_token')?.value ?? '';
    const oauthUser  = cookieStore.get('ig_username')?.value ?? '';
    if (oauthToken) {
        return NextResponse.json({ connected: true, igUsername: oauthUser, method: 'oauth' });
    }

    // Fall back to session ID check
    const sessionId = process.env.INSTAGRAM_SESSION_ID ?? '';
    if (!sessionId) {
        return NextResponse.json({ connected: false });
    }
    // Quick validation: try to fetch a lightweight endpoint
    try {
        const res = await fetch(
            'https://www.instagram.com/api/v1/users/web_profile_info/?username=instagram',
            {
                headers: {
                    'x-ig-app-id': '936619743392459',
                    'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/122.0.0.0 Safari/537.36',
                    'Cookie': `sessionid=${sessionId}; csrftoken=missing; ig_did=1`,
                    'Accept': '*/*',
                },
            }
        );
        return NextResponse.json({ connected: res.ok, status: res.status, method: 'session' });
    } catch {
        return NextResponse.json({ connected: false });
    }
}

// ── POST: save a new session ID to .env.local and reload env ─────────────────
export async function POST(req: NextRequest) {
    const { sessionId } = await req.json();
    if (!sessionId || typeof sessionId !== 'string') {
        return NextResponse.json({ error: 'sessionId is required' }, { status: 400 });
    }
    // Strip whitespace that users often accidentally copy
    const cleanId = sessionId.trim();

    // Validate the session before saving
    let valid = false;
    let igUsername = '';
    try {
        const res = await fetch(
            'https://www.instagram.com/api/v1/accounts/current_user/?edit=true',
            {
                headers: {
                    'x-ig-app-id': '936619743392459',
                    'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/122.0.0.0 Safari/537.36',
                    'Cookie': `sessionid=${cleanId}; csrftoken=missing; ig_did=1`,
                    'Accept': '*/*',
                },
            }
        );
        if (res.ok) {
            const json = await res.json();
            igUsername = json?.user?.username ?? '';
            valid = true;
        }
    } catch { /* ignore */ }

    // Also try the profile endpoint as a secondary validation check
    if (!valid) {
        try {
            const res = await fetch(
                'https://www.instagram.com/api/v1/users/web_profile_info/?username=instagram',
                {
                    headers: {
                        'x-ig-app-id': '936619743392459',
                        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/122.0.0.0 Safari/537.36',
                        'Cookie': `sessionid=${cleanId}; csrftoken=missing; ig_did=1`,
                        'Accept': '*/*',
                    },
                }
            );
            valid = res.ok;
        } catch { /* ignore */ }
    }

    if (!valid) {
        return NextResponse.json({
            error: 'Session ID is invalid or expired. Please copy a fresh sessionid from your browser.',
        }, { status: 400 });
    }

    // Write to .env.local (persists across server restarts)
    const envPath = join(process.cwd(), '.env.local');
    let envContent = existsSync(envPath) ? readFileSync(envPath, 'utf-8') : '';

    if (envContent.includes('INSTAGRAM_SESSION_ID=')) {
        envContent = envContent.replace(/INSTAGRAM_SESSION_ID=.*/g, `INSTAGRAM_SESSION_ID=${cleanId}`);
    } else {
        envContent = envContent.trimEnd() + `\nINSTAGRAM_SESSION_ID=${cleanId}\n`;
    }
    writeFileSync(envPath, envContent, 'utf-8');

    // Update the running process env immediately (no restart needed for this session)
    process.env.INSTAGRAM_SESSION_ID = cleanId;

    return NextResponse.json({ success: true, igUsername, message: 'Instagram connected successfully!' });
}

// ── DELETE: disconnect (remove session ID and OAuth cookies) ─────────────────
export async function DELETE() {
    process.env.INSTAGRAM_SESSION_ID = '';
    const envPath = join(process.cwd(), '.env.local');
    if (existsSync(envPath)) {
        const content = readFileSync(envPath, 'utf-8');
        const updated = content.replace(/INSTAGRAM_SESSION_ID=.*/g, 'INSTAGRAM_SESSION_ID=');
        writeFileSync(envPath, updated, 'utf-8');
    }
    // Clear OAuth cookies
    const res = NextResponse.json({ success: true });
    res.cookies.set('ig_access_token', '', { maxAge: 0, path: '/' });
    res.cookies.set('ig_user_id',      '', { maxAge: 0, path: '/' });
    res.cookies.set('ig_username',     '', { maxAge: 0, path: '/' });
    return res;
}
