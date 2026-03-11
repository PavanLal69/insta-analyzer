import { NextRequest, NextResponse } from 'next/server';
import { generateHashtags } from '@/server/lib/ai-prompts';

const INSTAGRAPI = process.env.INSTAGRAPI_URL ?? 'http://localhost:8000';

function difficulty(avgLikes: number) {
    if (avgLikes > 500000) return 'Very High';
    if (avgLikes > 100000) return 'High';
    if (avgLikes > 20000) return 'Medium';
    return 'Low';
}

function reach(avgLikes: number) {
    if (avgLikes > 1000000) return '10M+';
    if (avgLikes > 100000) return `${Math.round(avgLikes / 1000)}k`;
    if (avgLikes > 1000) return `${Math.round(avgLikes / 100) / 10}k`;
    return `${avgLikes}`;
}

export async function GET(req: NextRequest) {
    const username = req.nextUrl.searchParams.get('u');
    const niche = req.nextUrl.searchParams.get('niche') || 'lifestyle';

    if (username) {
        try {
            // Extract hashtags directly from instagrapi real posts
            const res = await fetch(
                `${INSTAGRAPI}/posts/${encodeURIComponent(username)}?limit=20`,
                { signal: AbortSignal.timeout(25000) }
            );
            if (res.ok) {
                const d: unknown = await res.json();
                const posts: Array<{ caption?: string; like_count?: number }> =
                    (d && typeof d === 'object' && 'posts' in d && Array.isArray((d as { posts: unknown[] }).posts))
                        ? (d as { posts: Array<{ caption?: string; like_count?: number }> }).posts
                        : [];

                const counts: Record<string, number> = {};
                const likesMap: Record<string, number> = {};
                for (const p of posts) {
                    const tags = (p.caption ?? '').match(/#\w+/g) ?? [];
                    const likes = p.like_count ?? 0;
                    for (const tag of tags) {
                        counts[tag] = (counts[tag] ?? 0) + 1;
                        likesMap[tag] = (likesMap[tag] ?? 0) + likes;
                    }
                }

                const hashtags = Object.entries(counts)
                    .sort((a, b) => b[1] - a[1])
                    .slice(0, 25)
                    .map(([tag, count]) => {
                        const avg = Math.round((likesMap[tag] ?? 0) / count);
                        return {
                            tag,
                            count,
                            avgLikes: avg,
                            difficulty: difficulty(avg),
                            reach: reach(avg),
                            isReal: true,
                        };
                    });

                if (hashtags.length > 0) return NextResponse.json(hashtags);
            }
        } catch (e) {
            console.warn('[hashtags] instagrapi fetch failed:', e);
        }
    }

    // Fall back to AI-generated hashtags for the given niche
    return NextResponse.json(generateHashtags(niche).map(h => ({ ...h, isReal: false })));
}
