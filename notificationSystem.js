/**
 * Notification System for FerretFlow
 * Manages user notifications and alerts
 */
const notificationSystem = {
    /**
     * Initialize notification system
     * @returns {Promise<boolean>} Permission status
     */
    async initialize() {
        if (!('Notification' in window)) {
            console.log('This browser does not support notifications');
            return false;
        }
        
        if (Notification.permission === 'granted') {
            return true;
        }
        
        if (Notification.permission !== 'denied') {
            const permission = await Notification.requestPermission();
            return permission === 'granted';
        }
        
        return false;
    },
    
    /**
     * Show a notification
     * @param {String} title - Notification title
     * @param {Object} options - Notification options
     * @returns {Promise<boolean>} Success status
     */
    async showNotification(title, options = {}) {
        if (!('Notification' in window) || Notification.permission !== 'granted') {
            return false;
        }
        
        try {
            const notification = new Notification(title, {
                badge: '/favicon.ico',
                icon: '/favicon.ico',
                ...options
            });
            
            if (options.onClick) {
                notification.onclick = options.onClick;
            }
            
            return true;
        } catch (error) {
            console.error('Error showing notification:', error);
            return false;
        }
    },
    
    /**
     * Show an achievement notification
     * @param {Object} achievement - Achievement data
     */
    showAchievementNotification(achievement) {
        return this.showNotification(`Achievement Unlocked: ${achievement.title}`, {
            body: achievement.description,
            icon: '/favicon.ico',
            badge: '/favicon.ico'
        });
    },
    
    /**
     * Show a level up notification
     * @param {Object} levelInfo - Level information
     */
    showLevelUpNotification(levelInfo) {
        return this.showNotification(`Level Up! You're now a ${levelInfo.title}`, {
            body: `You've reached level ${levelInfo.level}! Keep enjoying FerretFlow!`,
            icon: '/favicon.ico',
            badge: '/favicon.ico'
        });
    },
    
    /**
     * Show a welcome back notification
     * @param {String} streakText - Text about user's streak
     */
    showWelcomeBackNotification(streakText) {
        return this.showNotification('Welcome back to FerretFlow!', {
            body: `${streakText} We've prepared some fresh content for you!`,
            icon: '/favicon.ico'
        });
    },
    
    /**
     * Show offline mode notification
     */
    showOfflineNotification() {
        return this.showNotification('FerretFlow - Offline Mode', {
            body: 'You are now browsing in offline mode. Some features may be limited.',
            icon: '/favicon.ico'
        });
    }
};

export default notificationSystem;