import { createApp } from 'vue';
import config from './config.js';
import preferenceLearner from './preferenceLearner.js';
import contentGenerator from './contentGenerator.js';

const app = createApp({
    data() {
        return {
            feed: [],
            loading: true,
            isLoadingMore: false,
            showWelcome: true,
            observer: null,
            userPreferences: {
                lovedCategories: [],
                likedCategories: [],
                dislikedCategories: []
            },
            loadingProgress: {
                percent: 0,
                step: 'idle',
                error: null
            },
            stats: {
                postsViewed: 0,
                interactions: 0,
                favoriteCategory: null,
                showStats: false
            },
            aspectRatioClasses: {
                "1:1": "",
                "4:3": "",
                "3:4": "portrait",
                "16:9": "widescreen",
                "9:16": "vertical"
            },
            offlineMode: false,
            showSettings: false,
            enhancementMode: false,
            accessibilitySettings: { ...config.accessibility },
            sharingActive: false,
            currentSharingPost: null,
            networkStatus: navigator.onLine ? 'online' : 'offline',
            showTutorial: false,
            tutorialStep: 0,
            aiRecommendation: null
        };
    },
    
    mounted() {
        // Check if user has visited before
        const hasVisitedBefore = localStorage.getItem('ferretflow_visited');
        if (hasVisitedBefore) {
            this.showWelcome = false;
            
            // Try to restore preferences
            const savedPreferences = localStorage.getItem('ferretflow_preferences');
            if (savedPreferences) {
                try {
                    this.userPreferences = JSON.parse(savedPreferences);
                } catch (e) {
                    console.error('Failed to parse saved preferences');
                }
            }
            
            // Try to restore stats
            const savedStats = localStorage.getItem('ferretflow_stats');
            if (savedStats) {
                try {
                    this.stats = JSON.parse(savedStats);
                } catch (e) {
                    console.error('Failed to parse saved stats');
                }
            }
        }
        
        // Initial feed loading
        this.loadInitialContent();
        
        // Setup infinite scroll
        this.setupInfiniteScroll();
        
        // Handle visibility changes (optimize for battery/performance)
        document.addEventListener('visibilitychange', this.handleVisibilityChange);
        
        // Add network status listeners
        window.addEventListener('online', this.handleNetworkChange);
        window.addEventListener('offline', this.handleNetworkChange);
        
        // Check for stored accessibility settings
        const savedAccessibility = localStorage.getItem('ferretflow_accessibility');
        if (savedAccessibility) {
            try {
                this.accessibilitySettings = JSON.parse(savedAccessibility);
                this.applyAccessibilitySettings();
            } catch (e) {
                console.error('Failed to parse saved accessibility settings');
            }
        }
        
        // Ask for notification permission after a delay
        setTimeout(() => {
            this.requestNotificationPermission();
        }, 10000);
    },
    
    methods: {
        async loadInitialContent() {
            this.loading = true;
            try {
                const initialPosts = await contentGenerator.generateBatch(
                    config.batchSize, 
                    this.userPreferences
                );
                
                // Mark posts as new for animation
                initialPosts.forEach(post => {
                    post.isNew = true;
                    post.loaded = false;
                });
                
                this.feed = initialPosts;
                
                // Update posts viewed counter
                this.updateUserStats();
                
                // Ensure intersection observer is set up after initial content loads
                this.$nextTick(() => {
                    this.updateLoadingTriggerObserver();
                });
            } catch (error) {
                console.error('Failed to load initial content:', error);
            } finally {
                this.loading = false;
            }
        },
        
        async loadMoreContent() {
            if (this.isLoadingMore) {
                console.log("Already loading more content, skipping request");
                return;
            }
            
            console.log("Starting to load more content");
            this.isLoadingMore = true;
            this.loadingProgress = {
                percent: 0,
                step: 'starting',
                error: null
            };
            
            try {
                // Update progress
                this.loadingProgress.percent = 10;
                this.loadingProgress.step = 'analyzing_preferences';
                
                // Artificial delay to make loading feel more natural
                await new Promise(resolve => setTimeout(resolve, config.loadDelay / 2));
                
                // Update progress
                this.loadingProgress.percent = 30;
                this.loadingProgress.step = 'generating_content';
                
                // Start content generation
                const newPosts = await contentGenerator.generateBatch(
                    config.batchSize, 
                    this.userPreferences
                ).catch(error => {
                    this.loadingProgress.error = 'Failed to generate content';
                    throw error;
                });
                
                // Update progress
                this.loadingProgress.percent = 70;
                this.loadingProgress.step = 'preparing_display';
                
                // Mark posts as new for animation
                newPosts.forEach(post => {
                    post.isNew = true;
                    post.loaded = false;
                });
                
                await new Promise(resolve => setTimeout(resolve, config.loadDelay / 2));
                
                // Update progress
                this.loadingProgress.percent = 90;
                this.loadingProgress.step = 'finalizing';
                
                this.feed = [...this.feed, ...newPosts];
                
                // Complete progress
                this.loadingProgress.percent = 100;
                this.loadingProgress.step = 'complete';
                
                // Remove the "isNew" flag after animation
                setTimeout(() => {
                    newPosts.forEach(post => {
                        post.isNew = false;
                    });
                }, 1000);
                
                // Update posts viewed counter
                this.updateUserStats();
                
                // Re-observe the loading trigger after content is loaded
                this.$nextTick(() => {
                    this.updateLoadingTriggerObserver();
                });
                
            } catch (error) {
                console.error('Failed to load more content:', error);
                this.loadingProgress.step = 'error';
                this.loadingProgress.error = 'Something went wrong while loading content';
            } finally {
                // Reset loading state after a short delay to show completion
                setTimeout(() => {
                    this.isLoadingMore = false;
                    if (this.loadingProgress.step === 'complete') {
                        this.loadingProgress.step = 'idle';
                    }
                }, 1000);
            }
        },
        
        setupInfiniteScroll() {
            const options = {
                root: null,
                rootMargin: '300px',  // Increased margin to trigger earlier
                threshold: 0.01        // Lower threshold to trigger more easily
            };
            
            this.observer = new IntersectionObserver((entries) => {
                entries.forEach(entry => {
                    if (entry.isIntersecting && !this.isLoadingMore && !this.loading) {
                        console.log("Loading triggered by intersection observer");
                        this.loadMoreContent();
                    }
                });
            }, options);
            
            // Wait for Vue to update the DOM
            this.$nextTick(() => {
                this.updateLoadingTriggerObserver();
            });
        },
        
        updateLoadingTriggerObserver() {
            // Reset old observer if it exists
            if (this.observer) {
                this.observer.disconnect();
                // Make sure the element exists before observing it
                if (this.$refs.loadingTrigger) {
                    console.log("Observer attached to loading trigger");
                    this.observer.observe(this.$refs.loadingTrigger);
                } else {
                    console.warn("Loading trigger element not found in DOM");
                }
            }
        },
        
        ratePost(post, rating) {
            // If already selected, unselect
            if (post.userRating === rating) {
                post.userRating = null;
            } else {
                post.userRating = rating;
                // Increment interactions counter
                this.stats.interactions++;
            }
            
            // Update user preferences based on this interaction
            preferenceLearner.updatePreferences(
                this.userPreferences,
                post,
                rating
            );
            
            // Update favorite category
            this.updateUserStats();
            
            // Save preferences to localStorage
            this.saveUserData();
        },
        
        saveUserData() {
            // Save preferences and stats
            localStorage.setItem(
                'ferretflow_preferences', 
                JSON.stringify(this.userPreferences)
            );
            
            localStorage.setItem(
                'ferretflow_stats',
                JSON.stringify(this.stats)
            );
        },
        
        updateUserStats() {
            // Update posts viewed counter when new posts are added
            this.stats.postsViewed = this.feed.length;
            
            // Determine favorite category
            if (this.userPreferences.lovedCategories.length > 0) {
                this.stats.favoriteCategory = this.userPreferences.lovedCategories[0].category;
            } else if (this.userPreferences.likedCategories.length > 0) {
                this.stats.favoriteCategory = this.userPreferences.likedCategories[0].category;
            } else {
                this.stats.favoriteCategory = "Still discovering...";
            }
        },
        
        toggleStats() {
            this.stats.showStats = !this.stats.showStats;
        },
        
        dismissWelcome() {
            this.showWelcome = false;
            localStorage.setItem('ferretflow_visited', 'true');
        },
        
        handleVisibilityChange() {
            if (document.hidden) {
                // Page is hidden, save current state
                this.saveUserData();
            }
        },
        
        handleNetworkChange() {
            this.networkStatus = navigator.onLine ? 'online' : 'offline';
            
            if (navigator.onLine) {
                // Reconnected - attempt to load more content if feed is empty
                if (this.feed.length === 0) {
                    this.loadInitialContent();
                }
            } else {
                // Went offline - show notification
                this.showOfflineNotification();
            }
        },
        
        showOfflineNotification() {
            // Create an offline notification
            if ('Notification' in window && Notification.permission === 'granted') {
                new Notification('FerretFlow - Offline Mode', {
                    body: 'You are now browsing in offline mode. Some features may be limited.',
                    icon: '/favicon.ico'
                });
            }
        },
        
        requestNotificationPermission() {
            if ('Notification' in window && Notification.permission !== 'granted' && Notification.permission !== 'denied') {
                Notification.requestPermission();
            }
        },
        
        applyAccessibilitySettings() {
            // Apply accessibility settings to the DOM
            document.body.classList.toggle('reduced-motion', this.accessibilitySettings.enableReducedMotion);
            document.body.classList.toggle('high-contrast', this.accessibilitySettings.highContrastMode);
            document.body.classList.toggle('large-text', this.accessibilitySettings.largeText);
            
            // Save settings
            localStorage.setItem('ferretflow_accessibility', JSON.stringify(this.accessibilitySettings));
        },
        
        toggleAccessibilitySetting(setting) {
            this.accessibilitySettings[setting] = !this.accessibilitySettings[setting];
            this.applyAccessibilitySettings();
        },
        
        sharePost(post) {
            this.currentSharingPost = post;
            this.sharingActive = true;
        },
        
        async shareToClipboard(post) {
            try {
                if (navigator.clipboard) {
                    await navigator.clipboard.writeText(`Check out this cute content from FerretFlow: ${post.caption}`);
                    alert('Copied to clipboard!');
                }
            } catch (error) {
                console.error('Failed to copy:', error);
            }
            this.sharingActive = false;
        },
        
        shareToSocial(platform, post) {
            let url = '';
            const text = encodeURIComponent(`Check out this cute content from FerretFlow: ${post.caption}`);
            
            switch (platform) {
                case 'twitter':
                    url = `https://twitter.com/intent/tweet?text=${text}`;
                    break;
                case 'facebook':
                    url = `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(window.location.href)}&quote=${text}`;
                    break;
                case 'pinterest':
                    url = `https://pinterest.com/pin/create/button/?description=${text}`;
                    break;
            }
            
            if (url) {
                window.open(url, '_blank', 'width=600,height=400');
            }
            
            this.sharingActive = false;
        },
        
        exportUserPreferences() {
            const data = {
                preferences: this.userPreferences,
                stats: this.stats,
                timestamp: new Date().toISOString()
            };
            
            const blob = new Blob([JSON.stringify(data)], { type: 'application/json' });
            const url = URL.createObjectURL(blob);
            
            const a = document.createElement('a');
            a.href = url;
            a.download = `ferretflow_preferences_${new Date().toISOString().slice(0, 10)}.json`;
            document.body.appendChild(a);
            a.click();
            document.body.removeChild(a);
            URL.revokeObjectURL(url);
        },
        
        importUserPreferences() {
            const input = document.createElement('input');
            input.type = 'file';
            input.accept = '.json';
            
            input.onchange = (event) => {
                const file = event.target.files[0];
                if (file) {
                    const reader = new FileReader();
                    reader.onload = (e) => {
                        try {
                            const data = JSON.parse(e.target.result);
                            if (data.preferences && data.stats) {
                                this.userPreferences = data.preferences;
                                this.stats = data.stats;
                                this.saveUserData();
                                alert('Preferences imported successfully!');
                            } else {
                                alert('Invalid preferences file format');
                            }
                        } catch (error) {
                            console.error('Import error:', error);
                            alert('Failed to import preferences');
                        }
                    };
                    reader.readAsText(file);
                }
            };
            
            input.click();
        },
        
        startTutorial() {
            this.showTutorial = true;
            this.tutorialStep = 0;
        },
        
        nextTutorialStep() {
            if (this.tutorialStep < 5) {
                this.tutorialStep++;
            } else {
                this.showTutorial = false;
            }
        },
        
        skipTutorial() {
            this.showTutorial = false;
        },
        
        async generateAIRecommendation() {
            // Generate an AI recommendation based on user preferences
            if (this.userPreferences.lovedCategories.length === 0) {
                this.aiRecommendation = "Keep interacting with content to get personalized recommendations!";
                return;
            }
            
            try {
                const favorites = this.userPreferences.lovedCategories.map(item => item.category).join(", ");
                
                const completion = await websim.chat.completions.create({
                    messages: [
                        {
                            role: "system",
                            content: `You are an AI assistant that provides personalized content recommendations based on user preferences.
Generate a brief, friendly recommendation (max 120 characters) suggesting new content they might enjoy based on their favorite categories.
Respond with only the recommendation text, no additional formatting.`
                        },
                        {
                            role: "user",
                            content: `My favorite categories are: ${favorites}. What other content might I enjoy?`
                        }
                    ]
                });
                
                this.aiRecommendation = completion.content;
            } catch (error) {
                console.error('Failed to generate AI recommendation:', error);
                this.aiRecommendation = "Based on your likes, you might enjoy more fluffy animal content!";
            }
        }
    },
    
    beforeUnmount() {
        // Clean up observer when component is destroyed
        if (this.observer) {
            this.observer.disconnect();
        }
        
        // Remove visibility change listener
        document.removeEventListener('visibilitychange', this.handleVisibilityChange);
        
        // Remove network status listeners
        window.removeEventListener('online', this.handleNetworkChange);
        window.removeEventListener('offline', this.handleNetworkChange);
    }
});

app.mount('#app');

// Register service worker for offline support
if ('serviceWorker' in navigator) {
    window.addEventListener('load', () => {
        navigator.serviceWorker.register('/service-worker.js')
            .then(registration => {
                console.log('ServiceWorker registration successful with scope: ', registration.scope);
            })
            .catch(err => {
                console.log('ServiceWorker registration failed: ', err);
            });
    });
}