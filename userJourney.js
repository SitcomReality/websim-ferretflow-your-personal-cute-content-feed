import config from './config.js';

/**
 * User Journey and Engagement System
 * Tracks user progress and provides gamification elements
 */
const userJourney = {
    /**
     * Get current user level based on interaction count
     * @param {Number} interactions - Total user interactions
     * @returns {Object} - User level information
     */
    getUserLevel(interactions) {
        const levels = [
            { level: 1, title: "Ferret Newbie", threshold: 0 },
            { level: 2, title: "Curious Explorer", threshold: 10 },
            { level: 3, title: "Content Enthusiast", threshold: 25 },
            { level: 4, title: "Ferret Friend", threshold: 50 },
            { level: 5, title: "Content Connoisseur", threshold: 100 },
            { level: 6, title: "Master Curator", threshold: 200 },
            { level: 7, title: "Ferret Whisperer", threshold: 350 },
            { level: 8, title: "Content Legend", threshold: 500 }
        ];
        
        // Find current level
        let currentLevel = levels[0];
        for (const level of levels) {
            if (interactions >= level.threshold) {
                currentLevel = level;
            } else {
                break;
            }
        }
        
        // Calculate progress to next level
        const nextLevel = levels.find(l => l.level === currentLevel.level + 1);
        let progressPercent = 100;
        let nextMilestone = null;
        
        if (nextLevel) {
            const rangeSize = nextLevel.threshold - currentLevel.threshold;
            const userProgress = interactions - currentLevel.threshold;
            progressPercent = Math.floor((userProgress / rangeSize) * 100);
            nextMilestone = nextLevel.threshold;
        }
        
        return {
            ...currentLevel,
            progressPercent,
            nextMilestone,
            interactions
        };
    },
    
    /**
     * Check if user has earned any achievements
     * @param {Object} stats - User stats
     * @param {Object} preferences - User preferences
     * @returns {Array} - Newly earned achievements
     */
    checkAchievements(stats, preferences) {
        const achievements = [
            {
                id: 'first_love',
                title: 'First Love',
                description: 'Love your first content piece',
                check: () => preferences.lovedCategories.length > 0,
                icon: '❤️'
            },
            {
                id: 'content_explorer',
                title: 'Content Explorer',
                description: 'View 25 different content pieces',
                check: () => stats.postsViewed >= 25,
                icon: '🔍'
            },
            {
                id: 'super_fan',
                title: 'Super Fan',
                description: 'Love 10 different content pieces',
                check: () => preferences.lovedCategories.length >= 10,
                icon: '🌟'
            },
            {
                id: 'daily_streak',
                title: 'Daily Visitor',
                description: 'Visit FerretFlow multiple days in a row',
                check: () => stats.dailyStreak >= 3,
                icon: '🔥'
            },
            {
                id: 'content_critic',
                title: 'Content Critic',
                description: 'Rate 50 content pieces',
                check: () => stats.interactions >= 50,
                icon: '🏆'
            }
        ];
        
        // Check which achievements are earned but not already awarded
        const earnedAchievements = achievements.filter(achievement => {
            return achievement.check() && (!stats.achievements || !stats.achievements.includes(achievement.id));
        });
        
        return earnedAchievements;
    },
    
    /**
     * Update daily streak counter
     * @param {Object} stats - User stats object
     * @returns {Object} - Updated stats
     */
    updateDailyStreak(stats) {
        const today = new Date().toDateString();
        
        if (!stats.lastVisit) {
            // First visit
            stats.dailyStreak = 1;
        } else {
            const lastVisitDate = new Date(stats.lastVisit);
            const dayDifference = this.getDayDifference(lastVisitDate, new Date());
            
            if (dayDifference === 1) {
                // Consecutive day visit
                stats.dailyStreak = (stats.dailyStreak || 0) + 1;
            } else if (dayDifference > 1) {
                // Streak broken
                stats.dailyStreak = 1;
            }
            // If dayDifference is 0 (same day), don't change streak
        }
        
        stats.lastVisit = today;
        return stats;
    },
    
    /**
     * Calculate difference in days between two dates
     */
    getDayDifference(date1, date2) {
        const oneDay = 24 * 60 * 60 * 1000;
        const days = Math.round(Math.abs((date1 - date2) / oneDay));
        return days;
    },
    
    /**
     * Generate personalized challenges for the user
     * @param {Object} preferences - User preferences
     * @returns {Array} - Daily challenges
     */
    generateDailyChallenges(preferences) {
        const challenges = [
            {
                id: 'diverse_content',
                title: 'Content Explorer',
                description: 'Rate 3 different categories of content today',
                reward: 'Unlock a special content recommendation'
            },
            {
                id: 'share_content',
                title: 'Sharing is Caring',
                description: 'Share a content piece you love with a friend',
                reward: 'Earn the "Social Butterfly" badge'
            },
            {
                id: 'new_categories',
                title: 'Try Something New',
                description: 'Rate content from 2 categories you haven\'t interacted with before',
                reward: 'Enhanced content diversity in your feed'
            }
        ];
        
        // Select 2 random challenges for the day
        return this.getRandomChallenges(challenges, 2);
    },
    
    /**
     * Get random challenges
     * @param {Array} challenges - All possible challenges
     * @param {Number} count - Number of challenges to return
     * @returns {Array} - Selected challenges
     */
    getRandomChallenges(challenges, count) {
        const shuffled = [...challenges].sort(() => 0.5 - Math.random());
        return shuffled.slice(0, count);
    }
};

export default userJourney;