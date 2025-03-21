import config from './config.js';

/**
 * Learning system that adapts to user preferences based on interactions
 */
const preferenceLearner = {
    /**
     * Update user preferences based on interaction with a post
     * @param {Object} preferences The current user preferences object
     * @param {Object} post The post that was interacted with
     * @param {String} rating The rating given (love, like, dislike)
     */
    updatePreferences(preferences, post, rating) {
        const { category, style, attributes } = post;
        
        // Get the appropriate category array based on rating
        let targetArray, removeFromArrays;
        
        if (rating === 'love') {
            targetArray = preferences.lovedCategories;
            removeFromArrays = [preferences.likedCategories, preferences.dislikedCategories];
        } else if (rating === 'like') {
            targetArray = preferences.likedCategories;
            removeFromArrays = [preferences.lovedCategories, preferences.dislikedCategories];
        } else if (rating === 'dislike') {
            targetArray = preferences.dislikedCategories;
            removeFromArrays = [preferences.lovedCategories, preferences.likedCategories];
        } else {
            // If rating is null (deselected), remove from all arrays
            removeFromArrays = [
                preferences.lovedCategories,
                preferences.likedCategories,
                preferences.dislikedCategories
            ];
        }
        
        // Add to target array if rating isn't null
        if (rating) {
            this.addPreference(targetArray, { category, style, attributes });
        }
        
        // Remove from other arrays
        removeFromArrays.forEach(array => {
            this.removePreference(array, category);
        });
        
        // Limit the size of preference arrays
        this.prunePreferences(preferences);
        
        return preferences;
    },
    
    /**
     * Add a preference to the specified array
     */
    addPreference(array, { category, style, attributes }) {
        // Check if category already exists
        const existingIndex = array.findIndex(item => item.category === category);
        
        if (existingIndex >= 0) {
            // Update existing entry
            array[existingIndex].count += 1;
            array[existingIndex].lastInteracted = Date.now();
            
            // Merge attributes
            if (attributes) {
                array[existingIndex].attributes = {
                    ...array[existingIndex].attributes,
                    ...attributes
                };
            }
        } else {
            // Add new entry
            array.push({
                category,
                style,
                attributes: attributes || {},
                count: 1,
                lastInteracted: Date.now()
            });
        }
        
        // Sort by count (most interactions first)
        array.sort((a, b) => b.count - a.count);
    },
    
    /**
     * Remove a preference from the specified array
     */
    removePreference(array, category) {
        const index = array.findIndex(item => item.category === category);
        if (index >= 0) {
            array.splice(index, 1);
        }
    },
    
    /**
     * Limit the size of preference arrays to prevent them from growing too large
     */
    prunePreferences(preferences) {
        const { historySize } = config;
        
        // Keep only the most recent/most interacted categories
        preferences.lovedCategories = preferences.lovedCategories.slice(0, historySize);
        preferences.likedCategories = preferences.likedCategories.slice(0, historySize);
        preferences.dislikedCategories = preferences.dislikedCategories.slice(0, historySize);
    },
    
    /**
     * Get personalized content categories based on user preferences
     */
    getPersonalizedCategories(preferences) {
        const result = [];
        
        // Add loved categories with high weight
        preferences.lovedCategories.forEach(item => {
            result.push({
                category: item.category,
                weight: 3 * item.count
            });
        });
        
        // Add liked categories with medium weight
        preferences.likedCategories.forEach(item => {
            result.push({
                category: item.category,
                weight: item.count
            });
        });
        
        // Sort by weight
        result.sort((a, b) => b.weight - a.weight);
        
        return result;
    }
};

export default preferenceLearner;

