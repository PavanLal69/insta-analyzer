import { NextRequest, NextResponse } from 'next/server';
import { generateMockPosts } from '@/server/lib/mock-instagram';
import { fetchRealPosts, hasApiKey } from '@/server/lib/instagram-real';

export async function GET(_req: NextRequest, { params }: { params: Promise<{ username: string }> }) {
    const { username } = await params;
    if (hasApiKey()) {
        try {
            const posts = await fetchRealPosts(username);
            return NextResponse.json(posts);
        } catch { /* fall through */ }
    }
    return NextResponse.json(generateMockPosts(username));
}
