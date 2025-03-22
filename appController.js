import config from './config.js';
import contentGenerator from './contentGenerator.js';
import preferenceLearner from './preferenceLearner.js';
import aiEngine from './aiEngine.js';
import userJourney from './userJourney.js';
import socialFeatures from './socialFeatures.js';
import notificationSystem from './notificationSystem.js';
import appState from './appState.js';

/**
 * Main application controller for FerretFlow
 * Coordinates between different systems
 */
const appController = {
    /**
     * Initialize the application
     */
    async initialize() {
        // Initialize notification system
        await notificationSystem.initialize();
        
        // Check for shared content
        const sharedContent = socialFeatures.parseSharedContent();
        if (sharedContent) {
            this.handleSharedContent(sharedContent);
        }
        
        // Update user streak
        const stats = userJourney.updateDailyStreak(appState.getState().stats);
        appState.updateState('stats', stats);
        
        // Generate daily challenges
        const challenges = userJourney.generateDailyChallenges(
            appState.getState().userPreferences
        );
        appState.updateState('dailyChallenges', challenges);
        
        // Calculate user level
        const userLevel = userJourney.getUserLevel(stats.interactions);
        appState.updateState('userLevel', userLevel);
        
        // Show welcome back notification if applicable
        if (stats.dailyStreak > 1) {
            const streakText = `You're on a ${stats.dailyStreak}-day streak!`;
            notificationSystem.showWelcomeBackNotification(streakText);
        }
        
        // Create content journey
        this.generateContentJourney();
        
        // Check for achievements
        this.checkForAchievements();
    },
    
    /**
     * Generate initial content batch
     * @param {Number} batchSize - Number of items to generate
     * @returns {Promise<Array>} Generated content
     */
    async generateInitialContent(batchSize = config.batchSize) {
        try {
            const preferences = appState.getState().userPreferences;
            const initialPosts = await contentGenerator.generateBatch(
                batchSize, 
                preferences
            );
            
            // Mark posts as new for animation
            initialPosts.forEach(post => {
                post.isNew = true;
                post.loaded = false;
            });
            
            // Update app state
            appState.updateState('feed', initialPosts);
            
            // Update posts viewed counter
            const stats = appState.getState().stats;
            stats.postsViewed = initialPosts.length;
            appState.updateState('stats', stats);
            
            return initialPosts;
        } catch (error) {
            console.error('Error generating initial content:', error);
            throw error;
        }
    },
    
    /**
     * Generate more content
     * @param {Number} batchSize - Number of items to generate
     * @returns {Promise<Array>} New content batch
     */
    async generateMoreContent(batchSize = config.batchSize) {
        try {
            const preferences = appState.getState().userPreferences;
            const currentFeed = appState.getState().feed;
            
            // Generate new content
            const newPosts = await contentGenerator.generateBatch(
                batchSize, 
                preferences
            );
            
            // Mark posts as new for animation
            newPosts.forEach(post => {
                post.isNew = true;
                post.loaded = false;
            });
            
            // Update feed
            const updatedFeed = [...currentFeed, ...newPosts];
            appState.updateState('feed', updatedFeed);
            
            // Update posts viewed counter
            const stats = appState.getState().stats;
            stats.postsViewed = updatedFeed.length;
            appState.updateState('stats', stats);
            
            return newPosts;
        } catch (error) {
            console.error('Error generating more content:', error);
            throw error;
        }
    },
    
    /**
     * Handle user rating a post
     * @param {Object} post - The post being rated
     * @param {String} rating - Rating value (love, like, dislike)
     */
    handlePostRating(post, rating) {
        // Get current state
        const state = appState.getState();
        const preferences = state.userPreferences;
        const stats = state.stats;
        
        // If already selected the same rating, unselect
        if (post.userRating === rating) {
            post.userRating = null;
        } else {
            post.userRating = rating;
            // Increment interactions counter
            stats.interactions++;
        }
        
        // Update user preferences based on interaction
        const updatedPreferences = preferenceLearner.updatePreferences(
            preferences,
            post,
            rating
        );
        
        // Update favorite category
        if (updatedPreferences.lovedCategories.length > 0) {
            stats.favoriteCategory = updatedPreferences.lovedCategories[0].category;
        } else if (updatedPreferences.likedCategories.length > 0) {
            stats.favoriteCategory = updatedPreferences.likedCategories[0].category;
        } else {
            stats.favoriteCategory = "Still discovering...";
        }
        
        // Update state
        appState.updateState('stats', stats);
        appState.updateState('userPreferences', updatedPreferences);
        
        // Update user level
        const userLevel = userJourney.getUserLevel(stats.interactions);
        appState.updateState('userLevel', userLevel);
        
        // Check for achievements after rating
        this.checkForAchievements();
        
        // Maybe refresh content journey based on new preferences
        if (rating === 'love' || rating === 'dislike') {
            this.generateContentJourney();
        }
    },
    
    /**
     * Generate content journey recommendations
     */
    async generateContentJourney() {
        try {
            const preferences = appState.getState().userPreferences;
            const journey = await aiEngine.createContentJourney(preferences);
            appState.updateState('contentJourney', journey);
            return journey;
        } catch (error) {
            console.error('Error generating content journey:', error);
            return null;
        }
    },
    
    /**
     * Generate an AI recommendation
     * @returns {Promise<String>} AI recommendation
     */
    async generateAIRecommendation() {
        try {
            const preferences = appState.getState().userPreferences;
            const recommendation = await aiEngine.generateRecommendation(preferences);
            return recommendation;
        } catch (error) {
            console.error('Error generating AI recommendation:', error);
            return "Based on your interactions, you might enjoy more animal content!";
        }
    },
    
    /**
     * Share a post to a platform
     * @param {Object} post - Post to share
     * @param {String} platform - Platform to share to
     */
    async sharePost(post, platform) {
        try {
            const success = await socialFeatures.shareContent(post, platform);
            
            // Update stats if shared successfully
            if (success) {
                const stats = appState.getState().stats;
                stats.shares = (stats.shares || 0) + 1;
                appState.updateState('stats', stats);
            }
            
            return success;
        } catch (error) {
            console.error('Error sharing post:', error);
            return false;
        }
    },
    
    /**
     * Handle shared content from URL
     * @param {Object} sharedContent - The shared content data
     */
    handleSharedContent(sharedContent) {
        try {
            if (sharedContent && sharedContent.category) {
                // Create a proper post object from shared data
                const post = {
                    ...sharedContent,
                    aspectRatio: "1:1",
                    userRating: null,
                    attributes: {},
                    isShared: true
                };
                
                // Add to beginning of feed
                const currentFeed = appState.getState().feed;
                appState.updateState('feed', [post, ...currentFeed]);
                
                // Show notification
                notificationSystem.showNotification('Shared Content', {
                    body: 'Someone shared this content with you. Check it out!'
                });
            }
        } catch (error) {
            console.error('Error handling shared content:', error);
        }
    },
    
    /**
     * Check for earned achievements
     */
    checkForAchievements() {
        const state = appState.getState();
        const newAchievements = userJourney.checkAchievements(
            state.stats,
            state.userPreferences
        );
        
        if (newAchievements.length > 0) {
            // Update achievements list
            const stats = state.stats;
            stats.achievements = [
                ...(stats.achievements || []),
                ...newAchievements.map(a => a.id)
            ];
            appState.updateState('stats', stats);
            
            // Store new achievements for display
            appState.updateState('newAchievements', newAchievements);
            
            // Show notifications
            newAchievements.forEach(achievement => {
                notificationSystem.showAchievementNotification(achievement);
            });
        }
    },
    
    /**
     * Generate styled content
     * @param {String} category - Content category
     * @param {String} style - Visual style
     * @returns {Promise<Object>} Generated content
     */
    async generateStyledContent(category, style) {
        try {
            const post = await aiEngine.generateStyledContent(category, style);
            if (post) {
                // Add to feed
                const currentFeed = appState.getState().feed;
                const updatedFeed = [post, ...currentFeed];
                appState.updateState('feed', updatedFeed);
                
                // Update stats
                const stats = appState.getState().stats;
                stats.postsViewed++;
                appState.updateState('stats', stats);
                
                return post;
            }
            return null;
        } catch (error) {
            console.error('Error generating styled content:', error);
            return null;
        }
    },
    
    /**
     * Handle network status change
     * @param {Boolean} isOnline - Online status
     */
    handleNetworkChange(isOnline) {
        if (!isOnline) {
            notificationSystem.showOfflineNotification();
            
            // Cache feed for offline use
            if ('serviceWorker' in navigator && navigator.serviceWorker.controller) {
                navigator.serviceWorker.controller.postMessage({
                    type: 'CACHE_POSTS',
                    posts: appState.getState().feed
                });
            }
        }
    }
};

export default appController;