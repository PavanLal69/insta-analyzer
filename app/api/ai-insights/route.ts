import { NextRequest, NextResponse } from 'next/server';
import OpenAI from 'openai';

// In-memory cache per username (TTL: 1 hour)
const cache = new Map<string, { data: unknown; expires: number }>();

function getCached(username: string) {
    const entry = cache.get(username);
    if (!entry) return null;
    if (Date.now() > entry.expires) { cache.delete(username); return null; }
    return entry.data;
}

function setCached(username: string, data: unknown) {
    cache.set(username, { data, expires: Date.now() + 60 * 60 * 1000 });
}

export async function POST(req: NextRequest) {
    const body = await req.json().catch(() => ({}));
    const username: string = body.username ?? '';
    if (!username) return NextResponse.json({ error: 'username required' }, { status: 400 });

    // Return cached result if available
    const cached = getCached(username);
    if (cached) return NextResponse.json(cached);

    const base = process.env.INSTAGRAPI_URL ?? 'http://localhost:8000';

    // Fetch real profile + posts from instagrapi in parallel
    let profile: Record<string, unknown> | null = null;
    let posts: Record<string, unknown>[] = [];

    try {
        const [pRes, postsRes] = await Promise.all([
            fetch(`${base}/profile/${encodeURIComponent(username)}`, { signal: AbortSignal.timeout(20000) }),
            fetch(`${base}/posts/${encodeURIComponent(username)}?limit=20`, { signal: AbortSignal.timeout(30000) }),
        ]);
        if (pRes.ok) profile = await pRes.json();
        if (postsRes.ok) {
            const d: unknown = await postsRes.json();
            if (d && typeof d === 'object' && 'posts' in d && Array.isArray((d as { posts: unknown }).posts)) {
                posts = (d as { posts: Record<string, unknown>[] }).posts;
            }
        }
    } catch (e: unknown) {
        console.warn('[ai-insights] instagrapi fetch failed:', e instanceof Error ? e.message : e);
    }

    if (!profile) {
        return NextResponse.json(
            { error: 'Could not fetch Instagram data. Make sure the Python server is running on port 8000.' },
            { status: 503 }
        );
    }

    // Extract hashtags used in the user's posts
    const hashtagCounts: Record<string, number> = {};
    const hashtagLikes: Record<string, number> = {};
    for (const p of posts) {
        const caption = typeof p.caption === 'string' ? p.caption : '';
        const likes = typeof p.like_count === 'number' ? p.like_count : 0;
        const tags = caption.match(/#\w+/g) ?? [];
        for (const tag of tags) {
            hashtagCounts[tag] = (hashtagCounts[tag] ?? 0) + 1;
            hashtagLikes[tag] = (hashtagLikes[tag] ?? 0) + likes;
        }
    }

    const topHashtags = Object.entries(hashtagCounts)
        .sort((a, b) => b[1] - a[1])
        .slice(0, 25)
        .map(([tag, count]) => ({
            tag,
            count,
            avgLikes: Math.round((hashtagLikes[tag] ?? 0) / count),
        }));

    // Compute summary stats from real posts
    const followers = typeof profile.follower_count === 'number' ? profile.follower_count : 0;
    const avgLikes = posts.length
        ? Math.round(posts.reduce((s, p) => s + (typeof p.like_count === 'number' ? p.like_count : 0), 0) / posts.length)
        : 0;
    const avgComments = posts.length
        ? Math.round(posts.reduce((s, p) => s + (typeof p.comment_count === 'number' ? p.comment_count : 0), 0) / posts.length)
        : 0;
    const engRate = followers > 0
        ? (((avgLikes + avgComments) / followers) * 100).toFixed(2)
        : '0';

    const postsText = posts.slice(0, 12).map(p => {
        const date = typeof p.taken_at === 'string' ? p.taken_at.split('T')[0] : '?';
        const caption = typeof p.caption === 'string' ? p.caption.substring(0, 120) : '';
        const likes = typeof p.like_count === 'number' ? p.like_count : 0;
        const comments = typeof p.comment_count === 'number' ? p.comment_count : 0;
        const type = typeof p.media_type === 'string' ? p.media_type : 'image';
        return `  - ${type} | ${date} | ${likes} likes, ${comments} comments | Caption: "${caption}"`;
    }).join('\n');

    const systemPrompt = `You are an expert Instagram growth strategist. Analyze the user's REAL account data and produce deeply personalized, specific recommendations. Every insight must be tailored to THIS account's niche, style, follower size, and actual content — no generic advice.

Return ONLY a valid JSON object (no markdown, no extra text) with this exact structure:
{
  "niche": "specific niche (e.g. 'Fitness & Bodybuilding', 'Travel Photography', 'Street Fashion')",
  "audit": {
    "overallScore": 0–100,
    "strengths": ["specific strength 1", "specific strength 2", "specific strength 3"],
    "weaknesses": ["specific weakness 1", "specific weakness 2", "specific weakness 3"],
    "bio": { "score": 0–100, "current": "what is currently good or lacking in their bio", "recommendation": "exact bio text or change instruction", "issues": ["issue 1", "issue 2"] },
    "contentStrategy": { "score": 0–100, "recommendation": "specific strategy based on their content", "issues": ["issue 1", "issue 2"] },
    "engagement": { "score": 0–100, "recommendation": "specific engagement growth tactic", "issues": ["issue 1"] },
    "hashtagStrategy": { "score": 0–100, "recommendation": "specific advice based on their actual hashtag usage", "issues": ["issue 1"] },
    "postingFrequency": { "score": 0–100, "recommendation": "exact posting advice for this account", "suggestedFrequency": "X posts per week" }
  },
  "viralIdeas": [
    {
      "title": "exact reel or post title",
      "type": "reel|carousel|image",
      "hook": "exact opening line or visual to start with",
      "whyViral": "precise reason this will go viral for THIS specific account and niche",
      "scriptOutline": ["step 1", "step 2", "step 3", "step 4", "step 5"],
      "estimatedReachMultiplier": 2.5
    }
  ],
  "blueprints": [
    {
      "name": "Blueprint name",
      "category": "Education|Entertainment|Inspiration|Behind the Scenes|Opinion",
      "color": "emerald|indigo|amber|rose|cyan",
      "description": "Why this structure works for this specific user's niche and audience",
      "structure": [
        { "step": "Step name", "content": "Exact content instruction written for this user's niche" }
      ]
    }
  ],
  "contentIdeas": [
    {
      "type": "reel|carousel|image",
      "title": "exact content title",
      "hook": "opening hook line",
      "description": "what to create and why it fits this account perfectly",
      "hashtags": ["#tag1", "#tag2", "#tag3", "#tag4", "#tag5"]
    }
  ]
}

Generate: exactly 5 viralIdeas, exactly 4 blueprints (each with 4–5 steps), exactly 6 contentIdeas.`;

    const userMessage = `Username: @${username}
Full name: ${profile.full_name || username}
Bio: "${profile.biography || 'No bio set'}"
Followers: ${followers.toLocaleString()}
Following: ${((typeof profile.following_count === 'number' ? profile.following_count : 0)).toLocaleString()}
Total posts: ${typeof profile.media_count === 'number' ? profile.media_count : 0}
Avg likes per post: ${avgLikes.toLocaleString()}
Avg comments per post: ${avgComments.toLocaleString()}
Engagement rate: ${engRate}%
Top hashtags this user actually uses: ${topHashtags.slice(0, 12).map(h => `${h.tag}(×${h.count})`).join(', ') || 'none found'}

Recent 12 posts (type | date | engagement | caption):
${postsText || '  No posts available'}`;

    const apiKey = process.env.OPENAI_API_KEY ?? '';
    // Support both OpenAI keys (sk-...) and OpenRouter keys (sk-or-v1-...)
    const isOpenRouter = apiKey.startsWith('sk-or-');
    const openai = new OpenAI({
        apiKey,
        ...(isOpenRouter ? { baseURL: 'https://openrouter.ai/api/v1' } : {}),
    });

    let result: Record<string, unknown>;
    try {
        const completion = await openai.chat.completions.create({
            model: isOpenRouter ? 'openai/gpt-4o-mini' : 'gpt-4o-mini',
            messages: [
                { role: 'system', content: systemPrompt },
                { role: 'user', content: userMessage },
            ],
            temperature: 0.7,
            max_tokens: 3500,
            response_format: { type: 'json_object' },
        });
        const raw = completion.choices[0].message.content ?? '{}';
        result = JSON.parse(raw) as Record<string, unknown>;
    } catch (e: unknown) {
        console.error('[ai-insights] OpenAI error:', e instanceof Error ? e.message : e);
        return NextResponse.json(
            { error: 'AI analysis failed. Please check your OPENAI_API_KEY.' },
            { status: 500 }
        );
    }

    // Attach extracted hashtags and profile summary for use by other pages
    result.hashtags = topHashtags;
    result.profile = {
        username,
        followers,
        avgLikes,
        avgComments,
        engRate: parseFloat(engRate),
        fullName: profile.full_name,
        biography: profile.biography,
    };

    setCached(username, result);
    return NextResponse.json(result);
}
