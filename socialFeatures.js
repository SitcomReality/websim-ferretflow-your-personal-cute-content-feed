/**
 * Social and Community Features for FerretFlow
 */
const socialFeatures = {
    /**
     * Share content to various platforms
     * @param {Object} post - Post to share
     * @param {String} platform - Platform to share to
     * @returns {Promise<boolean>} - Success status
     */
    async shareContent(post, platform) {
        const text = `Check out this adorable ${post.category} I found on FerretFlow! ${post.caption}`;
        
        try {
            switch (platform) {
                case 'clipboard':
                    await navigator.clipboard.writeText(text);
                    return true;
                    
                case 'twitter':
                    window.open(`https://twitter.com/intent/tweet?text=${encodeURIComponent(text)}`, 
                        '_blank', 'width=600,height=400');
                    return true;
                    
                case 'facebook':
                    window.open(`https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(window.location.href)}&quote=${encodeURIComponent(text)}`,
                        '_blank', 'width=600,height=400');
                    return true;
                    
                case 'pinterest':
                    window.open(`https://pinterest.com/pin/create/button/?description=${encodeURIComponent(text)}`,
                        '_blank', 'width=600,height=400');
                    return true;
                    
                case 'email':
                    window.location.href = `mailto:?subject=${encodeURIComponent('Cute content from FerretFlow!')}&body=${encodeURIComponent(text)}`;
                    return true;
                    
                default:
                    return false;
            }
        } catch (error) {
            console.error('Sharing error:', error);
            return false;
        }
    },
    
    /**
     * Generate a shareable link with post data
     * @param {Object} post - Post to share
     * @returns {String} - Shareable link
     */
    generateShareableLink(post) {
        try {
            // Create a minimal version of the post with essential data
            const shareData = {
                id: Date.now(),
                category: post.category,
                caption: post.caption,
                imageUrl: post.imageUrl
            };
            
            // Encode data
            const encoded = btoa(JSON.stringify(shareData));
            return `${window.location.origin}?share=${encoded}`;
        } catch (error) {
            console.error('Error generating shareable link:', error);
            return window.location.origin;
        }
    },
    
    /**
     * Parse shared content from URL
     * @returns {Object|null} - Shared post or null
     */
    parseSharedContent() {
        try {
            const urlParams = new URLSearchParams(window.location.search);
            const shareParam = urlParams.get('share');
            
            if (shareParam) {
                const decoded = atob(shareParam);
                return JSON.parse(decoded);
            }
            return null;
        } catch (error) {
            console.error('Error parsing shared content:', error);
            return null;
        }
    },
    
    /**
     * Generate community trending topics
     * @param {Array} posts - Recent posts
     * @returns {Array} - Trending categories
     */
    generateTrendingTopics(posts) {
        if (!posts || posts.length === 0) {
            return [];
        }
        
        // Count category occurrences
        const categoryCounts = {};
        posts.forEach(post => {
            if (post.category) {
                categoryCounts[post.category] = (categoryCounts[post.category] || 0) + 1;
            }
        });
        
        // Convert to array and sort
        const sortedCategories = Object.entries(categoryCounts)
            .map(([category, count]) => ({ category, count }))
            .sort((a, b) => b.count - a.count)
            .slice(0, 5);
            
        return sortedCategories;
    }
};

export default socialFeatures;