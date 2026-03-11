import { NextRequest, NextResponse } from 'next/server';
import { generateMockProfile, generateMockPosts } from '@/server/lib/mock-instagram';
import { calculateProfileScore, auditProfile } from '@/server/lib/analytics';
import { fetchRealProfile, fetchRealPosts, fetchViaBasicDisplayAPI, fetchViaInstagrapi } from '@/server/lib/instagram-real';

// Simple in-process rate limiter: max 5 requests per 30s per IP
const ipHits = new Map<string, number[]>();
function isRateLimited(ip: string): boolean {
    const now = Date.now();
    const hits = (ipHits.get(ip) ?? []).filter(t => now - t < 30_000);
    if (hits.length >= 5) return true;
    hits.push(now);
    ipHits.set(ip, hits);
    return false;
}

/** Convert instagrapi profile + posts into the MockProfile shape the dashboard expects */
function normaliseInstagrapiProfile(profileData: any, posts: any[]) {
    const followers     = profileData.follower_count ?? 0;
    const totalLikes    = posts.reduce((s: number, p: any) => s + (p.like_count ?? 0), 0);
    const totalComments = posts.reduce((s: number, p: any) => s + (p.comment_count ?? 0), 0);
    const count         = posts.length || 1;
    const avgLikes      = Math.round(totalLikes / count);
    const avgComments   = Math.round(totalComments / count);
    const engagementRate = followers > 0 ? ((avgLikes + avgComments) / followers) * 100 : 0;

    return {
        username:        profileData.username ?? '',
        fullName:        profileData.full_name ?? profileData.username ?? '',
        profilePicUrl:   profileData.profile_pic_url_hd || profileData.profile_pic_url
                             ? `/api/image-proxy?url=${encodeURIComponent(profileData.profile_pic_url_hd || profileData.profile_pic_url)}`
                             : `https://api.dicebear.com/7.x/avataaars/svg?seed=${profileData.username}`,
        biography:       profileData.biography ?? '',
        is_verified:     profileData.is_verified ?? false,
        followers,
        following:       profileData.following_count ?? 0,
        posts:           profileData.media_count ?? 0,
        accountAgeDays:  1095,
        engagementRate:  Math.round(engagementRate * 100) / 100,
        avgLikes,
        avgComments,
        growthRate:      1.2,
        postingFrequency: 1.0,
        isPartial:       false,
        demographics: {
            labels: ['18-24', '25-34', '35-44', '45-54', '55+'],
            values: [32, 28, 20, 12, 8],
        },
        activeHours: [9, 10, 11, 12, 17, 18, 19, 20, 21],
    };
}

/** Convert a raw instagrapi post object into the dashboard's Post shape */
function normaliseInstagrapiPost(p: any, index: number) {
    const thumb = p.thumbnail_url
        ? `/api/image-proxy?url=${encodeURIComponent(p.thumbnail_url)}`
        : '';
    const type =
        p.media_type === 'video' || p.product_type === 'reels' ? 'reel'
        : p.media_type === 'carousel' ? 'carousel'
        : 'image';
    const likes = p.like_count ?? 0;
    const comments = p.comment_count ?? 0;
    const followers = p._followers ?? 1;  // injected by caller
    const engagementRate = followers > 0 ? ((likes + comments) / followers) * 100 : 0;
    const hashtagCount = (p.caption?.match(/#\w+/g)?.length ?? 0);
    return {
        id: p.id ?? `post_${index}`,
        type,
        timestamp: p.taken_at ?? new Date().toISOString(),
        url: p.permalink ?? `https://www.instagram.com/p/${p.shortcode}/`,
        thumbnail: thumb,
        likes,
        comments,
        shares: 0,
        saves: 0,
        reach: Math.round(followers * 0.08),
        engagementRate: Math.round(engagementRate * 10) / 10,
        viralScore: Math.min(Math.round((engagementRate / 3) + hashtagCount * 0.3 + 3), 10),
        score: Math.min(Math.round((engagementRate / 2) + hashtagCount * 0.2 + 4), 10),
        aiInsights: {
            captionEffectiveness: Math.min((p.caption?.length ?? 0) / 30, 10),
            hookQuality: 5,
            hashtagPerformance: Math.min(hashtagCount / 3, 10),
            visualQuality: 7,
            suggestions: {
                caption: 'Add a story arc: hook → conflict → resolution.',
                hook: 'Open with a surprising stat or bold claim.',
                cta: "Ask followers to 'Save for later'.",
                hashtags: ['#growth', '#instagram', '#viral', '#contentcreator'],
            },
        },
    };
}

export async function POST(req: NextRequest) {
    const ip = req.headers.get('x-forwarded-for') ?? req.headers.get('x-real-ip') ?? 'local';
    if (isRateLimited(ip)) {
        return NextResponse.json({ error: 'Too many requests. Please wait 30 seconds.' }, { status: 429 });
    }
    const { username } = await req.json();
    if (!username) return NextResponse.json({ error: 'Username is required' }, { status: 400 });

    // ── 1. instagrapi Python service (best: real likes, comments, thumbnails) ─
    try {
        const ig = await fetchViaInstagrapi(username);
        if (ig) {
            const { profile: rawProfile, posts: rawPosts } = ig;
            const profile = normaliseInstagrapiProfile(rawProfile, rawPosts);
            const finalPosts = rawPosts.map((p, i) => normaliseInstagrapiPost(
                { ...p, _followers: rawProfile.follower_count },
                i
            ));
            const score = calculateProfileScore(profile as any, finalPosts);
            const audit = auditProfile(profile as any);
            return NextResponse.json({
                username, profile, posts: finalPosts, score, audit,
                isReal: true, isPartial: false, source: 'instagrapi',
            });
        }
    } catch (e: any) {
        console.warn('[analyze] instagrapi failed:', e?.message);
    }

    // ── 2. Instagram Basic Display API (official OAuth — real posts + reels) ──
    const bdaToken    = req.cookies.get('ig_access_token')?.value ?? '';
    const bdaUsername = req.cookies.get('ig_username')?.value ?? '';
    if (bdaToken && bdaUsername.toLowerCase() === username.toLowerCase()) {
        try {
            const bda = await fetchViaBasicDisplayAPI(bdaToken, username);
            if (bda) {
                const ogProfile = await fetchRealProfile(username).catch(() => null);
                const merged = {
                    ...bda.profile,
                    full_name:       ogProfile?.fullName       ?? bda.profile.full_name,
                    profile_pic_url: ogProfile?.profilePicUrl  ?? '',
                    follower_count:  ogProfile?.followers       ?? 0,
                    following_count: ogProfile?.following       ?? 0,
                    media_count:     ogProfile?.posts           ?? bda.profile.media_count,
                    biography:       ogProfile?.biography       ?? '',
                    isPartial: false,
                };
                const posts = await fetchRealPosts(username, 12).catch(() => []);
                const finalPosts = posts.length > 0 ? posts : bda.posts.slice(0, 12).map((p: any, i: number) => ({
                    id: p.id,
                    type: p.media_type === 'VIDEO' ? 'reel' : p.media_type === 'CAROUSEL_ALBUM' ? 'carousel' : 'image',
                    timestamp: p.timestamp,
                    url: p.permalink ?? `https://www.instagram.com/p/${p.shortcode}/`,
                    thumbnail: `/api/image-proxy?url=${encodeURIComponent(
                        p.media_type === 'VIDEO' ? (p.thumbnail_url ?? '') : (p.media_url ?? '')
                    )}`,
                    likes: 0, comments: 0, shares: 0, saves: 0,
                    reach: 0, engagementRate: 0, viralScore: 5, score: 5,
                    aiInsights: {
                        captionEffectiveness: Math.min((p.caption?.length ?? 0) / 30, 10),
                        hookQuality: 5, hashtagPerformance: (p.caption?.match(/#\w+/g)?.length ?? 0) / 3,
                        visualQuality: 7,
                        suggestions: {
                            caption: 'Add a story arc: hook → conflict → resolution.',
                            hook: 'Open with a surprising stat or bold claim.',
                            cta: "Ask followers to 'Save for later'.",
                            hashtags: ['#growth', '#instagram', '#viral', '#contentcreator'],
                        },
                    },
                }));
                const score = calculateProfileScore(merged as any, finalPosts);
                const audit = auditProfile(merged as any);
                return NextResponse.json({ username, profile: merged, posts: finalPosts, score, audit, isReal: true, isPartial: false, source: 'basic_display_api' });
            }
        } catch (e: any) {
            console.warn('[analyze] Basic Display API failed:', e?.message);
        }
    }

    // ── 3. OG meta + session fallback ─────────────────────────────────────────
    try {
        const [profile, posts] = await Promise.all([
            fetchRealProfile(username),
            fetchRealPosts(username, 12),
        ]);
        const score = calculateProfileScore(profile, posts);
        const audit = auditProfile(profile);
        const isPartial = !!(profile as any).isPartial;
        return NextResponse.json({
            username, profile, posts, score, audit,
            isReal: true,
            isPartial,
        });
    } catch (e: any) {
        console.warn('[analyze] Real data failed:', e?.message);
        const profile = generateMockProfile(username);
        const posts = generateMockPosts(username);
        const score = calculateProfileScore(profile, posts);
        const audit = auditProfile(profile);
        return NextResponse.json({
            username, profile, posts, score, audit,
            isReal: false,
            mockWarning: 'Live Instagram data unavailable — connect your Instagram in Settings for real analytics.',
        });
    }
}
