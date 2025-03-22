import config from './config.js';

/**
 * Central state management for FerretFlow
 * Manages application state and persistence
 */
class AppState {
    constructor() {
        // Default state
        this.state = {
            userPreferences: {
                lovedCategories: [],
                likedCategories: [],
                dislikedCategories: []
            },
            stats: {
                postsViewed: 0,
                interactions: 0,
                favoriteCategory: null,
                lastVisit: null,
                dailyStreak: 0,
                achievements: []
            },
            settings: {
                accessibility: { ...config.accessibility },
                contentFilters: [],
                preferredStyles: []
            },
            feed: [],
            contentJourney: null,
            newAchievements: [],
            trendingTopics: [],
            dailyChallenges: [],
            userLevel: { level: 1, title: "Ferret Newbie" }
        };
        
        // Load state from storage
        this.loadState();
    }
    
    /**
     * Get current state
     * @returns {Object} Current application state
     */
    getState() {
        return this.state;
    }
    
    /**
     * Update state
     * @param {String} key - State property to update
     * @param {*} value - New value
     */
    updateState(key, value) {
        if (key in this.state) {
            this.state[key] = value;
            this.saveState();
        }
    }
    
    /**
     * Update a nested state property
     * @param {String} parent - Parent key
     * @param {String} key - Child key
     * @param {*} value - New value
     */
    updateNestedState(parent, key, value) {
        if (parent in this.state && key in this.state[parent]) {
            this.state[parent][key] = value;
            this.saveState();
        }
    }
    
    /**
     * Save state to localStorage
     */
    saveState() {
        try {
            // Store user preferences
            localStorage.setItem('ferretflow_preferences', 
                JSON.stringify(this.state.userPreferences));
                
            // Store user stats
            localStorage.setItem('ferretflow_stats',
                JSON.stringify(this.state.stats));
                
            // Store settings
            localStorage.setItem('ferretflow_settings',
                JSON.stringify(this.state.settings));
                
            // Don't store feed content (regenerated)
        } catch (error) {
            console.error('Error saving state:', error);
        }
    }
    
    /**
     * Load state from localStorage
     */
    loadState() {
        try {
            // Load user preferences
            const savedPreferences = localStorage.getItem('ferretflow_preferences');
            if (savedPreferences) {
                this.state.userPreferences = JSON.parse(savedPreferences);
            }
            
            // Load user stats
            const savedStats = localStorage.getItem('ferretflow_stats');
            if (savedStats) {
                this.state.stats = JSON.parse(savedStats);
            }
            
            // Load settings
            const savedSettings = localStorage.getItem('ferretflow_settings');
            if (savedSettings) {
                this.state.settings = JSON.parse(savedSettings);
            }
        } catch (error) {
            console.error('Error loading state:', error);
            // If error in parsing, keep defaults
        }
    }
    
    /**
     * Clear all app data
     */
    clearState() {
        localStorage.removeItem('ferretflow_preferences');
        localStorage.removeItem('ferretflow_stats');
        localStorage.removeItem('ferretflow_settings');
        localStorage.removeItem('ferretflow_visited');
        
        // Reset to defaults
        this.state = {
            userPreferences: {
                lovedCategories: [],
                likedCategories: [],
                dislikedCategories: []
            },
            stats: {
                postsViewed: 0,
                interactions: 0,
                favoriteCategory: null,
                lastVisit: null,
                dailyStreak: 0,
                achievements: []
            },
            settings: {
                accessibility: { ...config.accessibility },
                contentFilters: [],
                preferredStyles: []
            },
            feed: [],
            contentJourney: null,
            newAchievements: [],
            trendingTopics: [],
            dailyChallenges: [],
            userLevel: { level: 1, title: "Ferret Newbie" }
        };
    }
    
    /**
     * Export user data as JSON
     * @returns {String} JSON string of user data
     */
    exportUserData() {
        const exportData = {
            preferences: this.state.userPreferences,
            stats: this.state.stats,
            settings: this.state.settings,
            timestamp: new Date().toISOString()
        };
        
        return JSON.stringify(exportData);
    }
    
    /**
     * Import user data from JSON
     * @param {String} jsonData - JSON string of user data
     * @returns {Boolean} Success status
     */
    importUserData(jsonData) {
        try {
            const data = JSON.parse(jsonData);
            
            if (data.preferences) {
                this.state.userPreferences = data.preferences;
            }
            
            if (data.stats) {
                this.state.stats = data.stats;
            }
            
            if (data.settings) {
                this.state.settings = data.settings;
            }
            
            this.saveState();
            return true;
        } catch (error) {
            console.error('Error importing user data:', error);
            return false;
        }
    }
}

// Create singleton instance
const appState = new AppState();
export default appState;