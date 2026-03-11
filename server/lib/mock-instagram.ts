export interface MockProfile {
  username: string;
  fullName: string;
  profilePicUrl: string;
  followers: number;
  following: number;
  posts: number;
  accountAgeDays: number;
  engagementRate: number;
  avgLikes: number;
  avgComments: number;
  growthRate: number;
  postingFrequency: number;
  /** true when only basic profile info is available (no post data) */
  isPartial?: boolean;
  demographics: {
    labels: string[];
    values: number[];
  };
  activeHours: number[];
}

export interface MockPost {
  id: string;
  type: 'image' | 'video' | 'reel' | 'carousel';
  timestamp: string;
  url: string;
  thumbnail: string;
  likes: number;
  comments: number;
  shares: number;
  saves: number;
  reach: number;
  engagementRate: number;
  viralScore: number;
  score: number;
  aiInsights: {
    captionEffectiveness: number;
    hookQuality: number;
    hashtagPerformance: number;
    visualQuality: number;
    suggestions: {
      caption: string;
      hook: string;
      cta: string;
      hashtags: string[];
    };
  };
}

const seededRandom = (seed: string) => {
  let h = 0;
  for (let i = 0; i < seed.length; i++) {
    h = Math.imul(31, h) + seed.charCodeAt(i) | 0;
  }
  return () => {
    // Use unsigned right-shift (>>>) to keep h positive, preventing negative outputs
    h = (Math.imul(48271, h) >>> 0) % 2147483647;
    return h / 2147483647;
  };
};

export const generateMockProfile = (username: string): MockProfile => {
  const rng = seededRandom(username);
  const followers = Math.floor(rng() * 500000) + 1000;
  
  return {
    username,
    fullName: username.charAt(0).toUpperCase() + username.slice(1) + " Professional",
    profilePicUrl: `https://api.dicebear.com/7.x/avataaars/svg?seed=${username}`,
    followers,
    following: Math.floor(rng() * 2000),
    posts: Math.floor(rng() * 500) + 50,
    accountAgeDays: Math.floor(rng() * 1000) + 100,
    engagementRate: rng() * 5 + 1,
    avgLikes: Math.floor(followers * (rng() * 0.05 + 0.01)),
    avgComments: Math.floor(followers * (rng() * 0.005 + 0.001)),
    growthRate: rng() * 2 - 0.5,
    postingFrequency: rng() * 1.5 + 0.5,
    demographics: {
      labels: ["USA", "Brazil", "India", "UK", "Germany"],
      values: [35, 20, 15, 10, 20].map(v => v + (rng() * 10 - 5))
    },
    activeHours: Array.from({ length: 24 }, () => rng() * 100)
  };
};

export const generateMockPosts = (username: string, count: number = 10): MockPost[] => {
  const rng = seededRandom(username + "_posts");
  const profile = generateMockProfile(username);

  return Array.from({ length: count }, (_, i) => {
    const likes = Math.floor(profile.avgLikes * (rng() * 0.4 + 0.8));
    const comments = Math.floor(profile.avgComments * (rng() * 0.4 + 0.8));
    const shares = Math.floor(likes * (rng() * 0.1));
    const saves = Math.floor(likes * (rng() * 0.2));
    const engagementRate = (likes + comments) / profile.followers * 100;
    
    return {
      id: `post_${i}`,
      type: rng() > 0.7 ? 'reel' : 'image',
      timestamp: new Date(Date.now() - i * 86400000 * (rng() * 2 + 0.5)).toISOString(),
      url: `https://instagram.com/p/${username}_${i}`,
      thumbnail: `https://picsum.photos/seed/${username}_${i}/400/400`,
      likes,
      comments,
      shares,
      saves,
      reach: likes * (rng() * 10 + 5),
      engagementRate,
      viralScore: rng() * 10,
      score: rng() * 10,
      aiInsights: {
        captionEffectiveness: rng() * 10,
        hookQuality: rng() * 10,
        hashtagPerformance: rng() * 10,
        visualQuality: rng() * 10,
        suggestions: {
          caption: "This caption is engaging but could use more storytelling.",
          hook: "Try starting with a question instead of a statement.",
          cta: "Ask your followers to 'Save for later' explicitly.",
          hashtags: ["#growth", "#instagram", "#marketing", "#contentcreator"]
        }
      }
    };
  });
};
