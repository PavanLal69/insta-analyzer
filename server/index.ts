import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import { generateMockProfile, generateMockPosts } from './lib/mock-instagram';
import {
    calculateProfileScore,
    generateBestTimeHeatmap,
    forecastGrowth,
    identifyViralPosts,
    auditProfile
} from './lib/analytics';
import {
    generateContentIdeas,
    generateHashtags,
    generateDailyTasks,
    generatePostBlueprints
} from './lib/ai-prompts';

dotenv.config();

const app = express();
const port = process.env.PORT || 3001;

app.use(cors());
app.use(express.json());

// API Routes
app.get('/api/health', (req, res) => {
    res.json({ status: 'ok' });
});

app.post('/api/analyze', (req, res) => {
    const { username } = req.body;
    if (!username) return res.status(400).json({ error: 'Username is required' });

    const profile = generateMockProfile(username);
    const posts = generateMockPosts(username);
    const score = calculateProfileScore(profile, posts);
    const audit = auditProfile(profile);

    res.json({ username, profile, posts, score, audit });
});

app.get('/api/profile/:username', (req, res) => {
    const { username } = req.params;
    const profile = generateMockProfile(username);
    res.json(profile);
});

app.get('/api/posts/:username', (req, res) => {
    const { username } = req.params;
    const posts = generateMockPosts(username);
    res.json(posts);
});

app.post('/api/competitors', (req, res) => {
    const { usernames } = req.body;
    if (!Array.isArray(usernames)) return res.status(400).json({ error: 'Usernames array required' });

    const comparison = usernames.map(u => {
        const p = generateMockProfile(u);
        const posts = generateMockPosts(u, 5);
        return {
            username: u,
            followers: p.followers,
            engagementRate: p.engagementRate,
            avgLikes: p.avgLikes,
            growthRate: p.growthRate,
            topPosts: posts.slice(0, 3)
        };
    });

    res.json(comparison);
});

app.get('/api/hashtags', (req, res) => {
    const niche = (req.query.niche as string) || 'lifestyle';
    const hashtags = generateHashtags(niche);
    res.json(hashtags);
});

app.get('/api/content-ideas', (req, res) => {
    const niche = (req.query.niche as string) || 'lifestyle';
    const ideas = generateContentIdeas(niche);
    res.json(ideas);
});

app.get('/api/best-time/:username', (req, res) => {
    const { username } = req.params;
    const posts = generateMockPosts(username, 30);
    const heatmap = generateBestTimeHeatmap(posts);
    res.json(heatmap);
});

app.get('/api/daily-tasks/:username', (req, res) => {
    const { username } = req.params;
    const tasks = generateDailyTasks(username);
    res.json(tasks);
});

app.get('/api/forecast/:username', (req, res) => {
    const { username } = req.params;
    const profile = generateMockProfile(username);
    const followerForecast = forecastGrowth(profile.followers, 30, profile.growthRate);
    res.json({ followerForecast });
});

app.get('/api/blueprints', (req, res) => {
    const blueprints = generatePostBlueprints();
    res.json(blueprints);
});

app.get('/api/viral/:username', (req, res) => {
    const { username } = req.params;
    const posts = generateMockPosts(username, 20);
    const viralPosts = identifyViralPosts(posts);
    res.json(viralPosts);
});

app.listen(port, () => {
    console.log(`Server running on port ${port}`);
});
