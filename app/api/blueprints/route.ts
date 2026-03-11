import { NextRequest, NextResponse } from 'next/server';
import { fetchProfileMeta } from '@/server/lib/instagram-real';

const UNIVERSAL_BLUEPRINTS = [
    {
        name: "The '3 Mistakes' Blueprint",
        category: 'Education',
        color: 'emerald',
        description: 'Call out common mistakes in your niche — contrarian content that always goes viral.',
        structure: [
            { step: 'Hook', content: '"3 mistakes every [your audience] makes — and how to fix them."' },
            { step: 'Mistake 1', content: 'Name the mistake → briefly explain why it hurts → give the fix.' },
            { step: 'Mistake 2', content: 'Repeat: mistake → impact → solution.' },
            { step: 'Mistake 3', content: 'Repeat: mistake → impact → solution.' },
            { step: 'CTA', content: '"Save this so you stop making these mistakes. Which one were you guilty of? Comment below."' },
        ]
    },
    {
        name: "The 'Before & After' Blueprint",
        category: 'Transformation',
        color: 'indigo',
        description: 'Show real transformation — the most shareable content format on Instagram.',
        structure: [
            { step: 'Before', content: 'Show/describe the starting point honestly and relatable.' },
            { step: 'The Turning Point', content: 'What decision or action triggered the change?' },
            { step: 'The Process', content: 'What you did — 3 to 5 specific action steps.' },
            { step: 'After', content: 'Show the result with real numbers or visuals.' },
            { step: 'CTA', content: '"Drop a ❤️ if this inspired you. Follow for more."' },
        ]
    },
    {
        name: "The 'Day in My Life' Blueprint",
        category: 'Behind the Scenes',
        color: 'amber',
        description: 'Humanise your brand — audiences crave authentic glimpses into real routines.',
        structure: [
            { step: 'Cold Open', content: 'Start mid-action — no intro, just dive straight in.' },
            { step: 'Morning Block', content: 'Routine, mindset, first task of the day.' },
            { step: 'Work Block', content: 'Show real work — struggles, tools, wins.' },
            { step: 'Transition / Rest', content: 'Meal, walk, or something personal — humanises you.' },
            { step: 'Evening Reflection', content: 'One thing you learned or are grateful for today.' },
            { step: 'CTA', content: '"What does your day look like? Drop it below."' },
        ]
    },
    {
        name: "The 'Controversial Take' Blueprint",
        category: 'Opinion',
        color: 'rose',
        description: 'Provocative opinions spike comments and shares — use for reach spikes.',
        structure: [
            { step: 'Bold Claim', content: 'State a clear, controversial opinion in one sentence.' },
            { step: 'Context', content: 'Why most people believe the opposite — acknowledge the mainstream view.' },
            { step: 'Your Evidence', content: '3 data points, personal examples, or stories that back your claim.' },
            { step: 'Acknowledge Critics', content: '"I know some of you will disagree — here is what I say to that."' },
            { step: 'CTA', content: '"Agree or disagree? Let\'s debate in the comments."' },
        ]
    },
    {
        name: "The 'Listicle Carousel' Blueprint",
        category: 'Education',
        color: 'cyan',
        description: 'Lists drive saves and shares — one of the highest-performing carousel formats.',
        structure: [
            { step: 'Cover Slide', content: '"X [things/tips/tools/rules] for [outcome]" — bold text, clean design.' },
            { step: 'Items 1-3', content: 'Each item: headline → 1-2 sentence explanation → visual.' },
            { step: 'Items 4-6', content: 'Keep energy consistent — vary examples to maintain interest.' },
            { step: 'Bonus Slide', content: 'Overdeliver with one surprise tip readers didn\'t expect.' },
            { step: 'CTA Slide', content: '"Save this for later. Tag someone who needs this."' },
        ]
    },
    {
        name: "The 'Story Arc' Reel Blueprint",
        category: 'Storytelling',
        color: 'violet',
        description: 'Three-act structure keeps viewers watching to the end — best for reels.',
        structure: [
            { step: 'Hook (0-3s)', content: 'Show the resolution first — "I [achieved X] — here is exactly how".' },
            { step: 'Act 1: Setup', content: 'Establish context — who you were before and what you wanted.' },
            { step: 'Act 2: Conflict', content: 'The struggle, failure, or challenge — this is where viewers connect.' },
            { step: 'Act 3: Resolution', content: 'The breakthrough, result, or lesson learned.' },
            { step: 'Mic Drop CTA', content: 'End on your strongest line — then one clear action to take.' },
        ]
    },
];

// Add personalised blueprint based on account's dominant content type
function buildPersonalBlueprint(meta: { category: string; biography: string; postTypeBreakdown: any; avgLikes: number; topHashtags: string[] }) {
    const { reels, images, carousels } = meta.postTypeBreakdown;
    const total = reels + images + carousels || 1;
    const dominant = reels / total > 0.5 ? 'Reels' : carousels / total > 0.4 ? 'Carousels' : 'Images';
    const niche = meta.category || 'Creator';
    const tags = meta.topHashtags.slice(0, 3).join(', ') || '#content #growth';
    return {
        name: `Your Signature ${dominant} Blueprint`,
        category: 'Personalised',
        color: 'emerald',
        description: `Built specifically for a ${niche} account that averages ${meta.avgLikes.toLocaleString()} likes. Uses your top hashtags: ${tags}.`,
        structure: [
            { step: 'Opening Hook', content: `Start with a statement that directly calls out ${niche.toLowerCase()} audiences. Use your voice — don't sound generic.` },
            { step: 'Your Unique Angle', content: `What do YOU know that others in ${niche.toLowerCase()} don't talk about? Lead with that.` },
            { step: 'Proof Point', content: 'Share a real stat, milestone, or moment from your journey — specificity builds trust.' },
            { step: 'Core Value', content: `Deliver the core takeaway. This is what your audience should remember when they stop scrolling.` },
            { step: 'Hashtag Strategy', content: `Use your proven tags: ${tags} — plus 2-3 mid-tier (100k-500k reach) tags relevant to this post.` },
            { step: 'CTA', content: `Ask a question related to ${niche.toLowerCase()} that your audience can answer in one word — maximises comment rate.` },
        ],
    };
}

// Same category map for blueprint personalisation
const CAT_MAP: Record<string, string> = {
    'soccer player': 'Athlete', 'football player': 'Athlete', 'basketball player': 'Athlete',
    'tennis player': 'Athlete', 'professional sports': 'Athlete', 'sports & recreation': 'Athlete',
    'athlete': 'Athlete', 'sport': 'Athlete', 'golfer': 'Athlete', 'boxer': 'Athlete',
    'musical artist': 'Musician', 'musician': 'Musician', 'singer': 'Musician', 'rapper': 'Musician',
    'model': 'Model', 'fashion model': 'Model', 'actor': 'Actor', 'comedian': 'Comedian',
};

function resolveNiche(category: string, biography: string): string {
    const catLower = category.toLowerCase();
    for (const [key, val] of Object.entries(CAT_MAP)) {
        if (catLower.includes(key)) return val;
    }
    const bio = biography;
    if (/⚽|🏀|🏈|⚾|🎾/.test(bio) || bio.toLowerCase().includes('football') || bio.toLowerCase().includes('soccer')) return 'Athlete';
    if (/🎵|🎶|🎤/.test(bio) || bio.toLowerCase().includes('music') || bio.toLowerCase().includes('singer')) return 'Musician';
    return category || 'Content Creator';
}

export async function GET(req: NextRequest) {
    const username = req.nextUrl.searchParams.get('u');
    let blueprints = [...UNIVERSAL_BLUEPRINTS];

    if (username) {
        try {
            const meta = await fetchProfileMeta(username);
            const niche = resolveNiche(meta.category, meta.biography);
            const personalBlueprint = buildPersonalBlueprint({ ...meta, category: niche });
            blueprints = [personalBlueprint, ...UNIVERSAL_BLUEPRINTS];
        } catch (e) {
            console.warn('Blueprint personalisation failed:', e);
        }
    }

    return NextResponse.json(blueprints);
}
