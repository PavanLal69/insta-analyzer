const BASE_URL = '/api';

export async function fetchWithUsername(endpoint: string, username: string) {
    const response = await fetch(`${BASE_URL}/${endpoint}/${username}`);
    if (!response.ok) throw new Error(`Failed to fetch from ${endpoint}`);
    return response.json();
}

export async function postAnalyze(username: string) {
    const response = await fetch(`${BASE_URL}/analyze`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username })
    });
    if (!response.ok) throw new Error('Failed to analyze');
    return response.json();
}

export async function fetchNicheData(endpoint: string, niche: string) {
    const response = await fetch(`${BASE_URL}/${endpoint}?niche=${niche}`);
    if (!response.ok) throw new Error(`Failed to fetch from ${endpoint}`);
    return response.json();
}

export async function postCompetitors(usernames: string[]) {
    const response = await fetch(`${BASE_URL}/competitors`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ usernames })
    });
    if (!response.ok) throw new Error('Failed to fetch competitors');
    return response.json();
}
