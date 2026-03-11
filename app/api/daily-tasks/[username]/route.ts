import { NextRequest, NextResponse } from 'next/server';
import { generateDailyTasks } from '@/server/lib/ai-prompts';

export async function GET(_req: NextRequest, { params }: { params: Promise<{ username: string }> }) {
    const { username } = await params;
    return NextResponse.json(generateDailyTasks(username));
}
