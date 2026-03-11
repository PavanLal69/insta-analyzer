import { NextRequest, NextResponse } from 'next/server';
import { generateMockProfile } from '@/server/lib/mock-instagram';
import { forecastGrowth } from '@/server/lib/analytics';
import { fetchRealProfile, hasApiKey } from '@/server/lib/instagram-real';

export async function GET(_req: NextRequest, { params }: { params: Promise<{ username: string }> }) {
    const { username } = await params;
    let profile;
    if (hasApiKey()) {
        try { profile = await fetchRealProfile(username); } catch { profile = generateMockProfile(username); }
    } else {
        profile = generateMockProfile(username);
    }
    const followerForecast = forecastGrowth(profile.followers, 30, profile.growthRate);
    return NextResponse.json({ followerForecast });
}
