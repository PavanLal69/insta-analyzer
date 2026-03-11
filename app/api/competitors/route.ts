import { NextRequest, NextResponse } from 'next/server';

const INSTAGRAPI = process.env.INSTAGRAPI_URL ?? 'http://localhost:8000';

export async function POST(req: NextRequest) {
    const body = await req.json().catch(() => ({}));
    const username: string = body.username ?? body.usernames?.[0] ?? '';
    if (!username) return NextResponse.json({ error: 'username is required' }, { status: 400 });

    // Fetch main profile and competitors from the Python instagrapi server in parallel
    let mainProfileRaw: Record<string, unknown> | null = null;
    let competitorData: Record<string, unknown> | null = null;

    try {
        const [profileRes, compRes] = await Promise.all([
            fetch(`${INSTAGRAPI}/profile/${encodeURIComponent(username)}`, { signal: AbortSignal.timeout(20000) }),
            fetch(`${INSTAGRAPI}/competitors/${encodeURIComponent(username)}`, { signal: AbortSignal.timeout(120000) }),
        ]);
        if (profileRes.ok) mainProfileRaw = await profileRes.json();
        if (compRes.ok) competitorData = await compRes.json();
    } catch (e: unknown) {
        console.warn('[competitors] instagrapi fetch failed:', e instanceof Error ? e.message : e);
    }

    if (!mainProfileRaw) {
        return NextResponse.json(
            { error: 'Could not fetch profile. Make sure the Python server is running.' },
            { status: 503 }
        );
    }

    const followers = typeof mainProfileRaw.follower_count === 'number' ? mainProfileRaw.follower_count : 0;
    const mainProfile = {
        username: mainProfileRaw.username,
        fullName: mainProfileRaw.full_name,
        followers,
        following: mainProfileRaw.following_count ?? 0,
        engagementRate: 0,
        avgLikes: 0,
        growthRate: 0,
        profilePicUrl: mainProfileRaw.profile_pic_url ?? '',
    };

    const rawCompetitors = Array.isArray((competitorData as any)?.competitors)
        ? (competitorData as any).competitors
        : [];

    const competitors = rawCompetitors.map((c: Record<string, unknown>) => ({
        username: c.username,
        fullName: c.full_name,
        followers: c.follower_count ?? 0,
        engagementRate: 0,
        avgLikes: 0,
        growthRate: 0,
        profilePicUrl: c.profile_pic_url ?? '',
        mediaCount: c.media_count ?? 0,
        isVerified: c.is_verified ?? false,
    }));

    return NextResponse.json({
        mainProfile,
        competitors,
        minFollowers: (competitorData as any)?.min_followers ?? 0,
        maxFollowers: (competitorData as any)?.max_followers ?? 0,
    });
}
