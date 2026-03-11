import { NextResponse } from 'next/server';

// GET /api/auth/instagram/oauth  →  redirect user to Instagram login page
export async function GET() {
    const appId     = process.env.INSTAGRAM_APP_ID ?? '';
    const redirectUri = process.env.INSTAGRAM_REDIRECT_URI
        ?? 'http://localhost:3000/api/auth/instagram/callback';

    if (!appId) {
        return NextResponse.json(
            { error: 'INSTAGRAM_APP_ID is not set in .env. See Settings → Connect Instagram for setup instructions.' },
            { status: 503 }
        );
    }

    const url = new URL('https://api.instagram.com/oauth/authorize');
    url.searchParams.set('client_id', appId);
    url.searchParams.set('redirect_uri', redirectUri);
    url.searchParams.set('scope', 'user_profile,user_media');
    url.searchParams.set('response_type', 'code');

    return NextResponse.redirect(url.toString());
}
