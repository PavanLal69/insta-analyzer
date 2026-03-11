import { MockProfile, MockPost } from './mock-instagram';

export const calculateProfileScore = (profile: MockProfile, posts: MockPost[]): number => {
    // Score from 0-100 based on various metrics
    const erScore = Math.min(profile.engagementRate * 10, 40); // Max 40 points for ER
    const consistencyScore = Math.min(profile.postingFrequency * 10, 20); // Max 20 points for frequency
    const growthScore = Math.min((profile.growthRate + 1) * 10, 20); // Max 20 points for growth

    const avgPostScore = posts.length > 0
        ? (posts.reduce((sum, p) => sum + p.score, 0) / posts.length) * 2
        : 10; // Max 20 points for post quality

    return Math.floor(erScore + consistencyScore + growthScore + avgPostScore);
};

export const generateBestTimeHeatmap = (posts: MockPost[]): number[][] => {
    // Returns 7x24 grid (Day x Hour)
    const grid = Array.from({ length: 7 }, () => Array(24).fill(0));

    // In a real app, this would analyze when followers interact.
    // Here we use post performance + some random bias for "ideal" times.
    posts.forEach(post => {
        const date = new Date(post.timestamp);
        const day = date.getDay();
        const hour = date.getHours();
        grid[day][hour] += post.engagementRate;
    });

    // Normalize and add "global" best times (e.g. evenings/weekends)
    for (let d = 0; d < 7; d++) {
        for (let h = 0; h < 24; h++) {
            const globalBias = (h >= 17 && h <= 21) ? 20 : (h >= 9 && h <= 11) ? 10 : 0;
            grid[d][h] = Math.min((grid[d][h] * 5) + globalBias + (Math.random() * 5), 100);
        }
    }

    return grid;
};

export const forecastGrowth = (current: number, days: number, rate: number): number[] => {
    const forecast = [current];
    let val = current;
    for (let i = 1; i <= days; i++) {
        val = val * (1 + (rate / 100) / 30); // Monthly rate to daily
        forecast.push(Math.floor(val));
    }
    return forecast;
};

export const identifyViralPosts = (posts: MockPost[]): MockPost[] => {
    return posts
        .filter(p => p.viralScore > 7)
        .sort((a, b) => b.viralScore - a.viralScore);
};

export const auditProfile = (profile: MockProfile) => {
    return {
        bio: {
            score: 85,
            strengths: ["Clear value proposition", "Good use of keywords"],
            weaknesses: ["No link to newsletter", "Missing location"],
            recommendation: "Add a clear CTA pointing to your latest offer."
        },
        profilePicture: {
            score: 90,
            strengths: ["High contrast", "Clear branding"],
            recommendation: "Consider a version with a more vibrant background."
        },
        feedAesthetic: {
            score: 75,
            strengths: ["Consistent lighting"],
            weaknesses: ["Varying font styles in graphics"],
            recommendation: "Stick to 2-3 brand fonts for all graphics."
        }
    };
};
