import { NextRequest, NextResponse } from 'next/server';

// Allowed CDN hostnames to prevent SSRF abuse
const ALLOWED_HOSTS = [
    'cdninstagram.com',
    'fbcdn.net',
    'instagram.com',
    'scontent.cdninstagram.com',
];

function isAllowedUrl(url: string): boolean {
    try {
        const parsed = new URL(url);
        if (parsed.protocol !== 'https:') return false;
        return ALLOWED_HOSTS.some(h => parsed.hostname.endsWith(h));
    } catch {
        return false;
    }
}

export async function GET(req: NextRequest) {
    const url = req.nextUrl.searchParams.get('url');
    if (!url) return NextResponse.json({ error: 'Missing url param' }, { status: 400 });

    const decoded = decodeURIComponent(url);
    if (!isAllowedUrl(decoded)) {
        return NextResponse.json({ error: 'URL not allowed' }, { status: 403 });
    }

    try {
        const res = await fetch(decoded, {
            headers: {
                'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/122.0.0.0 Safari/537.36',
                'Referer': 'https://www.instagram.com/',
                'Accept': 'image/avif,image/webp,image/apng,image/*,*/*;q=0.8',
            },
        });

        if (!res.ok) return NextResponse.json({ error: 'Failed to fetch image' }, { status: 502 });

        const contentType = res.headers.get('content-type') ?? 'image/jpeg';
        const buffer = await res.arrayBuffer();

        return new NextResponse(buffer, {
            status: 200,
            headers: {
                'Content-Type': contentType,
                'Cache-Control': 'public, max-age=86400, stale-while-revalidate=3600',
                'Access-Control-Allow-Origin': '*',
            },
        });
    } catch (e) {
        return NextResponse.json({ error: 'Proxy error' }, { status: 502 });
    }
}
