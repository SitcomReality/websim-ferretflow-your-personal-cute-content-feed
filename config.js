export default {
    // Number of posts to load in each batch
    batchSize: 4,
    
    // Types of content the AI will generate
    contentTypes: [
        'cute animals', 
        'funny pets', 
        'baby animals', 
        'animal memes',
        'adorable ferrets',
        'playful animals',
        'animal friends',
        'sleepy pets',
        'tiny animals',
        'animals with toys',
        'curious animals',
        'surprised animals'
    ],
    
    // Captions style settings
    captionSettings: {
        minLength: 20,
        maxLength: 100,
        style: 'humorous and heartwarming'
    },
    
    // User preference learning rate (0-1)
    // Higher means the system adapts faster to user preferences
    learningRate: 0.3,
    
    // How many posts to remember for preference learning
    historySize: 20,
    
    // Initial delay before loading more content (ms)
    loadDelay: 800,
    
    // Enable content diversity to prevent repetition
    diversitySettings: {
        enabled: true,
        minStyleVariation: 0.3  // 0-1, higher means more style variation
    },
    
    // New settings for content enhancement
    enhancementOptions: {
        defaultImageQuality: 'high',
        enableAutoEnhance: true,
        allowedStyles: ['photorealistic', 'cartoon', 'watercolor', 'comic', 'digital art', 'hand-drawn', 'pixel art', 'anime']
    },
    
    // Social sharing settings
    sharingSettings: {
        enabled: true,
        platforms: ['clipboard', 'twitter', 'facebook', 'pinterest']
    },
    
    // Accessibility settings
    accessibility: {
        enableReducedMotion: false,
        highContrastMode: false,
        largeText: false
    },
    
    // Offline mode settings
    offlineMode: {
        enabled: true,
        maxCachedPosts: 30
    }
};