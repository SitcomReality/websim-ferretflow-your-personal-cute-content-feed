export default {
    // Number of posts to load in each batch
    batchSize: 3,
    
    // Types of content the AI will generate
    contentTypes: [
        'cute animals', 
        'funny pets', 
        'baby animals', 
        'animal memes',
        'adorable ferrets',
        'playful animals',
        'animal friends',
        'sleepy pets'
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
    loadDelay: 800
};

