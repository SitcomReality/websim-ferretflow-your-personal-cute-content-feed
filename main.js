import { createApp } from 'vue';
import config from './config.js';
import appController from './appController.js';
import appState from './appState.js';
import userJourney from './userJourney.js';
import socialFeatures from './socialFeatures.js';
import notificationSystem from './notificationSystem.js';
import aiEngine from './aiEngine.js';

const app = createApp({
    data() {
        const state = appState.getState();
        
        return {
            feed: state.feed,
            loading: true,
            isLoadingMore: false,
            showWelcome: !localStorage.getItem('ferretflow_visited'),
            observer: null,
            userPreferences: state.userPreferences,
            loadingProgress: {
                percent: 0,
                step: 'idle',
                error: null
            },
            stats: state.stats,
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
            accessibilitySettings: state.settings.accessibility,
            sharingActive: false,
            currentSharingPost: null,
            networkStatus: navigator.onLine ? 'online' : 'offline',
            showTutorial: false,
            tutorialStep: 0,
            aiRecommendation: null,
            contentJourney: state.contentJourney,
            userLevel: state.userLevel,
            newAchievements: state.newAchievements,
            showAchievementModal: false,
            dailyChallenges: state.dailyChallenges,
            showChallenges: false,
            trendingTopics: state.trendingTopics,
            styleOptions: [],
            showStyleSelector: false,
            selectedStyle: null,
            activeFeatureTab: 'discover',
            loadMoreButtonTemplate: `
                <div v-if="feed.length > 0" class="loading-more" ref="loadingTrigger">
                    <div class="ferret-loading">
                        <div class="ferret-body"></div>
                        <div class="ferret-head"></div>
                    </div>
                    
                    <p v-if="!isLoadingMore">Ready to fetch more cuteness!</p>
                    
                    <button 
                        @click="manualLoadMoreContent" 
                        class="load-more-button" 
                        v-if="!isLoadingMore">
                        Load More Cuteness
                    </button>
                    
                    <template v-if="isLoadingMore">
                        <div class="loading-progress">
                            <div class="progress-bar" :style="{width: loadingProgress.percent + '%'}"></div>
                        </div>
                        
                        <div class="loading-step" :class="{active: loadingProgress.step === 'analyzing_preferences'}">
                            Analyzing your preferences...
                        </div>
                        <div class="loading-step" :class="{active: loadingProgress.step === 'generating_content'}">
                            Generating adorable content...
                        </div>
                        <div class="loading-step" :class="{active: loadingProgress.step === 'preparing_display'}">
                            Preparing cuteness for display...
                        </div>
                        <div class="loading-step" :class="{active: loadingProgress.step === 'finalizing'}">
                            Adding final touches...
                        </div>
                        
                        <p v-if="loadingProgress.error" style="color: #e74c3c; margin-top: 10px;">
                            {{ loadingProgress.error }}
                            <button @click="loadMoreContent" class="primary-btn" style="margin-left: 10px; padding: 5px 10px; font-size: 0.8rem;">
                                Retry
                            </button>
                        </p>
                    </template>
                </div>
            `
        };
    },
    
    mounted() {
        appController.initialize().then(() => {
            const state = appState.getState();
            this.userPreferences = state.userPreferences;
            this.stats = state.stats;
            this.contentJourney = state.contentJourney;
            this.userLevel = state.userLevel;
            this.newAchievements = state.newAchievements;
            this.dailyChallenges = state.dailyChallenges;
            
            if (this.newAchievements && this.newAchievements.length > 0) {
                this.showAchievementModal = true;
            }
        });
        
        this.loadInitialContent();
        
        this.setupInfiniteScroll();
        
        document.addEventListener('visibilitychange', this.handleVisibilityChange);
        
        window.addEventListener('online', this.handleNetworkChange);
        window.addEventListener('offline', this.handleNetworkChange);
        
        this.applyAccessibilitySettings();
        
        this.loadStyleOptions();
        
        const sharedContent = socialFeatures.parseSharedContent();
        if (sharedContent) {
            this.handleSharedContent(sharedContent);
        }
    },
    
    methods: {
        async loadInitialContent() {
            this.loading = true;
            try {
                await appController.generateInitialContent(config.batchSize);
                
                this.feed = appState.getState().feed;
                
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
                this.loadingProgress.percent = 10;
                this.loadingProgress.step = 'analyzing_preferences';
                
                await new Promise(resolve => setTimeout(resolve, config.loadDelay / 2));
                
                this.loadingProgress.percent = 30;
                this.loadingProgress.step = 'generating_content';
                
                await appController.generateMoreContent(config.batchSize);
                
                this.feed = appState.getState().feed;
                
                this.loadingProgress.percent = 70;
                this.loadingProgress.step = 'preparing_display';
                
                await new Promise(resolve => setTimeout(resolve, config.loadDelay / 2));
                
                this.loadingProgress.percent = 90;
                this.loadingProgress.step = 'finalizing';
                
                setTimeout(() => {
                    this.feed.forEach(post => {
                        if (post.isNew) post.isNew = false;
                    });
                }, 1000);
                
                this.loadingProgress.percent = 100;
                this.loadingProgress.step = 'complete';
                
                this.$nextTick(() => {
                    this.updateLoadingTriggerObserver();
                });
                
            } catch (error) {
                console.error('Failed to load more content:', error);
                this.loadingProgress.step = 'error';
                this.loadingProgress.error = 'Something went wrong while loading content';
            } finally {
                setTimeout(() => {
                    this.isLoadingMore = false;
                    if (this.loadingProgress.step === 'complete') {
                        this.loadingProgress.step = 'idle';
                    }
                }, 1000);
            }
        },
        
        manualLoadMoreContent() {
            this.loadMoreContent();
        },
        
        setupInfiniteScroll() {
            const options = {
                root: null,
                rootMargin: '300px',  
                threshold: 0.01        
            };
            
            this.observer = new IntersectionObserver((entries) => {
                entries.forEach(entry => {
                    if (entry.isIntersecting && !this.isLoadingMore && !this.loading) {
                        console.log("Loading triggered by intersection observer");
                        this.loadMoreContent();
                    }
                });
            }, options);
            
            this.$nextTick(() => {
                this.updateLoadingTriggerObserver();
            });
        },
        
        updateLoadingTriggerObserver() {
            if (this.observer) {
                this.observer.disconnect();
                if (this.$refs.loadingTrigger) {
                    console.log("Observer attached to loading trigger");
                    this.observer.observe(this.$refs.loadingTrigger);
                } else {
                    console.warn("Loading trigger element not found in DOM");
                }
            }
        },
        
        ratePost(post, rating) {
            appController.handlePostRating(post, rating);
            
            const state = appState.getState();
            this.userPreferences = state.userPreferences;
            this.stats = state.stats;
            this.userLevel = state.userLevel;
            
            const newAchievements = state.newAchievements;
            if (newAchievements && newAchievements.length > 0) {
                this.newAchievements = newAchievements;
                this.showAchievementModal = true;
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
                appState.updateState('userPreferences', this.userPreferences);
                appState.updateState('stats', this.stats);
            }
        },
        
        handleNetworkChange() {
            this.networkStatus = navigator.onLine ? 'online' : 'offline';
            appController.handleNetworkChange(navigator.onLine);
        },
        
        applyAccessibilitySettings() {
            document.body.classList.toggle('reduced-motion', this.accessibilitySettings.enableReducedMotion);
            document.body.classList.toggle('high-contrast', this.accessibilitySettings.highContrastMode);
            document.body.classList.toggle('large-text', this.accessibilitySettings.largeText);
            
            appState.updateState('settings.accessibility', this.accessibilitySettings);
        },
        
        toggleAccessibilitySetting(setting) {
            this.accessibilitySettings[setting] = !this.accessibilitySettings[setting];
            this.applyAccessibilitySettings();
        },
        
        async generateAIRecommendation() {
            this.aiRecommendation = await appController.generateAIRecommendation();
        },
        
        async sharePost(post) {
            this.currentSharingPost = post;
            this.sharingActive = true;
        },
        
        async shareToClipboard(post) {
            const success = await appController.sharePost(post, 'clipboard');
            if (success) {
                alert('Copied to clipboard!');
            }
            this.sharingActive = false;
        },
        
        async shareToSocial(platform, post) {
            await appController.sharePost(post, platform);
            this.sharingActive = false;
        },
        
        async loadStyleOptions() {
            this.styleOptions = await aiEngine.generateStyleSuggestions(this.userPreferences);
        },
        
        async generateStyledContent() {
            if (!this.selectedStyle) return;
            
            const category = this.userPreferences.lovedCategories.length > 0 
                ? this.userPreferences.lovedCategories[0].category
                : config.contentTypes[Math.floor(Math.random() * config.contentTypes.length)];
                
            const post = await appController.generateStyledContent(category, this.selectedStyle);
            
            if (post) {
                this.feed = appState.getState().feed;
                this.showStyleSelector = false;
            }
        },
        
        closeAchievementModal() {
            this.showAchievementModal = false;
            appState.updateState('newAchievements', []);
        },
        
        toggleChallenges() {
            this.showChallenges = !this.showChallenges;
        },
        
        exportUserData() {
            const dataStr = appState.exportUserData();
            const blob = new Blob([dataStr], { type: 'application/json' });
            const url = URL.createObjectURL(blob);
            
            const a = document.createElement('a');
            a.href = url;
            a.download = `ferretflow_data_${new Date().toISOString().slice(0, 10)}.json`;
            document.body.appendChild(a);
            a.click();
            document.body.removeChild(a);
            URL.revokeObjectURL(url);
        },
        
        importUserData() {
            const input = document.createElement('input');
            input.type = 'file';
            input.accept = '.json';
            
            input.onchange = (event) => {
                const file = event.target.files[0];
                if (file) {
                    const reader = new FileReader();
                    reader.onload = (e) => {
                        try {
                            const success = appState.importUserData(e.target.result);
                            if (success) {
                                const state = appState.getState();
                                this.userPreferences = state.userPreferences;
                                this.stats = state.stats;
                                this.accessibilitySettings = state.settings.accessibility;
                                alert('Data imported successfully!');
                            } else {
                                alert('Invalid data format');
                            }
                        } catch (error) {
                            console.error('Import error:', error);
                            alert('Failed to import data');
                        }
                    };
                    reader.readAsText(file);
                }
            };
            
            input.click();
        },
        
        setActiveTab(tab) {
            this.activeFeatureTab = tab;
        },
        
        async exploreJourneyCategory(category) {
            const post = await appController.generateStyledContent(
                category, 
                this.styleOptions[0] || 'photorealistic'
            );
            
            if (post) {
                this.feed = appState.getState().feed;
            }
        }
    },
    
    beforeUnmount() {
        if (this.observer) {
            this.observer.disconnect();
        }
        
        document.removeEventListener('visibilitychange', this.handleVisibilityChange);
        
        window.removeEventListener('online', this.handleNetworkChange);
        window.removeEventListener('offline', this.handleNetworkChange);
    }
});

app.mount('#app');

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