import { NextRequest, NextResponse } from 'next/server';
import { generateMockProfile } from '@/server/lib/mock-instagram';
import { fetchRealProfile, hasApiKey } from '@/server/lib/instagram-real';

export async function GET(_req: NextRequest, { params }: { params: Promise<{ username: string }> }) {
    const { username } = await params;
    if (hasApiKey()) {
        try {
            const profile = await fetchRealProfile(username);
            return NextResponse.json(profile);
        } catch { /* fall through */ }
    }
    return NextResponse.json(generateMockProfile(username));
}
