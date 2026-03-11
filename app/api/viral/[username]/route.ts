import { NextRequest, NextResponse } from 'next/server';
import { generateMockPosts } from '@/server/lib/mock-instagram';
import { identifyViralPosts } from '@/server/lib/analytics';
import { fetchRealPosts, hasApiKey } from '@/server/lib/instagram-real';

export async function GET(_req: NextRequest, { params }: { params: Promise<{ username: string }> }) {
    const { username } = await params;
    let posts;
    if (hasApiKey()) {
        try { posts = await fetchRealPosts(username, 20); } catch { posts = generateMockPosts(username, 20); }
    } else {
        posts = generateMockPosts(username, 20);
    }
    return NextResponse.json(identifyViralPosts(posts));
}
