import { NextRequest, NextResponse } from 'next/server';
import { fetchProfileMeta } from '@/server/lib/instagram-real';

type IdeaType = 'reel' | 'carousel' | 'image';
interface Idea { type: IdeaType; title: string; hook: string; structure: string; }

// Category-aware idea templates
const IDEAS_BY_CATEGORY: Record<string, Idea[]> = {
    'Athlete': [
        { type: 'reel', title: 'My full match-day routine', hook: 'What does a pro athlete actually do the morning of a game?', structure: 'Wake up ritual → Pre-match meal → Warmup drills → Mental prep → Post-match recovery' },
        { type: 'carousel', title: '5 training drills I do every week', hook: 'Copy these drills and watch your performance skyrocket.', structure: 'Intro → Drill 1 → Drill 2 → Drill 3 → Drill 4 → Drill 5 → Save & Share CTA' },
        { type: 'reel', title: 'Transformation: 6 months of grinding', hook: 'I trained for 6 months straight. Here is what happened.', structure: 'Before clip → Training montage → After result → Key lesson → Follow CTA' },
        { type: 'image', title: 'My recovery stack: what I actually use', hook: 'Injury-free for 3 years. This is how.', structure: 'Product flat-lay → Brief caption explaining each item → Swipe-up/link' },
        { type: 'carousel', title: 'The mindset shift that changed my career', hook: "I almost quit. Then one decision changed everything.", structure: 'The low point → The decision → The shift → The result → Lesson for you' },
        { type: 'reel', title: 'Behind the scenes: a real training session', hook: 'No filters, no edits. This is what real training looks like.', structure: 'Raw warmup → Main sets → Failure moments → Win moments → Outro' },
        { type: 'carousel', title: '10 nutrition rules I never break', hook: 'What a pro eats in a day — no fluff.', structure: 'Rule 1-10 across slides → Final slide: your biggest mistake' },
        { type: 'reel', title: 'Reaction to my worst performance ever', hook: 'I had the worst game of my life. Here is what I learned.', structure: 'Clip of bad game → Emotional reaction → What went wrong → Comeback story → Lesson' },
        { type: 'image', title: 'Trophy vs the grind that got me there', hook: 'Nobody sees the 5am sessions.', structure: 'Split image: trophy vs early morning training → Motivational caption' },
        { type: 'carousel', title: 'How I prepared for the biggest match of my life', hook: 'Simulation, ice baths, film study — the full breakdown.', structure: 'Week before → Day before → Morning of → Warmup → Post-game debrief' },
    ],
    'Musician': [
        { type: 'reel', title: 'Making a beat from scratch in 60 seconds', hook: 'This took me 60 seconds. It will take you 60 minutes to learn.', structure: 'Blank DAW → First loop → Adding layers → Final drop → Comment your feedback' },
        { type: 'carousel', title: '5 chords every guitarist needs to know', hook: 'Learn these 5 chords and you can play 90% of pop songs.', structure: 'Chord 1-5 with diagram → Practice tips → Save for practice' },
        { type: 'reel', title: 'Recording my new song: the real process', hook: 'Studio session: no auto-tune, no tricks. Raw talent only.', structure: 'Empty studio → Laying vocals → Multiple takes → Final version preview' },
        { type: 'image', title: 'Studio setup tour', hook: 'This is where magic gets made.', structure: 'Full studio photo → Gear tag breakdown in caption → Ask followers their setup' },
        { type: 'carousel', title: 'My music journey: 0 to 1M streams', hook: 'I released my first song to 12 listeners. Here is how I got to 1M.', structure: 'Slide 1: humble beginning → Key milestones → What worked → What failed → Lesson' },
    ],
    'Model': [
        { type: 'reel', title: 'My morning skin routine — every single step', hook: 'This 10-minute routine is why my skin looks like this.', structure: 'Cleanser → Toner → Serum → Moisturiser → SPF → Before vs after' },
        { type: 'carousel', title: '7 outfit formulas I wear on repeat', hook: 'I wear the same 7 formulas all month. Nobody notices.', structure: 'Formula 1-7 with outfit photo + breakdown → Save for inspo' },
        { type: 'reel', title: 'What nobody tells you about fashion week', hook: 'It looks glamorous. Here is the reality.', structure: 'Early call time → Fittings chaos → Backstage reality → Runway → After thoughts' },
        { type: 'image', title: 'Brand deal I said YES to (and why)', hook: 'I turn down 80% of deals. Here is what made me say yes to this one.', structure: 'Campaign photo → Authentic caption explaining alignment → Story behind the brand' },
        { type: 'carousel', title: 'Confidence posing tips that actually work', hook: 'Photographers told me these secrets. Now I am sharing them.', structure: 'Tip 1-6 with before/after poses → Save & share CTA' },
    ],
    'default': [
        { type: 'reel', title: 'Day in my life: no filter, no script', hook: 'This is what my day actually looks like.', structure: 'Morning routine → Work scene → Midday task → Evening wind-down → One lesson' },
        { type: 'carousel', title: '5 things I wish I knew before I started', hook: 'If only someone had told me this at the beginning.', structure: 'Intro → Lesson 1-5 → Final reflection → Follow for more' },
        { type: 'reel', title: 'How I get things done in the morning', hook: 'You have 2 hours before the world wakes up. Use them like this.', structure: 'Alarm → No-phone rule → Top 3 tasks → Execution → Results' },
        { type: 'carousel', title: 'My toolkit: 7 tools I use every single day', hook: 'These 7 tools add 3 hours back to my day.', structure: 'Tool 1-7 with screenshot/photo + one-line explanation → Save & share' },
        { type: 'reel', title: 'Reacting to my oldest content', hook: 'I looked back at my first post. I was embarrassed. Then inspired.', structure: 'Old post clip → Honest reaction → What changed → Growth lesson → CTA' },
        { type: 'image', title: 'The moment that changed everything for me', hook: 'One decision. Completely different life. Here is it.', structure: 'Powerful single image → Storytelling caption (300+ words) → Question in last line' },
        { type: 'carousel', title: 'How I grew my account without paid ads', hook: 'Zero dollars spent. Here is the exact strategy.', structure: 'Content pillars → Posting schedule → Engagement tactics → Hashtag strategy → Results' },
        { type: 'reel', title: 'Behind the scenes of creating content', hook: 'You see the final result. Here is what actually goes into it.', structure: 'Idea brainstorm → Setup → Multiple takes → Editing process → Final post' },
        { type: 'carousel', title: 'Mistakes I made that cost me growth', hook: 'I lost 3 months of momentum because of these 4 mistakes.', structure: 'Mistake 1-4 with explanation → What to do instead → Save as a checklist' },
        { type: 'reel', title: 'My full content creation process in 60 sec', hook: 'Idea to publish in under an hour. Here is how.', structure: 'Hook writing → Filming setup → Recording → Fast edit → Caption + hashtags → Publish' },
        { type: 'carousel', title: 'What I learned from my most viral post', hook: 'It got 10x more reach than normal. Here is exactly why.', structure: 'Post recap → Hook analysis → Visual breakdown → Engagement triggers → Replicate formula' },
        { type: 'image', title: 'My workspace: where the magic happens', hook: 'Environment shapes output. Here is mine.', structure: 'Clean workspace photo → Caption: what each item does for focus/creativity → Question CTA' },
    ],
};

// Map Instagram category strings → our template keys
const CATEGORY_MAP: Record<string, string> = {
    'soccer player': 'Athlete', 'football player': 'Athlete', 'basketball player': 'Athlete',
    'tennis player': 'Athlete', 'baseball player': 'Athlete', 'swimmer': 'Athlete',
    'professional sports': 'Athlete', 'sports & recreation': 'Athlete', 'athlete': 'Athlete',
    'sports': 'Athlete', 'sport': 'Athlete', 'golfer': 'Athlete', 'boxer': 'Athlete',
    'musical artist': 'Musician', 'musician/band': 'Musician', 'musician': 'Musician',
    'singer': 'Musician', 'rapper': 'Musician', 'dj': 'Musician', 'producer': 'Musician',
    'band': 'Musician', 'artist': 'Musician',
    'model': 'Model', 'fashion model': 'Model', 'supermodel': 'Model',
    'actor': 'Actor', 'actress': 'Actor', 'comedian': 'Comedian',
};

function getIdeas(category: string, biography: string): Idea[] {
    // 1. Direct category map lookup (handles all Instagram category formats)
    const catLower = category.toLowerCase();
    for (const [key, templateKey] of Object.entries(CATEGORY_MAP)) {
        if (catLower.includes(key)) return IDEAS_BY_CATEGORY[templateKey] ?? IDEAS_BY_CATEGORY['default'];
    }
    // 2. Check biography text and emojis
    const bio = biography.toLowerCase();
    const hasSportEmoji = /⚽|🏀|🏈|⚾|🎾|🏊|🏋|🤸|🥊|🏒|🏑|🎯/.test(biography);
    if (hasSportEmoji || bio.includes('football') || bio.includes('soccer') || bio.includes('basketball') || bio.includes('athlete') || bio.includes('sport')) return IDEAS_BY_CATEGORY['Athlete'];
    const hasMusicEmoji = /🎵|🎶|🎸|🎤|🎹|🎼|🥁/.test(biography);
    if (hasMusicEmoji || bio.includes('music') || bio.includes('singer') || bio.includes('producer') || bio.includes('artist')) return IDEAS_BY_CATEGORY['Musician'];
    if (bio.includes('model') || bio.includes('fashion') || bio.includes('style') || bio.includes('outfit')) return IDEAS_BY_CATEGORY['Model'];
    return IDEAS_BY_CATEGORY['default'];
}

export async function GET(req: NextRequest) {
    const username = req.nextUrl.searchParams.get('u');
    const niche = req.nextUrl.searchParams.get('niche') || '';

    let ideas: Idea[] = IDEAS_BY_CATEGORY['default'];

    if (username) {
        try {
            const meta = await fetchProfileMeta(username);
            ideas = getIdeas(meta.category || niche, meta.biography);
            // Personalise titles with the username
            ideas = ideas.map(idea => ({
                ...idea,
                title: idea.title.replace('[username]', `@${meta.username ?? username}`),
            }));
        } catch (e) {
            console.warn('Profile meta fetch failed for content ideas:', e);
        }
    } else if (niche) {
        ideas = getIdeas(niche, '');
    }

    return NextResponse.json(ideas);
}
