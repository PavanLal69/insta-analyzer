export const generateContentIdeas = (niche: string) => {
    return [
        { type: 'reel', title: 'Day in the life of a ' + niche, hook: 'Think you know what a ' + niche + ' does? Think again.', structure: 'Fast cuts → Behind the scenes → Key takeaway' },
        { type: 'carousel', title: '5 Tools for every ' + niche, hook: 'Stop wasting time. Use these 5 tools instead.', structure: 'Tool 1 → Tool 2 → Tool 3 → Tool 4 → Tool 5' },
        { type: 'image', title: 'Why I started ' + niche, hook: '3 years ago, I was lost. Here is what changed.', structure: 'Old photo → Story text → Motivation call to action' }
    ];
};

export const generateHashtags = (niche: string) => {
    return [
        { tag: '#' + niche.replace(/\s/g, ''), difficulty: 'High', reach: '1M+' },
        { tag: '#' + niche.replace(/\s/g, '') + 'tips', difficulty: 'Medium', reach: '500k' },
        { tag: '#' + niche.replace(/\s/g, '') + 'community', difficulty: 'Medium', reach: '200k' },
        { tag: '#instagram' + niche.replace(/\s/g, ''), difficulty: 'Low', reach: '50k' },
        { tag: '#viral' + niche.replace(/\s/g, ''), difficulty: 'Low', reach: '10k' }
    ];
};

export const generateDailyTasks = (username: string) => {
    return [
        { task: "Reply to top 5 comments on your latest post", type: "Engagement" },
        { task: "Post a story showing a 'sneak peek' of tomorrow's content", type: "Content" },
        { task: "Analyze 3 competitors and note their top-performing hook", type: "Research" },
        { task: "Update your bio link to the latest campaign", type: "Profile" }
    ];
};

export const generatePostBlueprints = () => {
    return [
        {
            name: "The '3 Mistakes' Blueprint",
            structure: [
                { step: "Hook", content: "3 mistakes every beginner in [Niche] makes." },
                { step: "Mistake 1", content: "Doing X instead of Y." },
                { step: "Mistake 2", content: "Expecting results without Z." },
                { step: "Mistake 3", content: "Ignoring the power of A." },
                { step: "CTA", content: "Follow for more [Niche] tips!" }
            ]
        }
    ];
};
