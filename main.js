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
            }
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
        }
        
        // Initial feed loading
        this.loadInitialContent();
        
        // Setup infinite scroll
        this.setupInfiniteScroll();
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
            } catch (error) {
                console.error('Failed to load initial content:', error);
            } finally {
                this.loading = false;
            }
        },
        
        async loadMoreContent() {
            if (this.isLoadingMore) return;
            
            this.isLoadingMore = true;
            
            try {
                // Artificial delay to make loading feel more natural
                await new Promise(resolve => setTimeout(resolve, config.loadDelay));
                
                const newPosts = await contentGenerator.generateBatch(
                    config.batchSize, 
                    this.userPreferences
                );
                
                // Mark posts as new for animation
                newPosts.forEach(post => {
                    post.isNew = true;
                    post.loaded = false;
                });
                
                this.feed = [...this.feed, ...newPosts];
                
                // Remove the "isNew" flag after animation
                setTimeout(() => {
                    newPosts.forEach(post => {
                        post.isNew = false;
                    });
                }, 1000);
                
                // Re-observe the loading trigger after content is loaded
                this.$nextTick(() => {
                    this.updateLoadingTriggerObserver();
                });
                
            } catch (error) {
                console.error('Failed to load more content:', error);
            } finally {
                this.isLoadingMore = false;
            }
        },
        
        setupInfiniteScroll() {
            const options = {
                root: null,
                rootMargin: '100px',  // Increased margin to trigger earlier
                threshold: 0.1        // Lower threshold to trigger more easily
            };
            
            this.observer = new IntersectionObserver((entries) => {
                entries.forEach(entry => {
                    if (entry.isIntersecting && !this.isLoadingMore) {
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
            if (this.observer && this.$refs.loadingTrigger) {
                this.observer.disconnect();
                this.observer.observe(this.$refs.loadingTrigger);
            }
        },
        
        ratePost(post, rating) {
            // If already selected, unselect
            if (post.userRating === rating) {
                post.userRating = null;
            } else {
                post.userRating = rating;
            }
            
            // Update user preferences based on this interaction
            preferenceLearner.updatePreferences(
                this.userPreferences,
                post,
                rating
            );
            
            // Save preferences to localStorage
            localStorage.setItem(
                'ferretflow_preferences', 
                JSON.stringify(this.userPreferences)
            );
        },
        
        dismissWelcome() {
            this.showWelcome = false;
            localStorage.setItem('ferretflow_visited', 'true');
        }
    },
    
    beforeUnmount() {
        // Clean up observer when component is destroyed
        if (this.observer) {
            this.observer.disconnect();
        }
    }
});

app.mount('#app');