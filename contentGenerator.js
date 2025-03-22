import config from './config.js';
import preferenceLearner from './preferenceLearner.js';

/**
 * Generates content for the feed using AI
 */
const contentGenerator = {
    // Tracking already generated content to avoid duplicates
    generatedPrompts: new Set(),
    
    /**
     * Generate a batch of posts
     * @param {Number} count How many posts to generate
     * @param {Object} userPreferences User preference data
     * @returns {Array} Array of post objects
     */
    async generateBatch(count, userPreferences) {
        const posts = [];
        
        // Get personalized categories based on user preferences
        const personalizedCategories = preferenceLearner.getPersonalizedCategories(userPreferences);
        
        // Create promises for all posts to generate them in parallel
        const postPromises = [];
        for (let i = 0; i < count; i++) {
            postPromises.push(this.generateSinglePost(userPreferences, personalizedCategories));
        }
        
        // Wait for all posts to be generated
        const results = await Promise.all(postPromises);
        return results;
    },
    
    /**
     * Generate a single post
     * @param {Object} userPreferences User preference data
     * @param {Array} personalizedCategories Weighted categories
     * @returns {Object} A post object
     */
    async generateSinglePost(userPreferences, personalizedCategories) {
        // Choose a content category - mix of personalized and pre-defined
        const category = this.selectCategory(personalizedCategories);
        
        // Generate the image prompt based on category
        const imagePrompt = await this.createImagePrompt(category, userPreferences);
        
        // Generate the actual image using AI
        const imageResult = await this.generateImage(imagePrompt, userPreferences);
        
        // Generate a caption for the image
        const caption = await this.generateCaption(imagePrompt, category);
        
        // Extract attributes from the content
        const attributes = this.extractAttributes(imagePrompt);
        
        // Create a style suggestion based on preferences
        const style = this.suggestStyle(userPreferences);
        
        return {
            imageUrl: imageResult.url,
            aspectRatio: imageResult.aspectRatio,
            caption,
            category,
            style,
            attributes,
            prompt: imagePrompt,
            userRating: null
        };
    },
    
    /**
     * Select a content category based on personalized categories and predefined ones
     */
    selectCategory(personalizedCategories) {
        // Use personalization if available, otherwise use defaults
        if (personalizedCategories.length > 0 && Math.random() < 0.7) {
            // 70% chance to use personalized category
            const totalWeight = personalizedCategories.reduce((sum, item) => sum + item.weight, 0);
            const randomValue = Math.random() * totalWeight;
            
            let cumulativeWeight = 0;
            for (const item of personalizedCategories) {
                cumulativeWeight += item.weight;
                if (randomValue <= cumulativeWeight) {
                    return item.category;
                }
            }
        }
        
        // Fallback to random category from config
        const randomIndex = Math.floor(Math.random() * config.contentTypes.length);
        return config.contentTypes[randomIndex];
    },
    
    /**
     * Create a detailed prompt for image generation
     */
    async createImagePrompt(category, userPreferences) {
        // Analyze preferences to find attributes the user likes
        const preferredAttributes = this.extractPreferredAttributes(userPreferences);
        
        // Build a base prompt using the category
        let basePrompt = `A ${category}`;
        
        // Add preferred attributes if available
        if (preferredAttributes.length > 0) {
            // Select 1-2 random attributes to incorporate
            const shuffled = [...preferredAttributes].sort(() => 0.5 - Math.random());
            const selected = shuffled.slice(0, Math.min(2, shuffled.length));
            
            basePrompt += ` with ${selected.join(' and ')}`;
        }
        
        // Add some randomness to avoid duplicates
        const randomDetails = this.getRandomDetails();
        basePrompt += `, ${randomDetails}`;
        
        // Add quality modifiers
        basePrompt += ', high quality, cute, appealing, detailed';
        
        // Ensure prompt is unique
        if (this.generatedPrompts.has(basePrompt)) {
            basePrompt += `, variation ${Date.now().toString().slice(-4)}`;
        }
        this.generatedPrompts.add(basePrompt);
        
        return basePrompt;
    },
    
    /**
     * Generate an image using AI
     */
    async generateImage(prompt, userPreferences) {
        try {
            // Choose a random aspect ratio from available options
            const aspectRatios = ["1:1", "4:3", "3:4", "16:9", "9:16"];
            const aspectRatio = aspectRatios[Math.floor(Math.random() * aspectRatios.length)];
            
            // Use a consistent seed for similar prompts to reduce redundancy
            const seed = Math.abs(this.hashString(prompt) % 1000);
            
            // Get style preference from config
            const style = this.suggestStyle(userPreferences);
            
            // Add style to prompt if it's not already included
            let enhancedPrompt = prompt;
            if (style && !prompt.toLowerCase().includes(style.toLowerCase())) {
                enhancedPrompt += `, ${style} style`;
            }
            
            // Generate image using LLM-calls capability
            const result = await websim.imageGen({
                prompt: enhancedPrompt,
                aspect_ratio: aspectRatio,
                seed: seed
            });
            
            return { url: result.url, aspectRatio };
        } catch (error) {
            console.error('Error generating image:', error);
            // Fallback to placeholder image
            return { 
                url: `https://picsum.photos/seed/${Date.now()}/400/400`,
                aspectRatio: "1:1"
            };
        }
    },
    
    /**
     * Simple string hashing function for consistent seeds
     */
    hashString(str) {
        let hash = 0;
        for (let i = 0; i < str.length; i++) {
            const char = str.charCodeAt(i);
            hash = ((hash << 5) - hash) + char;
            hash = hash & hash; // Convert to 32bit integer
        }
        return hash;
    },
    
    /**
     * Generate a caption for the image
     */
    async generateCaption(imagePrompt, category) {
        try {
            const completion = await websim.chat.completions.create({
                messages: [
                    {
                        role: "system",
                        content: `You are a caption generator for a social media feed focused on cute and funny content. 
Generate a single short caption (${config.captionSettings.minLength}-${config.captionSettings.maxLength} characters) that is ${config.captionSettings.style}. 
Respond with just the caption text and nothing else.`
                    },
                    {
                        role: "user",
                        content: `Create a caption for this image: ${imagePrompt}
The image is in the category: ${category}
Make it engaging and shareable.`
                    }
                ]
            });
            
            return completion.content;
        } catch (error) {
            console.error('Error generating caption:', error);
            // Fallback to simple caption
            return `A delightful ${category} that will make your day!`;
        }
    },
    
    /**
     * Extract preferred attributes from user preferences
     */
    extractPreferredAttributes(userPreferences) {
        const attributes = [];
        
        // Extract from loved categories
        userPreferences.lovedCategories.forEach(item => {
            if (item.attributes) {
                Object.keys(item.attributes).forEach(attr => {
                    if (!attributes.includes(attr)) {
                        attributes.push(attr);
                    }
                });
            }
        });
        
        // If we don't have enough, also extract from liked categories
        if (attributes.length < 3) {
            userPreferences.likedCategories.forEach(item => {
                if (item.attributes) {
                    Object.keys(item.attributes).forEach(attr => {
                        if (!attributes.includes(attr)) {
                            attributes.push(attr);
                        }
                    });
                }
            });
        }
        
        return attributes;
    },
    
    /**
     * Extract potential attributes from a prompt
     */
    extractAttributes(prompt) {
        const attributes = {};
        
        // Simple keyword extraction
        const keywords = [
            'cute', 'funny', 'baby', 'playful', 'sleeping', 'fluffy', 
            'tiny', 'colorful', 'happy', 'sad', 'surprised', 'excited',
            'ferret', 'cat', 'dog', 'bunny', 'puppy', 'kitten'
        ];
        
        keywords.forEach(keyword => {
            if (prompt.toLowerCase().includes(keyword)) {
                attributes[keyword] = true;
            }
        });
        
        return attributes;
    },
    
    /**
     * Get random details to make image prompts unique
     */
    getRandomDetails() {
        const details = [
            'natural lighting',
            'soft focus',
            'vibrant colors',
            'in a cozy setting',
            'with a playful expression',
            'in a natural habitat',
            'with big expressive eyes',
            'with a quirky pose',
            'looking directly at the camera',
            'in a heartwarming scene',
            'with a blurred background',
            'with soft pastel colors',
            'with a funny expression',
            'caught in a candid moment',
            'in a whimsical setting'
        ];
        
        return details[Math.floor(Math.random() * details.length)];
    },
    
    /**
     * Suggest a content style based on user preferences
     */
    suggestStyle(userPreferences) {
        const styles = [
            'photorealistic',
            'cartoon',
            'watercolor',
            'comic',
            'digital art',
            'hand-drawn'
        ];
        
        // See if user has a preferred style from previous interactions
        let preferredStyle = null;
        
        if (userPreferences.lovedCategories.length > 0) {
            const mostLoved = userPreferences.lovedCategories[0];
            if (mostLoved.style) {
                preferredStyle = mostLoved.style;
            }
        }
        
        // Return preferred style or random one
        return preferredStyle || styles[Math.floor(Math.random() * styles.length)];
    },
    
    /**
     * Suggests image enhancement options based on the prompt and user preferences
     */
    suggestEnhancements(prompt, userPreferences) {
        const options = [];
        
        // Check if the image might benefit from various enhancements
        if (prompt.includes('colorful') || prompt.includes('vibrant')) {
            options.push('vibrance');
        }
        
        if (prompt.includes('details') || prompt.includes('detailed')) {
            options.push('sharpen');
        }
        
        // Add style variations based on user preferences
        if (userPreferences.lovedCategories.length > 0) {
            const preferredStyles = userPreferences.lovedCategories
                .filter(item => item.style)
                .map(item => item.style);
                
            if (preferredStyles.length > 0) {
                // Suggest the most common loved style
                const styleCount = {};
                preferredStyles.forEach(style => {
                    styleCount[style] = (styleCount[style] || 0) + 1;
                });
                
                const topStyle = Object.entries(styleCount)
                    .sort((a, b) => b[1] - a[1])[0][0];
                    
                options.push(`style:${topStyle}`);
            }
        }
        
        return options;
    }
};

export default contentGenerator;