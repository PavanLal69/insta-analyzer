import * as https from 'https';
import { MockProfile, MockPost } from './mock-instagram';
import { instagram } from 'instagram-scraper-api';

// ─── In-memory cache shared across all route handlers via global ──────────────
// Next.js App Router creates separate module instances per route; using `global`
// ensures the cache is a true singleton shared across all handlers in the process.
const CACHE_TTL = 5 * 60 * 1000; // 5 minutes

declare global {
    // eslint-disable-next-line no-var
    var __igCache: Map<string, { data: any; expires: number }> | undefined;
    // eslint-disable-next-line no-var
    var __igRateLimit: Map<string, number[]> | undefined;
}
if (!global.__igCache) global.__igCache = new Map();
if (!global.__igRateLimit) global.__igRateLimit = new Map();
const cache = global.__igCache;

function cacheGet(key: string) {
    const entry = cache.get(key);
    if (!entry) return null;
    if (Date.now() > entry.expires) { cache.delete(key); return null; }
    return entry.data;
}
function cacheSet(key: string, data: any) {
    cache.set(key, { data, expires: Date.now() + CACHE_TTL });
}

// ─── Simple rate limiter (max 10 req / 10 sec per username) ──────────────────
const rateLimiter = global.__igRateLimit!;
function checkRateLimit(username: string): boolean {
    const now = Date.now();
    const window = 10_000;
    const max = 10;
    const hits = (rateLimiter.get(username) ?? []).filter(t => now - t < window);
    if (hits.length >= max) return false;
    hits.push(now);
    rateLimiter.set(username, hits);
    return true;
}

// ─── Instagram internal public API (no key needed) ───────────────────────────
declare global {
    // eslint-disable-next-line no-var
    var __igCsrfToken: string | undefined;
}

async function ensureCsrfToken(): Promise<string> {
    if (global.__igCsrfToken) return global.__igCsrfToken;
    try {
        const res = await fetch('https://www.instagram.com/', {
            headers: {
                'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/122.0.0.0 Safari/537.36',
                'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
                'Accept-Language': 'en-US,en;q=0.9',
            },
        });
        const setCookie = res.headers.get('set-cookie') ?? '';
        const match = setCookie.match(/csrftoken=([^;,\s]+)/);
        if (match?.[1]) {
            global.__igCsrfToken = match[1];
            return global.__igCsrfToken;
        }
    } catch { /* ignore */ }
    return 'missing';
}

const BASE_HEADERS: Record<string, string> = {
    'x-ig-app-id': '936619743392459',
    'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/122.0.0.0 Safari/537.36',
    'Accept': '*/*',
    'Accept-Language': 'en-US,en;q=0.9',
    'Referer': 'https://www.instagram.com/',
    'Origin': 'https://www.instagram.com',
    'X-Requested-With': 'XMLHttpRequest',
};

async function getIgHeaders(): Promise<Record<string, string>> {
    const csrf = await ensureCsrfToken();
    const sessionId = process.env.INSTAGRAM_SESSION_ID ?? '';
    const cookie = sessionId
        ? `sessionid=${sessionId}; csrftoken=${csrf}; ig_did=1; ig_nrcb=1`
        : `csrftoken=${csrf}; ig_did=1; ig_nrcb=1`;
    return { ...BASE_HEADERS, 'Cookie': cookie, 'X-CSRFToken': csrf };
}

// ─── Native https GET helper (bypasses undici/Next.js fetch TLS issues) ──────
function httpsGet(url: string, headers: Record<string, string>, maxRedirects = 3): Promise<string> {
    return new Promise((resolve, reject) => {
        const parsedUrl = new URL(url);
        const options = {
            hostname: parsedUrl.hostname,
            path: parsedUrl.pathname + parsedUrl.search,
            port: 443,
            method: 'GET',
            headers,
        };
        const req = https.request(options, (res) => {
            // Follow redirects
            if (res.statusCode && res.statusCode >= 300 && res.statusCode < 400 && res.headers.location && maxRedirects > 0) {
                const nextUrl = res.headers.location.startsWith('http')
                    ? res.headers.location
                    : `https://${parsedUrl.hostname}${res.headers.location}`;
                resolve(httpsGet(nextUrl, headers, maxRedirects - 1));
                res.resume();
                return;
            }
            let body = '';
            res.setEncoding('utf8');
            res.on('data', (chunk: string) => { body += chunk; });
            res.on('end', () => resolve(body));
        });
        req.setTimeout(15000, () => { req.destroy(); reject(new Error('HTTPS request timed out')); });
        req.on('error', reject);
        req.end();
    });
}

// ─── instagrapi Python microservice (best data source — real likes + comments) ─
// Requires the Python server at python-server/main.py to be running on port 8000.
// Set INSTAGRAPI_URL in .env (default: http://localhost:8000).

export async function fetchViaInstagrapi(
    username: string
): Promise<{ profile: any; posts: any[] } | null> {
    const base = (process.env.INSTAGRAPI_URL ?? 'http://localhost:8000').replace(/\/$/, '');
    try {
        // Check service health first (fast timeout)
        const health = await fetch(`${base}/health`, { signal: AbortSignal.timeout(2000) });
        if (!health.ok) return null;

        const [profileRes, postsRes] = await Promise.all([
            fetch(`${base}/profile/${encodeURIComponent(username)}`, { signal: AbortSignal.timeout(20000) }),
            fetch(`${base}/posts/${encodeURIComponent(username)}?limit=12`, { signal: AbortSignal.timeout(30000) }),
        ]);

        if (!profileRes.ok || !postsRes.ok) {
            const errBody = !profileRes.ok ? await profileRes.text() : await postsRes.text();
            console.warn('[instagrapi] API error:', profileRes.status, postsRes.status, errBody.slice(0, 200));
            return null;
        }

        const profileData = await profileRes.json();
        const postsData   = await postsRes.json();

        // Normalise profile to the shape the rest of the app expects
        const profile = {
            username: profileData.username ?? username,
            full_name: profileData.full_name ?? '',
            biography: profileData.biography ?? '',
            profile_pic_url: profileData.profile_pic_url ?? '',
            profile_pic_url_hd: profileData.profile_pic_url_hd ?? profileData.profile_pic_url ?? '',
            is_verified: profileData.is_verified ?? false,
            is_private: profileData.is_private ?? false,
            follower_count: profileData.follower_count ?? 0,
            following_count: profileData.following_count ?? 0,
            media_count: profileData.media_count ?? 0,
            edge_followed_by: { count: profileData.follower_count ?? 0 },
            edge_follow: { count: profileData.following_count ?? 0 },
            external_url: profileData.external_url ?? '',
            _source: 'instagrapi',
        };

        // Normalise posts to the shape the analyze route expects
        const posts: any[] = (postsData.posts ?? []).map((p: any) => ({
            id: p.id,
            shortcode: p.shortcode,
            media_type: p.media_type,       // "image" | "video" | "carousel"
            thumbnail_url: p.thumbnail_url,
            like_count: p.like_count ?? 0,
            comment_count: p.comment_count ?? 0,
            caption: p.caption ?? '',
            taken_at: p.taken_at,
            permalink: p.permalink ?? `https://www.instagram.com/p/${p.shortcode}/`,
            product_type: p.product_type ?? '',
        }));

        console.log(`[instagrapi] Fetched ${posts.length} posts for @${username}`);
        return { profile, posts };
    } catch (e: any) {
        if (e?.name === 'TimeoutError' || e?.code === 'ECONNREFUSED') {
            // Python server not running — silent fallback
            return null;
        }
        console.warn('[instagrapi] Error:', e?.message ?? e);
        return null;
    }
}

// ─── Instagram Basic Display API (official OAuth — real posts + reels) ────────
// Access token comes from the HttpOnly cookie set by /api/auth/instagram/callback.
// The caller (route handlers) must pass the token through; this module doesn't
// read cookies directly so it works from any server context.

export async function fetchViaBasicDisplayAPI(
    accessToken: string,
    username: string
): Promise<{ profile: any; posts: any[] } | null> {
    try {
        // Fetch user profile fields (Basic Display API doesn't give followers count)
        const meRaw = await httpsGet(
            `https://graph.instagram.com/me?fields=id,username,account_type,media_count&access_token=${encodeURIComponent(accessToken)}`,
            { 'Accept': 'application/json' }
        );
        const me = JSON.parse(meRaw);
        if (me.error) {
            console.warn('[BasicDisplay] me endpoint error:', me.error);
            return null;
        }

        // Fetch up to 25 most recent media items
        const mediaRaw = await httpsGet(
            `https://graph.instagram.com/me/media?fields=id,caption,media_type,media_url,thumbnail_url,permalink,shortcode,timestamp&limit=25&access_token=${encodeURIComponent(accessToken)}`,
            { 'Accept': 'application/json' }
        );
        const mediaJson = JSON.parse(mediaRaw);
        const items: any[] = mediaJson?.data ?? [];

        console.log(`[BasicDisplay] Got ${items.length} media items for @${me.username}`);

        // Build a normalised profile. Followers/following not available in Basic Display API —
        // those come from the OG meta scraper, so merge with it after.
        const profile = {
            username: me.username ?? username,
            full_name: me.username ?? username,   // BDA doesn't return full_name
            profile_pic_url: '',
            profile_pic_url_hd: '',
            biography: '',
            is_verified: false,
            is_private: false,
            follower_count: 0,
            following_count: 0,
            media_count: me.media_count ?? items.length,
            edge_followed_by: { count: 0 },
            edge_follow: { count: 0 },
            edge_owner_to_timeline_media: {
                count: me.media_count ?? items.length,
                edges: items.map(p => ({
                    node: {
                        id: p.id,
                        shortcode: p.shortcode ?? p.id,
                        display_url: p.media_type === 'VIDEO' ? (p.thumbnail_url ?? '') : (p.media_url ?? ''),
                        thumbnail_src: p.media_type === 'VIDEO' ? (p.thumbnail_url ?? '') : (p.media_url ?? ''),
                        is_video: p.media_type === 'VIDEO' || p.media_type === 'CAROUSEL_ALBUM',
                        taken_at_timestamp: Math.floor(new Date(p.timestamp).getTime() / 1000),
                        edge_liked_by: { count: 0 },             // BDA doesn't expose likes
                        edge_media_to_comment: { count: 0 },     // BDA doesn't expose comments
                        edge_media_to_caption: {
                            edges: p.caption ? [{ node: { text: p.caption } }] : []
                        },
                        permalink: p.permalink ?? '',
                    }
                }))
            },
            _source: 'basic_display_api',
        };

        return { profile, posts: items };
    } catch (e: any) {
        console.warn('[BasicDisplay] failed:', e?.message ?? e);
        return null;
    }
}

// ─── Open Graph meta tag scraper (no auth, no API key — works for all public profiles) ─
async function fetchProfileFromOG(username: string): Promise<any | null> {
    try {
        const html = await httpsGet(
            `https://www.instagram.com/${encodeURIComponent(username)}/`,
            {
                'User-Agent': 'facebookexternalhit/1.1 (+http://www.facebook.com/externalhit_uatext.php)',
                'Accept': 'text/html,application/xhtml+xml,*/*;q=0.9',
                'Accept-Language': 'en-US,en;q=0.9',
            }
        );

        const title = html.match(/property="og:title" content="([^"]+)"/)?.[1] ?? '';
        const desc  = html.match(/property="og:description" content="([^"]+)"/)?.[1] ?? '';
        const image = html.match(/property="og:image" content="([^"]+)"/)?.[1] ?? '';

        if (!title || !desc) return null;

        function parseCount(raw: string | undefined): number {
            if (!raw) return 0;
            const s = raw.replace(/,/g, '');
            const n = parseFloat(s);
            if (s.endsWith('M')) return Math.round(n * 1e6);
            if (s.endsWith('K')) return Math.round(n * 1e3);
            if (s.endsWith('B')) return Math.round(n * 1e9);
            return Math.round(n) || 0;
        }

        // title: "Cristiano Ronaldo (@cristiano) • Instagram photos and videos"
        const fullName = title.split('(')[0].trim() || username;

        // desc: "672M Followers, 643 Following, 4,020 Posts - See Instagram photos..."
        const followers  = parseCount(desc.match(/([\d,.]+[KMB]?)\s+Followers/i)?.[1]);
        const following  = parseCount(desc.match(/([\d,.]+[KMB]?)\s+Following/i)?.[1]);
        const mediaCount = parseCount(desc.match(/([\d,.]+[KMB]?)\s+Posts?/i)?.[1]);

        if (followers === 0 && mediaCount === 0) return null;

        const profilePic = image.replace(/&amp;/g, '&');

        console.log(`[OG] Real profile for @${username}: ${fullName}, ${followers} followers, ${mediaCount} posts`);
        return {
            username,
            full_name: fullName,
            profile_pic_url: profilePic,
            profile_pic_url_hd: profilePic,
            biography: '',
            website: '',
            is_verified: false,
            is_private: false,
            follower_count: followers,
            following_count: following,
            media_count: mediaCount,
            edge_followed_by: { count: followers },
            edge_follow: { count: following },
            edge_owner_to_timeline_media: { count: mediaCount, edges: [] },
            _source: 'og',
        };
    } catch (e) {
        console.warn('[OG] Failed:', (e as any)?.message ?? e);
        return null;
    }
}

// ─── Instagram search API (works without session — returns basic profile info) ─
async function fetchProfileFromSearch(username: string): Promise<any | null> {
    try {
        const headers = await getIgHeaders();
        const res = await fetch(
            `https://www.instagram.com/web/search/topsearch/?query=${encodeURIComponent(username)}&context=user&rank_token=0.1`,
            { headers, signal: AbortSignal.timeout(6000) }
        );
        if (!res.ok) return null;
        const json = await res.json();
        const users: any[] = json?.users ?? [];
        // Find exact match by username (case-insensitive)
        const match = users.find((u: any) =>
            u?.user?.username?.toLowerCase() === username.toLowerCase()
        ) ?? users[0];
        if (!match?.user) return null;
        const u = match.user;
        console.log(`[IG Search] Got basic profile for @${username}: ${u.full_name}, ${u.follower_count ?? 0} followers`);
        // Normalise to the same shape used by fetchRealProfile
        return {
            username: u.username,
            full_name: u.full_name ?? username,
            profile_pic_url: u.profile_pic_url ?? '',
            profile_pic_url_hd: u.profile_pic_url ?? '',
            follower_count: u.follower_count ?? 0,
            following_count: u.following_count ?? 0,
            media_count: u.media_count ?? 0,
            is_verified: u.is_verified ?? false,
            biography: u.biography ?? '',
            // no post edges from search — posts will be empty
            edge_owner_to_timeline_media: { count: u.media_count ?? 0, edges: [] },
            edge_followed_by: { count: u.follower_count ?? 0 },
            edge_follow: { count: u.following_count ?? 0 },
            _source: 'search',
        };
    } catch (e) {
        console.warn('[IG Search] failed:', e);
        return null;
    }
}

// ─── RapidAPI instagram120 (primary real-data source when RAPIDAPI_KEY is set) ─
async function fetchProfileViaRapidAPI(username: string): Promise<any | null> {
    const key = process.env.RAPIDAPI_KEY;
    if (!key) return null;
    const body = JSON.stringify({ username_or_id_or_url: username });
    const headers = {
        'x-rapidapi-key': key,
        'x-rapidapi-host': 'instagram120.p.rapidapi.com',
        'Content-Type': 'application/json',
    };
    // Try POST /v1/info first (instagram120 uses POST for all endpoints)
    const endpoints = [
        { method: 'POST', url: 'https://instagram120.p.rapidapi.com/v1/info' },
        { method: 'POST', url: 'https://instagram120.p.rapidapi.com/v2/info' },
        { method: 'GET',  url: `https://instagram120.p.rapidapi.com/v1/info?username_or_id_or_url=${encodeURIComponent(username)}` },
    ];
    for (const ep of endpoints) {
        try {
            const res = await fetch(ep.url, {
                method: ep.method,
                headers,
                body: ep.method === 'POST' ? body : undefined,
                signal: AbortSignal.timeout(10000),
            });
            if (!res.ok) {
                console.warn(`[RapidAPI] ${ep.method} ${ep.url} → ${res.status}`);
                continue;
            }
            const json = await res.json();
            // Handle all known response shapes from instagram120
            const user =
                json?.data?.user ??
                json?.user ??
                json?.results?.user ??
                json?.result ??
                (json?.username ? json : null);
            if (user) {
                console.log(`[RapidAPI] Got real profile for @${username} via ${ep.url}: ${user.full_name ?? user.username}, ${user.follower_count ?? user.edge_followed_by?.count ?? 0} followers`);
                return user;
            }
        } catch (e) {
            console.warn(`[RapidAPI] ${ep.url} failed:`, e);
        }
    }
    return null;
}

async function fetchProfile(username: string) {
    const cacheKey = `profile:${username}`;
    const cached = cacheGet(cacheKey);
    if (cached) return cached;

    if (!checkRateLimit(username)) throw new Error('Rate limit exceeded');

    // ── 1. OG meta tag scraper (PRIMARY — no key, no session, native https) ───
    const ogProfile = await fetchProfileFromOG(username);
    if (ogProfile) { cacheSet(cacheKey, ogProfile); return ogProfile; }

    // ── 2. instagram-scraper-api (no key, uses native https module) ──────────
    try {
        const scraped = await instagram.user(username);
        if (scraped && scraped.followersCount !== undefined) {
            console.log(`[Scraper] Real profile for @${username}: ${scraped.fullName}, ${scraped.followersCount} followers, ${scraped.posts?.length ?? 0} posts`);
            const normalised = {
                username,
                full_name: scraped.fullName ?? username,
                profile_pic_url: scraped.avatar ?? '',
                profile_pic_url_hd: scraped.avatar ?? '',
                biography: scraped.bio ?? '',
                website: scraped.website ?? '',
                is_verified: scraped.isVerified ?? false,
                is_private: scraped.isPrivate ?? false,
                follower_count: scraped.followersCount ?? 0,
                following_count: scraped.followingsCount ?? 0,
                media_count: scraped.postsCount ?? 0,
                edge_followed_by: { count: scraped.followersCount ?? 0 },
                edge_follow: { count: scraped.followingsCount ?? 0 },
                edge_owner_to_timeline_media: {
                    count: scraped.postsCount ?? 0,
                    edges: (scraped.posts ?? []).map(p => ({
                        node: {
                            id: p.id,
                            shortcode: p.shortcode,
                            display_url: p.photo,
                            thumbnail_src: p.photo,
                            is_video: p.isVideo,
                            taken_at_timestamp: p.time,
                            edge_liked_by: { count: p.likesCount ?? 0 },
                            edge_media_to_comment: { count: p.commentsCount ?? 0 },
                            edge_media_to_caption: {
                                edges: [{ node: { text: p.description ?? '' } }]
                            },
                        }
                    }))
                },
                _source: 'scraper',
            };
            cacheSet(cacheKey, normalised);
            return normalised;
        }
    } catch (e) {
        console.warn('[Scraper] instagram-scraper-api failed:', (e as any)?.message ?? e);
    }

    const sessionId = process.env.INSTAGRAM_SESSION_ID ?? '';
    const headers = await getIgHeaders();

    // ── 2. Instagram session cookie (if INSTAGRAM_SESSION_ID is set) ──────────
    if (sessionId) {
        try {
            const res = await fetch(
                `https://www.instagram.com/api/v1/users/web_profile_info/?username=${encodeURIComponent(username)}`,
                { headers, signal: AbortSignal.timeout(10000) }
            );
            if (res.ok) {
                const json = await res.json();
                const user = json?.data?.user;
                if (user) {
                    console.log(`[IG Session] Real profile for @${username}: ${user.full_name}, ${user.edge_followed_by?.count ?? 0} followers`);
                    cacheSet(cacheKey, user); return user;
                }
            } else {
                console.warn(`[IG Session] web_profile_info → ${res.status}`);
            }
        } catch (e) { console.warn('[IG Session] failed:', e); }
    }

    // ── 3. RapidAPI instagram120 ───────────────────────────────────────────────
    const rapidUser = await fetchProfileViaRapidAPI(username);
    if (rapidUser) { cacheSet(cacheKey, rapidUser); return rapidUser; }

    // ── 4. Instagram search API (basic info only) ─────────────────────────────
    const searchUser = await fetchProfileFromSearch(username);
    if (searchUser) { cacheSet(cacheKey, searchUser); return searchUser; }

    throw new Error(`Could not fetch real data for @${username}. Try again in a few minutes.`);
}


// ─── RapidAPI instagram120 — fetch posts (POST /v1/posts) ────────────────────
async function fetchPostsViaRapidAPI(username: string, count: number = 12): Promise<any[] | null> {
    const key = process.env.RAPIDAPI_KEY;
    if (!key) return null;
    // Try known endpoint variants
    const endpoints = [
        { method: 'POST', url: 'https://instagram120.p.rapidapi.com/v1/posts', body: JSON.stringify({ username_or_id_or_url: username }) },
        { method: 'POST', url: 'https://instagram120.p.rapidapi.com/posts', body: JSON.stringify({ username_or_id_or_url: username }) },
        { method: 'GET', url: `https://instagram120.p.rapidapi.com/v1/posts?username_or_id_or_url=${encodeURIComponent(username)}`, body: undefined },
    ];
    const headers: Record<string, string> = {
        'x-rapidapi-key': key,
        'x-rapidapi-host': 'instagram120.p.rapidapi.com',
        'Content-Type': 'application/json',
    };
    for (const ep of endpoints) {
        try {
            const res = await fetch(ep.url, {
                method: ep.method,
                headers,
                body: ep.body,
                signal: AbortSignal.timeout(10000),
            });
            if (!res.ok) { console.warn(`[RapidAPI posts] ${ep.method} ${ep.url} → ${res.status}`); continue; }
            const json = await res.json();
            const items: any[] = json?.results?.items ?? json?.data?.items ?? json?.items ?? json?.posts ?? [];
            if (items.length > 0) {
                console.log(`[RapidAPI posts] Got ${items.length} posts for @${username}`);
                return items.slice(0, count);
            }
        } catch (e) { console.warn(`[RapidAPI posts] ${ep.url} failed:`, e); }
    }
    return null;
}

// ─── Normalise a single item from instagram120 POST /v1/posts ────────────────
function normaliseRapidAPIPost(item: any, username: string, followers: number, index: number): MockPost {
    const likes: number = item.like_count ?? item.likesCount ?? item.likes?.count ?? item.edge_liked_by?.count ?? 0;
    const comments: number = item.comment_count ?? item.commentsCount ?? item.comments?.count ?? item.edge_media_to_comment?.count ?? 0;
    const er = followers > 0 ? +((likes + comments) / followers * 100).toFixed(2) : 0;
    const viral = Math.min((er / 5) * 10, 10);
    const captionText: string = item.caption?.text ?? item.caption ?? item.edge_media_to_caption?.edges?.[0]?.node?.text ?? '';

    // media_type: 1=photo, 2=video/reel, 8=carousel; also handle string typenames
    const mt: number = item.media_type ?? 1;
    const mtStr: string = item.__typename ?? item.type ?? '';
    const type: MockPost['type'] =
        mt === 2 || mtStr.includes('Video') || mtStr === 'reel' ? 'reel' :
        mt === 8 || mtStr.includes('Sidecar') || mtStr === 'carousel' ? 'carousel' : 'image';

    const shortcode: string = item.code ?? item.shortcode ?? item.shortCode ?? '';

    const rawThumb: string =
        item.display_url ??
        item.displayUrl ??
        item.image_versions2?.candidates?.[0]?.url ??
        item.thumbnail_url ??
        item.thumbnailUrl ??
        item.thumbnail_src ??
        item.thumbnailSrc ??
        item.video_url ??
        item.videoUrl ??
        item.media_url ??
        item.images?.standard_resolution?.url ??
        item.images?.low_resolution?.url ?? '';

    return {
        id: item.pk ?? item.id ?? `post_${index}`,
        type,
        timestamp: item.taken_at
            ? new Date(item.taken_at * 1000).toISOString()
            : new Date(Date.now() - index * 86400000).toISOString(),
        url: shortcode
            ? `https://www.instagram.com/p/${shortcode}/`
            : `https://www.instagram.com/${username}/`,
        thumbnail: rawThumb
            ? `/api/image-proxy?url=${encodeURIComponent(rawThumb)}`
            : `https://picsum.photos/seed/${username}_${index}/400/400`,
        likes,
        comments,
        shares: 0,
        saves: 0,
        reach: likes * 8,
        engagementRate: er,
        viralScore: viral,
        score: viral,
        aiInsights: {
            captionEffectiveness: Math.min(captionText.length / 30, 10),
            hookQuality: viral,
            hashtagPerformance: (captionText.match(/#\w+/g)?.length ?? 0) / 3,
            visualQuality: 7 + Math.random() * 3,
            suggestions: {
                caption: 'Add a story arc: hook → conflict → resolution.',
                hook: 'Open with a surprising stat or bold claim.',
                cta: "Ask followers to 'Save for later'.",
                hashtags: ['#growth', '#instagram', '#viral', '#contentcreator'],
            },
        },
    };
}

// ─── Public exports ───────────────────────────────────────────────────────────

export async function fetchRealProfile(username: string): Promise<MockProfile> {
    const u = await fetchProfile(username);

    // Support both Instagram internal API format and RapidAPI / scraper field names
    const followers: number = u.edge_followed_by?.count ?? u.follower_count ?? 0;
    const following: number = u.edge_follow?.count ?? u.following_count ?? 0;
    const mediaCount: number = u.edge_owner_to_timeline_media?.count ?? u.media_count ?? 0;

    // Derive engagement from the post edges returned by the scraper / session
    const edges: any[] = u.edge_owner_to_timeline_media?.edges ?? [];
    let avgLikes = 0, avgComments = 0;
    if (edges.length > 0) {
        avgLikes = Math.floor(edges.reduce((s: number, e: any) => s + (e.node?.edge_liked_by?.count ?? e.node?.like_count ?? 0), 0) / edges.length);
        avgComments = Math.floor(edges.reduce((s: number, e: any) => s + (e.node?.edge_media_to_comment?.count ?? e.node?.comment_count ?? 0), 0) / edges.length);
    }
    const engagementRate = followers > 0 ? +((avgLikes + avgComments) / followers * 100).toFixed(2) : 3.5;

    // Proxy the CDN profile picture through our server to avoid CORS blocks in the browser
    const rawPicUrl = u.profile_pic_url_hd ?? u.profile_pic_url ?? '';
    const profilePicUrl = rawPicUrl
        ? `/api/image-proxy?url=${encodeURIComponent(rawPicUrl)}`
        : `https://api.dicebear.com/7.x/avataaars/svg?seed=${username}`;

    // isPartial = profile data is real but no individual post data available
    const isPartial = (u._source === 'search' || u._source === 'og') && edges.length === 0;

    return {
        username: u.username ?? username,
        fullName: u.full_name ?? username,
        profilePicUrl,
        followers,
        following,
        posts: mediaCount,
        accountAgeDays: 1000,
        engagementRate,
        avgLikes,
        avgComments,
        growthRate: 0.8,
        postingFrequency: 1.0,
        isPartial,
        demographics: {
            labels: ['USA', 'Brazil', 'India', 'UK', 'Germany'],
            values: [35, 20, 15, 10, 20],
        },
        activeHours: Array.from({ length: 24 }, (_, h) =>
            (h >= 17 && h <= 21) ? 80 + Math.random() * 20 :
            (h >= 9 && h <= 11) ? 60 + Math.random() * 20 : Math.random() * 40
        ),
    };
}

export async function fetchRealPosts(username: string, count: number = 12): Promise<MockPost[]> {
    // fetchProfile already returns posts inside edge_owner_to_timeline_media.edges
    // (for both the scraper and session paths)
    const u = await fetchProfile(username);
    const edges: any[] = u.edge_owner_to_timeline_media?.edges ?? [];
    const followers: number = u.edge_followed_by?.count ?? u.follower_count ?? 10000;

    if (edges.length > 0) {
        return edges.slice(0, count).map((edge: any, i: number) => {
            const p = edge.node;
            const likes: number = p.edge_liked_by?.count ?? p.edge_media_preview_like?.count ?? 0;
            const comments: number = p.edge_media_to_comment?.count ?? 0;
            const er = followers > 0 ? +((likes + comments) / followers * 100).toFixed(2) : 0;
            const viral = Math.min((er / 5) * 10, 10);
            const captionText: string = p.edge_media_to_caption?.edges?.[0]?.node?.text ?? '';
            const type: MockPost['type'] = p.is_video ? 'reel' : p.edge_sidecar_to_children ? 'carousel' : 'image';

            return {
                id: p.id ?? `post_${i}`,
                type,
                timestamp: p.taken_at_timestamp
                    ? new Date(p.taken_at_timestamp * 1000).toISOString()
                    : new Date(Date.now() - i * 86400000).toISOString(),
                url: p.shortcode ? `https://www.instagram.com/p/${p.shortcode}/` : `https://www.instagram.com/${username}/`,
                thumbnail: (p.display_url ?? p.thumbnail_src)
                    ? `/api/image-proxy?url=${encodeURIComponent(p.display_url ?? p.thumbnail_src)}`
                    : `https://picsum.photos/seed/${username}_${i}/400/400`,
                likes,
                comments,
                shares: 0,
                saves: 0,
                reach: likes * 8,
                engagementRate: er,
                viralScore: viral,
                score: viral,
                aiInsights: {
                    captionEffectiveness: Math.min(captionText.length / 30, 10),
                    hookQuality: viral,
                    hashtagPerformance: (captionText.match(/#\w+/g)?.length ?? 0) / 3,
                    visualQuality: 7 + Math.random() * 3,
                    suggestions: {
                        caption: 'Add a story arc: hook → conflict → resolution.',
                        hook: 'Open with a surprising stat or bold claim.',
                        cta: "Ask followers to 'Save for later'.",
                        hashtags: ['#growth', '#instagram', '#viral', '#contentcreator'],
                    },
                },
            };
        });
    }

    // No posts returned — empty array (account is private or has no posts)
    return [];
}

// ─── Fetch raw hashtags from all post captions ───────────────────────────────
export async function fetchAllHashtags(username: string): Promise<Array<{
    tag: string; count: number; avgLikes: number;
}>> {
    const u = await fetchProfile(username);
    const edges: any[] = u.edge_owner_to_timeline_media?.edges ?? [];
    const data = new Map<string, { count: number; totalLikes: number }>();
    for (const edge of edges) {
        const p = edge.node;
        const caption: string = p.edge_media_to_caption?.edges?.[0]?.node?.text ?? '';
        const likes: number = p.edge_liked_by?.count ?? p.edge_media_preview_like?.count ?? 0;
        for (const tag of (caption.match(/#\w+/g) ?? [])) {
            const key = tag.toLowerCase();
            const prev = data.get(key) ?? { count: 0, totalLikes: 0 };
            data.set(key, { count: prev.count + 1, totalLikes: prev.totalLikes + likes });
        }
    }
    return [...data.entries()]
        .map(([tag, d]) => ({ tag, count: d.count, avgLikes: Math.floor(d.totalLikes / d.count) }))
        .sort((a, b) => b.count - a.count || b.avgLikes - a.avgLikes);
}

// ─── Fetch profile metadata for AI features ──────────────────────────────────
export async function fetchProfileMeta(username: string): Promise<{
    username: string;
    biography: string;
    category: string;
    fullName: string;
    followers: number;
    postTypeBreakdown: { reels: number; images: number; carousels: number };
    topHashtags: string[];
    avgLikes: number;
    avgComments: number;
}> {
    // Default minimal profile — used when Instagram API is unavailable
    const defaultMeta = {
        username,
        biography: '',
        category: '',
        fullName: username,
        followers: 0,
        postTypeBreakdown: { reels: 0, images: 0, carousels: 0 },
        topHashtags: [] as string[],
        avgLikes: 0,
        avgComments: 0,
    };

    let u: any;
    try {
        u = await fetchProfile(username);
    } catch (e) {
        console.warn(`[IG] fetchProfileMeta failed for @${username}:`, e);
        return defaultMeta;
    }

    const edges: any[] = u.edge_owner_to_timeline_media?.edges ?? [];
    let reels = 0, images = 0, carousels = 0, totalLikes = 0, totalComments = 0;
    const hashCounts = new Map<string, number>();
    for (const edge of edges) {
        const p = edge.node;
        if (p.is_video) reels++;
        else if (p.edge_sidecar_to_children) carousels++;
        else images++;
        totalLikes += p.edge_liked_by?.count ?? 0;
        totalComments += p.edge_media_to_comment?.count ?? 0;
        const caption: string = p.edge_media_to_caption?.edges?.[0]?.node?.text ?? '';
        for (const tag of (caption.match(/#\w+/g) ?? [])) {
            const key = tag.toLowerCase();
            hashCounts.set(key, (hashCounts.get(key) ?? 0) + 1);
        }
    }
    const topHashtags = [...hashCounts.entries()].sort((a, b) => b[1] - a[1]).slice(0, 8).map(([t]) => t);
    const n = edges.length || 1;
    return {
        username: u.username ?? username,
        biography: u.biography ?? '',
        category: u.category_name ?? '',
        fullName: u.full_name ?? username,
        followers: u.edge_followed_by?.count ?? 0,
        postTypeBreakdown: { reels, images, carousels },
        topHashtags,
        avgLikes: Math.max(0, Math.floor(totalLikes / n)),
        avgComments: Math.max(0, Math.floor(totalComments / n)),
    };
}

// ─── Category fallback map (real, verified accounts) ────────────────────────
const CATEGORY_FALLBACKS: Record<string, string[]> = {
    'Athlete':              ['leomessi', 'neymarjr', 'kingjames', 'serenawilliams', 'rogerfederer'],
    'Soccer Player':        ['leomessi', 'neymarjr', 'k.mbappe', 'vinijr', 'davidbeckham'],
    'Basketball Player':    ['kingjames', 'stephencurry30', 'kobebryant', 'kevindurant35', 'russwestbrook0'],
    'Musician':             ['taylorswift', 'justinbieber', 'arianagrande', 'beyonce', 'drake'],
    'Musician/Band':        ['taylorswift', 'justinbieber', 'arianagrande', 'beyonce', 'thebeatles'],
    'Actor':                ['therock', 'chrisevans', 'zendaya', 'tomholland', 'jennaortega'],
    'Model':                ['kendalljenner', 'gigihadid', 'bellahadid', 'caradelevingne', 'adrianalima'],
    'Public Figure':        ['kimkardashian', 'kyliejenner', 'therock', 'elonmusk', 'billgates'],
    'Influencer':           ['charlidamelio', 'khaby.lame', 'addisonre', 'lorengray', 'lele_pons'],
    'Comedian':             ['kevinhart4real', 'trinitythedoll', 'lele_pons', 'khaby.lame', 'zach.king'],
    'Photographer':         ['natgeo', 'stevemccurryofficial', 'jimmychin', 'cliffmautner', 'louisvuitton'],
    'Artist':               ['banksy', 'willsmith', 'jeffkoons', 'kaws', 'beeple_crap'],
    'Brand':                ['nike', 'adidas', 'apple', 'louisvuitton', 'gucci'],
    'Media/News Company':   ['bbcnews', 'cnn', 'nytimes', 'theguardian', 'natgeo'],
    'default':              ['therock', 'selenagomez', 'natgeo', 'nasa', 'nike'],
};

// ─── Find real competitors for a username ────────────────────────────────────
export async function fetchCompetitors(username: string): Promise<MockProfile[]> {
    const user = await fetchProfile(username);
    const userId: string = user.id;
    const category: string = user.category_name ?? '';

    let competitorUsernames: string[] = [];

    // 1. Try Instagram's "edge_related_profiles" (same-niche accounts Instagram suggests)
    const relatedEdges: any[] = user.edge_related_profiles?.edges ?? [];
    if (relatedEdges.length > 0) {
        competitorUsernames = relatedEdges
            .slice(0, 5)
            .map((e: any) => e.node?.username)
            .filter(Boolean)
            .filter((u: string) => u.toLowerCase() !== username.toLowerCase());
    }

    // 2. If not enough, try discover/chaining endpoint (Instagram's "suggested users" for a profile)
    if (competitorUsernames.length < 3 && userId) {
        try {
            const chainRes = await fetch(
                `https://i.instagram.com/api/v1/discover/chaining/?target_id=${userId}`,
                { headers: await getIgHeaders() }
            );
            if (chainRes.ok) {
                const chainData = await chainRes.json();
                const chainUsers: string[] = (chainData.users ?? [])
                    .map((u: any) => u.username)
                    .filter(Boolean)
                    .filter((u: string) => u.toLowerCase() !== username.toLowerCase());
                // Merge, dedupe
                const existing = new Set(competitorUsernames.map(u => u.toLowerCase()));
                for (const u of chainUsers) {
                    if (!existing.has(u.toLowerCase())) {
                        competitorUsernames.push(u);
                        existing.add(u.toLowerCase());
                    }
                    if (competitorUsernames.length >= 5) break;
                }
            }
        } catch {
            // Silently fall through to category fallback
        }
    }

    // 3. Category-based fallback
    if (competitorUsernames.length < 3) {
        const fallback = CATEGORY_FALLBACKS[category] ?? CATEGORY_FALLBACKS['default'];
        const existing = new Set(competitorUsernames.map(u => u.toLowerCase()));
        existing.add(username.toLowerCase());
        for (const u of fallback) {
            if (!existing.has(u.toLowerCase())) {
                competitorUsernames.push(u);
                existing.add(u.toLowerCase());
            }
            if (competitorUsernames.length >= 5) break;
        }
    }

    // 4. Fetch full profiles in parallel, skip any that fail
    const profiles = await Promise.allSettled(
        competitorUsernames.slice(0, 5).map(u => fetchRealProfile(u))
    );
    return profiles
        .filter((r): r is PromiseFulfilledResult<MockProfile> => r.status === 'fulfilled')
        .map(r => r.value);
}

// Always true now — no API key needed
export function hasApiKey(): boolean {
    return true;
}
