"""
Instagram data microservice powered by instagrapi.
https://github.com/subzeroid/instagrapi

Run with:
    pip install -r python-server/requirements.txt
    uvicorn python-server.main:app --port 8000 --reload
  OR use the helper script:
    python-server/start.bat
"""

import os
import re
import json
import logging
from concurrent.futures import ThreadPoolExecutor, as_completed
from pathlib import Path
from typing import Optional

from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from instagrapi import Client
from instagrapi.exceptions import (
    LoginRequired,
    UserNotFound,
    ClientError,
    ClientLoginRequired,
    ChallengeRequired,
    TwoFactorRequired,
    BadPassword,
    ReloginAttemptExceeded,
)

# ── Load .env from project root (one level up from python-server/) ────────────
from dotenv import load_dotenv
load_dotenv(Path(__file__).parent.parent / ".env")
load_dotenv(Path(__file__).parent.parent / ".env.local", override=True)

logging.basicConfig(level=logging.INFO, format="%(asctime)s [instagrapi] %(message)s")
log = logging.getLogger("instagrapi-server")

SESSION_FILE = Path(__file__).parent / "session.json"

IG_USERNAME = os.getenv("IG_OPERATOR_USERNAME", "")
IG_PASSWORD = os.getenv("IG_OPERATOR_PASSWORD", "")

app = FastAPI(title="Instagrapi Microservice", version="1.0.0")
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3000", "http://localhost:3001"],
    allow_methods=["GET"],
    allow_headers=["*"],
)

# ── Singleton client ──────────────────────────────────────────────────────────
_cl: Optional[Client] = None
_logged_in = False


def _build_client() -> Client:
    cl = Client()
    cl.delay_range = [1, 3]  # polite delay between requests
    return cl


def get_client() -> Client:
    """Return a logged-in instagrapi Client, reusing the cached session."""
    global _cl, _logged_in

    if not IG_USERNAME or not IG_PASSWORD:
        raise HTTPException(
            status_code=503,
            detail=(
                "Instagram operator credentials not configured. "
                "Set IG_OPERATOR_USERNAME and IG_OPERATOR_PASSWORD in your .env file."
            ),
        )

    if _cl is not None and _logged_in:
        return _cl

    _cl = _build_client()

    # Try to restore session from disk
    if SESSION_FILE.exists():
        try:
            _cl.load_settings(str(SESSION_FILE))
            _cl.login(IG_USERNAME, IG_PASSWORD)
            _logged_in = True
            log.info("Session restored from disk for @%s", IG_USERNAME)
            return _cl
        except (LoginRequired, ClientLoginRequired, ReloginAttemptExceeded):
            log.warning("Stored session expired — performing fresh login")
            _cl = _build_client()
        except Exception as e:
            log.warning("Failed to restore session: %s — performing fresh login", e)
            _cl = _build_client()

    # Fresh login
    try:
        _cl.login(IG_USERNAME, IG_PASSWORD)
        _cl.dump_settings(str(SESSION_FILE))
        _logged_in = True
        log.info("Fresh login succeeded for @%s", IG_USERNAME)
        return _cl
    except BadPassword:
        raise HTTPException(status_code=401, detail="Bad Instagram password — check IG_OPERATOR_PASSWORD in .env")
    except TwoFactorRequired:
        raise HTTPException(
            status_code=503,
            detail="2FA is enabled on the operator account. Disable it or generate an app password.",
        )
    except ChallengeRequired:
        raise HTTPException(
            status_code=503,
            detail="Instagram issued a challenge (CAPTCHA/email). Log into the browser once to clear it.",
        )
    except Exception as e:
        raise HTTPException(status_code=503, detail=f"Instagram login failed: {e}")


# ── Helpers ───────────────────────────────────────────────────────────────────

def _safe_str(v) -> str:
    return str(v) if v else ""


def _media_type_label(media_type: int) -> str:
    return {1: "image", 2: "video", 8: "carousel"}.get(media_type, "image")


# ── Endpoints ─────────────────────────────────────────────────────────────────

@app.on_event("startup")
def warmup():
    """Pre-login on server start so the first real request isn't slow."""
    if IG_USERNAME and IG_PASSWORD:
        try:
            get_client()
            log.info("Startup warmup: login OK for @%s", IG_USERNAME)
        except Exception as e:
            log.warning("Startup warmup login failed: %s", e)

@app.get("/health")
def health():
    return {"status": "ok", "logged_in": _logged_in, "operator": IG_USERNAME}


@app.get("/profile/{username}")
def get_profile(username: str):
    cl = get_client()
    try:
        user = cl.user_info_by_username(username)
    except UserNotFound:
        raise HTTPException(status_code=404, detail=f"User @{username} not found")
    except (LoginRequired, ClientLoginRequired):
        global _logged_in
        _logged_in = False
        raise HTTPException(status_code=503, detail="Session expired — retry in a moment")
    except ClientError as e:
        raise HTTPException(status_code=502, detail=f"Instagram API error: {e}")

    return {
        "username": user.username,
        "full_name": user.full_name or "",
        "biography": user.biography or "",
        "profile_pic_url": _safe_str(user.profile_pic_url),
        "profile_pic_url_hd": _safe_str(user.profile_pic_url_hd),
        "follower_count": user.follower_count,
        "following_count": user.following_count,
        "media_count": user.media_count,
        "is_verified": user.is_verified,
        "is_private": user.is_private,
        "external_url": _safe_str(user.external_url),
    }


@app.get("/posts/{username}")
def get_posts(username: str, limit: int = 12):
    cl = get_client()
    try:
        user_id = cl.user_id_from_username(username)
        medias = cl.user_medias(user_id, amount=limit)
    except UserNotFound:
        raise HTTPException(status_code=404, detail=f"User @{username} not found")
    except (LoginRequired, ClientLoginRequired):
        global _logged_in
        _logged_in = False
        raise HTTPException(status_code=503, detail="Session expired — retry in a moment")
    except ClientError as e:
        raise HTTPException(status_code=502, detail=f"Instagram API error: {e}")

    posts = []
    for m in medias:
        # For videos/reels use thumbnail_url; for images use either thumbnail_url or video_url
        if m.media_type == 2:  # VIDEO / REEL
            thumb = _safe_str(m.thumbnail_url)
        elif m.media_type == 8:  # CAROUSEL ALBUM — use cover image
            thumb = _safe_str(m.thumbnail_url) or (
                _safe_str(m.resources[0].thumbnail_url) if m.resources else ""
            )
        else:  # IMAGE
            thumb = _safe_str(m.thumbnail_url)

        posts.append({
            "id": str(m.id),
            "shortcode": m.code or "",
            "media_type": _media_type_label(m.media_type),
            "thumbnail_url": thumb,
            "like_count": m.like_count or 0,
            "comment_count": m.comment_count or 0,
            "caption": m.caption_text or "",
            "taken_at": m.taken_at.isoformat() if m.taken_at else "",
            "permalink": f"https://www.instagram.com/p/{m.code}/" if m.code else "",
            "product_type": getattr(m, "product_type", "") or "",  # "feed", "reel", "igtv"
        })

    return {"username": username, "posts": posts}


@app.get("/competitors/{username}")
def find_competitors(username: str):
    """Find real Instagram accounts in the same follower range as the given user."""
    cl = get_client()
    try:
        user = cl.user_info_by_username(username)
    except UserNotFound:
        raise HTTPException(status_code=404, detail=f"User @{username} not found")
    except (LoginRequired, ClientLoginRequired):
        global _logged_in
        _logged_in = False
        raise HTTPException(status_code=503, detail="Session expired — retry")
    except ClientError as e:
        raise HTTPException(status_code=502, detail=f"Instagram API error: {e}")

    followers = user.follower_count
    # Range: 0.3x to 3x of user's follower count
    min_f = max(100, int(followers * 0.3))
    max_f = int(followers * 3)

    # --- Build niche search terms from bio words and post hashtags ---
    # Bio terms come first: "Fitness • Fashion • Lifestyle" → ["fitness","fashion","lifestyle"]
    # Post hashtags added after — sorted by frequency, generic ones filtered out.
    # We then use hashtag_medias_recent(term) to find real accounts that post in
    # the same niche, not just accounts whose username contains the keyword.
    stop_words = {
        'the', 'and', 'for', 'are', 'with', 'your', 'this', 'that', 'have',
        'from', 'they', 'will', 'been', 'were', 'their', 'into', 'page',
        'follow', 'like', 'love', 'official', 'instagram', 'post', 'share',
        'reels', 'video', 'photo', 'story', 'just', 'very', 'much', 'more',
        'trending', 'viral', 'explore', 'explorepage', 'fyp', 'foryou',
        'foryoupage', 'reelsindia', 'reelsvideo', 'instagood', 'instadaily',
        'trendingvideo', 'trendingshorts', 'trendingmemes', 'trendingpost',
        'meme', 'memes', 'funny', 'comedy', 'shorts', 'content',
    }
    # Also filter hashtags that CONTAIN any of these substrings (catches "viralreels", "trendingpost", etc.)
    generic_substrings = {
        'viral', 'trending', 'reels', 'reel', 'video', 'explore', 'fyp',
        'foryou', 'instagood', 'instadaily', 'meme', 'funny', 'shorts',
    }
    seen_terms: set[str] = set()
    hashtag_terms: list[str] = []
    bio_terms: list[str] = []

    # 1. Most-used hashtags from recent posts (best niche signal)
    try:
        medias = cl.user_medias(user.pk, amount=12)
        tag_freq: dict[str, int] = {}
        for m in medias:
            for tag in re.findall(r'#([a-zA-Z]\w{2,})', m.caption_text or ''):
                tl = tag.lower()
                if tl not in stop_words and not any(sw in tl for sw in generic_substrings):
                    tag_freq[tl] = tag_freq.get(tl, 0) + 1
        for tl, _ in sorted(tag_freq.items(), key=lambda x: -x[1]):
            if tl not in seen_terms:
                seen_terms.add(tl)
                hashtag_terms.append(tl)
    except Exception as e:
        log.warning("Could not fetch user medias for hashtag extraction: %s", e)

    # 2. Bio words — normalize to lowercase so "Fitness" → "fitness" is captured
    #    Use word boundaries to extract full words, not substrings of capitalized words
    for word in re.findall(r'\b[a-z]{4,}\b', (user.biography or '').lower()):
        if word not in stop_words and not any(sw in word for sw in generic_substrings) and word not in seen_terms:
            seen_terms.add(word)
            bio_terms.append(word)

    # Combine: bio terms FIRST (more universal niche signal), then hashtags
    niche_terms = bio_terms + hashtag_terms
    if not niche_terms:
        niche_terms = ["creator", "lifestyle", "fashion", "fitness", "india"]

    # Use up to 8 terms to build a wide candidate pool
    search_terms = niche_terms[:8]
    log.info("Competitor search terms for @%s: %s", username, search_terms)

    # --- Collect candidates via hashtag_medias_recent ---
    # Using hashtag posts (not search_users) so we find people who ACTUALLY POST
    # in the same niche — true topic/content competitors, not just username matches.
    candidate_pks: list[int] = []
    seen_ids: set[str] = {str(user.pk)}

    for term in search_terms:
        if len(candidate_pks) >= 40:
            break
        try:
            tag_medias = cl.hashtag_medias_recent(term, amount=20)
            for m in tag_medias:
                uid = str(m.user.pk)
                if uid in seen_ids or getattr(m.user, 'is_private', False):
                    continue
                seen_ids.add(uid)
                candidate_pks.append(m.user.pk)
        except Exception as e:
            log.warning("hashtag_medias_recent failed for '%s': %s", term, e)

    log.info("Collected %d candidates, enriching for follower counts", len(candidate_pks))

    # --- Fetch full profiles in parallel with delay disabled for speed ---
    # Temporarily disable Instagram polite delay so parallel calls don't stack.
    original_delay = cl.delay_range
    cl.delay_range = [0, 0]

    def _fetch_user(pk: int):
        try:
            return cl.user_info(pk)
        except Exception as e:
            log.warning("user_info failed for pk %s: %s", pk, e)
            return None

    competitors: list[dict] = []
    with ThreadPoolExecutor(max_workers=10) as pool:
        futures = {pool.submit(_fetch_user, pk): pk for pk in candidate_pks}
        for future in as_completed(futures):
            full = future.result()
            if full is None or full.is_private:
                continue
            if min_f <= full.follower_count <= max_f:
                competitors.append({
                    "username": full.username,
                    "full_name": full.full_name or full.username,
                    "follower_count": full.follower_count,
                    "following_count": full.following_count,
                    "media_count": full.media_count,
                    "is_verified": full.is_verified,
                    "profile_pic_url": _safe_str(full.profile_pic_url),
                    "biography": full.biography or "",
                })
            if len(competitors) >= 8:
                for f in futures:
                    f.cancel()
                break

    cl.delay_range = original_delay  # restore polite delay
    competitors = competitors[:8]


    return {
        "username": username,
        "follower_count": followers,
        "min_followers": min_f,
        "max_followers": max_f,
        "competitors": competitors[:8],
    }
