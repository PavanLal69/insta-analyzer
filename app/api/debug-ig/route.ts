import { NextRequest, NextResponse } from 'next/server';

// DEBUG ONLY — delete this file before deploying to production
export async function GET(req: NextRequest) {
    const username = req.nextUrl.searchParams.get('u') ?? 'cristiano';
    const key = process.env.RAPIDAPI_KEY ?? '';
    const sessionId = process.env.INSTAGRAM_SESSION_ID ?? '';

    const results: Record<string, any> = {};

    // Check env
    results['env'] = {
        RAPIDAPI_KEY: key ? key.slice(0, 8) + '...' : 'NOT SET',
        INSTAGRAM_SESSION_ID: sessionId ? 'SET (' + sessionId.slice(0, 8) + '...)' : 'NOT SET',
    };

    // Test Instagram session (with CSRF token like the real app does)
    if (sessionId) {
        try {
            // Get CSRF token first
            const igHome = await fetch('https://www.instagram.com/', {
                headers: {
                    'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/122.0.0.0 Safari/537.36',
                    'Accept': 'text/html,application/xhtml+xml',
                },
            });
            const setCookie = igHome.headers.get('set-cookie') ?? '';
            const csrfMatch = setCookie.match(/csrftoken=([^;,\s]+)/);
            const csrf = csrfMatch?.[1] ?? 'missing';

            const igHeaders: Record<string, string> = {
                'x-ig-app-id': '936619743392459',
                'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/122.0.0.0 Safari/537.36',
                'Accept': '*/*',
                'Accept-Language': 'en-US,en;q=0.9',
                'Referer': 'https://www.instagram.com/',
                'Origin': 'https://www.instagram.com',
                'X-Requested-With': 'XMLHttpRequest',
                'Cookie': `sessionid=${sessionId}; csrftoken=${csrf}; ig_did=1; ig_nrcb=1`,
                'X-CSRFToken': csrf,
            };

            const r = await fetch(
                `https://www.instagram.com/api/v1/users/web_profile_info/?username=${encodeURIComponent(username)}`,
                { headers: igHeaders, signal: AbortSignal.timeout(10000) }
            );
            const body = await r.json().catch(() => null);
            results['IG Session (web_profile_info)'] = {
                status: r.status,
                username: body?.data?.user?.username,
                full_name: body?.data?.user?.full_name,
                followers: body?.data?.user?.edge_followed_by?.count,
                has_profile_pic: !!body?.data?.user?.profile_pic_url_hd,
                post_count: body?.data?.user?.edge_owner_to_timeline_media?.count,
                first_post_has_thumbnail: !!body?.data?.user?.edge_owner_to_timeline_media?.edges?.[0]?.node?.display_url,
                error: body?.message,
            };
        } catch (e: any) { results['IG Session (web_profile_info)'] = { error: e.message }; }
    }

    // Test RapidAPI POST /v1/posts
    if (key) {
        try {
            const r = await fetch('https://instagram120.p.rapidapi.com/v1/posts', {
                method: 'POST',
                headers: { 'x-rapidapi-key': key, 'x-rapidapi-host': 'instagram120.p.rapidapi.com', 'Content-Type': 'application/json' },
                body: JSON.stringify({ username_or_id_or_url: username }),
                signal: AbortSignal.timeout(10000),
            });
            const json = await r.json().catch(() => null);
            const items = json?.results?.items ?? json?.data?.items ?? json?.items ?? [];
            results['RapidAPI POST /v1/posts'] = {
                status: r.status,
                topLevelKeys: json ? Object.keys(json) : [],
                itemCount: items.length,
                firstItemKeys: items[0] ? Object.keys(items[0]) : [],
                message: json?.message,
            };
        } catch (e: any) { results['RapidAPI POST /v1/posts'] = { error: e.message }; }
    }

    return NextResponse.json(results, { status: 200 });
}
