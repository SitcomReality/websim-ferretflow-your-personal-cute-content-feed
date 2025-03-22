import config from './config.js';

/**
 * Advanced AI Engine for FerretFlow
 * Provides personalized content recommendations and learning
 */
const aiEngine = {
    /**
     * Generate personalized content recommendations
     * @param {Object} userPreferences - The user's preference data
     * @returns {Promise<string>} - Personalized recommendation
     */
    async generateRecommendation(userPreferences) {
        if (!userPreferences?.lovedCategories?.length) {
            return "Keep interacting with content to get personalized recommendations!";
        }
        
        try {
            const favorites = userPreferences.lovedCategories.map(item => item.category).join(", ");
            
            const completion = await websim.chat.completions.create({
                messages: [
                    {
                        role: "system",
                        content: `You are an AI assistant that provides personalized content recommendations.
Generate a friendly, engaging recommendation (max 120 characters) suggesting new content they might enjoy based on their preferences.
Include one specific recommendation that feels personal and insightful. Be charming and playful in tone.`
                    },
                    {
                        role: "user",
                        content: `My favorite content categories are: ${favorites}. What other content might I enjoy?`
                    }
                ]
            });
            
            return completion.content;
        } catch (error) {
            console.error('AI recommendation error:', error);
            // Fallback recommendations
            const fallbacks = [
                "Based on your likes, you might enjoy more fluffy animal content!",
                "I think you'd love some playful ferret videos next!",
                "Have you tried content with baby animals? I think you'd love it!"
            ];
            return fallbacks[Math.floor(Math.random() * fallbacks.length)];
        }
    },
    
    /**
     * Generate a personalized content journey
     * @param {Object} userPreferences - User preferences
     * @returns {Promise<Object>} - Journey recommendation
     */
    async createContentJourney(userPreferences) {
        try {
            const categories = [...config.contentTypes];
            const lovedCategories = userPreferences.lovedCategories.map(c => c.category);
            
            // Find categories the user hasn't explored yet
            const unexploredCategories = categories.filter(c => 
                !lovedCategories.includes(c) && 
                !userPreferences.likedCategories.map(x => x.category).includes(c) &&
                !userPreferences.dislikedCategories.map(x => x.category).includes(c)
            );
            
            if (unexploredCategories.length === 0) {
                return {
                    type: 'variety',
                    title: 'Mix It Up!',
                    description: 'Try some content with different styles and themes to broaden your experience!',
                    categories: this.getRandomItems(categories, 3)
                };
            }
            
            return {
                type: 'discovery',
                title: 'New Discoveries',
                description: 'Here are some categories you might enjoy exploring next!',
                categories: this.getRandomItems(unexploredCategories, 3)
            };
        } catch (error) {
            console.error('Journey creation error:', error);
            return {
                type: 'fallback',
                title: 'Popular Categories',
                description: 'These popular categories might brighten your day!',
                categories: this.getRandomItems(config.contentTypes, 3)
            };
        }
    },
    
    /**
     * Generate style suggestions based on user preferences
     * @param {Object} userPreferences - User preferences
     * @returns {Promise<Array>} - Style suggestions
     */
    async generateStyleSuggestions(userPreferences) {
        const styleOptions = config.enhancementOptions.allowedStyles;
        const userStyles = userPreferences.lovedCategories
            .map(item => item.style)
            .filter(Boolean);
        
        const preferredStyles = [...new Set(userStyles)];
        const otherStyles = styleOptions.filter(style => !preferredStyles.includes(style));
        
        // Return a mix of preferred and new styles
        return [
            ...this.getRandomItems(preferredStyles, Math.min(2, preferredStyles.length)),
            ...this.getRandomItems(otherStyles, 3 - Math.min(2, preferredStyles.length))
        ];
    },
    
    /**
     * Get random items from array
     * @param {Array} array - Source array
     * @param {Number} count - Number of items to get
     * @returns {Array} - Random items
     */
    getRandomItems(array, count) {
        const shuffled = [...array].sort(() => 0.5 - Math.random());
        return shuffled.slice(0, count);
    },
    
    /**
     * Generate content with specific style
     * @param {String} category - Content category
     * @param {String} style - Visual style
     * @returns {Promise<Object>} - Generated content
     */
    async generateStyledContent(category, style) {
        try {
            const prompt = `A ${category} in ${style} style, high quality, detailed, appealing`;
            
            const result = await websim.imageGen({
                prompt: prompt,
                aspect_ratio: "1:1",
                seed: Math.floor(Math.random() * 1000)
            });
            
            return {
                imageUrl: result.url,
                aspectRatio: "1:1",
                caption: `A delightful ${category} in ${style} style!`,
                category,
                style,
                attributes: {},
                prompt,
                userRating: null
            };
        } catch (error) {
            console.error('Style generation error:', error);
            // Fallback to standard content
            return null;
        }
    },
    
    /**
     * Extract emotional tone from a post
     * @param {Object} post - The post to analyze
     * @returns {Promise<Object>} - Emotional analysis
     */
    async analyzeEmotionalTone(post) {
        try {
            const completion = await websim.chat.completions.create({
                messages: [
                    {
                        role: "system",
                        content: `You analyze the emotional tone of content.
Respond with JSON following this schema and no other text:
{
  "primaryEmotion": string,
  "emotionScore": number,
  "engagement": number
}
primaryEmotion should be one of: "joy", "surprise", "amusement", "contentment", "awe", "calm"
emotionScore and engagement should be from 1-10.`
                    },
                    {
                        role: "user",
                        content: `Analyze this content prompt and caption:
Prompt: ${post.prompt}
Caption: ${post.caption}`
                    }
                ],
                json: true
            });
            
            return JSON.parse(completion.content);
        } catch (error) {
            console.error('Emotional analysis error:', error);
            return {
                primaryEmotion: "joy",
                emotionScore: 7,
                engagement: 6
            };
        }
    }
};

export default aiEngine;