/**
 * BigQuery Release Notes Dashboard - Application Logic
 */

document.addEventListener('DOMContentLoaded', () => {
    // App State
    let releaseData = null;
    let selectedUpdateId = null;
    let activeCategory = 'all';
    let searchQuery = '';

    // DOM Elements
    const elements = {
        themeToggle: document.getElementById('theme-toggle'),
        themeText: document.getElementById('theme-text'),
        sunIcon: document.querySelector('.sun-icon'),
        moonIcon: document.querySelector('.moon-icon'),
        refreshBtn: document.getElementById('refresh-btn'),
        lastUpdated: document.getElementById('last-updated'),
        loadingContainer: document.getElementById('loading-container'),
        errorContainer: document.getElementById('error-container'),
        errorMessage: document.getElementById('error-message'),
        errorRetryBtn: document.getElementById('error-retry-btn'),
        notesContainer: document.getElementById('notes-container'),
        emptyState: document.getElementById('empty-state'),
        clearFiltersBtn: document.getElementById('clear-filters-btn'),
        searchInput: document.getElementById('search-input'),
        categoryFilters: document.getElementById('category-filters'),
        statDates: document.getElementById('stat-dates'),
        statUpdates: document.getElementById('stat-updates'),
        selectionBar: document.getElementById('selection-bar'),
        selectedCountNumber: document.getElementById('selected-count-number'),
        selectionPreviewText: document.getElementById('selection-preview-text'),
        deselectBtn: document.getElementById('deselect-btn'),
        tweetActionBtn: document.getElementById('tweet-action-btn'),
        tweetModal: document.getElementById('tweet-modal'),
        closeModalBtn: document.getElementById('close-modal-btn'),
        tweetTextarea: document.getElementById('tweet-textarea'),
        charCounter: document.getElementById('char-counter'),
        progressRingCircle: document.getElementById('progress-ring-circle'),
        copyTweetBtn: document.getElementById('copy-tweet-btn'),
        sendTweetBtn: document.getElementById('send-tweet-btn'),
        toastContainer: document.getElementById('toast-container'),
        feedTitle: document.getElementById('feed-title')
    };

    // Configuration
    const TWEET_CHAR_LIMIT = 280;
    const PROGRESS_RING_CIRCUMFERENCE = 2 * Math.PI * 11; // 2 * PI * r (r=11) -> ~69.11

    /* ==========================================================================
       THEME MANAGEMENT
       ========================================================================== */
    function initTheme() {
        const savedTheme = localStorage.getItem('theme');
        const systemPrefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
        
        if (savedTheme === 'light') {
            setLightMode();
        } else if (savedTheme === 'dark' || systemPrefersDark) {
            setDarkMode();
        } else {
            setDarkMode(); // Default to dark mode for premium aesthetic
        }
    }

    function setDarkMode() {
        document.body.classList.add('dark-mode');
        elements.themeText.textContent = 'Light Mode';
        elements.sunIcon.style.display = 'block';
        elements.moonIcon.style.display = 'none';
        localStorage.setItem('theme', 'dark');
    }

    function setLightMode() {
        document.body.classList.remove('dark-mode');
        elements.themeText.textContent = 'Dark Mode';
        elements.sunIcon.style.display = 'none';
        elements.moonIcon.style.display = 'block';
        localStorage.setItem('theme', 'light');
    }

    elements.themeToggle.addEventListener('click', () => {
        if (document.body.classList.contains('dark-mode')) {
            setLightMode();
        } else {
            setDarkMode();
        }
    });

    /* ==========================================================================
       DATA FETCHING & REFRESH
       ========================================================================== */
    async function fetchReleaseNotes(showSpinner = true) {
        if (showSpinner) {
            elements.loadingContainer.style.display = 'flex';
            elements.notesContainer.style.display = 'none';
            elements.errorContainer.style.display = 'none';
            elements.emptyState.style.display = 'none';
        }
        
        // Add spinning class to refresh button icon
        const refreshIcon = elements.refreshBtn.querySelector('.refresh-icon');
        if (refreshIcon) refreshIcon.classList.add('spinning');
        elements.refreshBtn.disabled = true;

        try {
            const response = await fetch('/api/releases');
            if (!response.ok) {
                throw new Error(`Server returned code ${response.status}`);
            }
            
            const data = await response.json();
            if (!data.success) {
                throw new Error(data.error || 'Failed to fetch release notes.');
            }
            
            releaseData = data;
            
            // Update metadata
            if (data.feed_title) {
                elements.feedTitle.textContent = data.feed_title;
            }
            
            const now = new Date();
            elements.lastUpdated.textContent = `Updated: ${now.toLocaleTimeString()}`;
            
            // Build UI
            renderNotes();
            updateStats();
            
            // Hide Loader
            elements.loadingContainer.style.display = 'none';
            elements.notesContainer.style.display = 'flex';
            
            showToast('Release notes fetched successfully!', 'success');
        } catch (error) {
            console.error('Error fetching releases:', error);
            elements.errorMessage.textContent = error.message || 'Unable to connect to feed server.';
            elements.loadingContainer.style.display = 'none';
            elements.errorContainer.style.display = 'flex';
            showToast('Failed to refresh release notes.', 'error');
        } finally {
            if (refreshIcon) refreshIcon.classList.remove('spinning');
            elements.refreshBtn.disabled = false;
        }
    }

    elements.refreshBtn.addEventListener('click', () => fetchReleaseNotes(true));
    elements.errorRetryBtn.addEventListener('click', () => fetchReleaseNotes(true));

    /* ==========================================================================
       STATS & SEARCH FILTER LOGIC
       ========================================================================== */
    function updateStats() {
        if (!releaseData || !releaseData.entries) return;
        
        elements.statDates.textContent = releaseData.entries.length;
        
        let totalUpdates = 0;
        releaseData.entries.forEach(entry => {
            totalUpdates += entry.updates ? entry.updates.length : 0;
        });
        
        elements.statUpdates.textContent = totalUpdates;
    }

    function renderNotes() {
        if (!releaseData || !releaseData.entries) return;

        elements.notesContainer.innerHTML = '';
        let visibleEntriesCount = 0;

        releaseData.entries.forEach(entry => {
            // Filter updates within this entry
            const filteredUpdates = entry.updates.filter(update => {
                // Category Filter
                const matchesCategory = activeCategory === 'all' || 
                    update.category.toLowerCase() === activeCategory.toLowerCase() ||
                    (activeCategory === 'Deprecations' && update.category.toLowerCase() === 'deprecated');
                
                // Text Search Filter
                const matchesSearch = searchQuery === '' || 
                    update.description.toLowerCase().includes(searchQuery) ||
                    update.category.toLowerCase().includes(searchQuery) ||
                    entry.title.toLowerCase().includes(searchQuery);

                return matchesCategory && matchesSearch;
            });

            if (filteredUpdates.length > 0) {
                visibleEntriesCount++;
                
                // Create Group
                const groupDiv = document.createElement('div');
                groupDiv.className = 'release-group';
                
                // Group Header
                const header = document.createElement('div');
                header.className = 'release-date-header';
                header.innerHTML = `<span>${entry.title}</span>`;
                groupDiv.appendChild(header);

                // Add Update Cards
                filteredUpdates.forEach(update => {
                    const card = document.createElement('div');
                    card.className = `update-card ${selectedUpdateId === update.id ? 'selected' : ''}`;
                    card.dataset.id = update.id;
                    card.dataset.category = update.category;
                    card.dataset.date = entry.title;
                    card.dataset.link = entry.link;
                    
                    // Truncate text for short preview
                    const cleanDescription = update.description.replace(/\s+/g, ' ');
                    card.dataset.plainText = cleanDescription;

                    const cardHeader = document.createElement('div');
                    cardHeader.className = 'update-card-header';
                    
                    // Badge Color Mapping
                    let badgeClass = 'update';
                    const catLower = update.category.toLowerCase();
                    if (catLower.includes('feature')) badgeClass = 'feature';
                    else if (catLower.includes('change')) badgeClass = 'change';
                    else if (catLower.includes('issue')) badgeClass = 'issue';
                    else if (catLower.includes('deprecat')) badgeClass = 'deprecation';
                    
                    cardHeader.innerHTML = `
                        <span class="category-badge ${badgeClass}">${update.category}</span>
                        <div class="card-selector">
                            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round">
                                <polyline points="20 6 9 17 4 12"></polyline>
                            </svg>
                        </div>
                    `;
                    card.appendChild(cardHeader);

                    // Card Body (HTML content)
                    const cardBody = document.createElement('div');
                    cardBody.className = 'update-card-body';
                    cardBody.innerHTML = update.html_content;
                    
                    // Fix hyperlinks inside card body so they open in a new tab
                    cardBody.querySelectorAll('a').forEach(anchor => {
                        anchor.setAttribute('target', '_blank');
                        // Prevent click on links inside card from selecting the card
                        anchor.addEventListener('click', (e) => e.stopPropagation());
                    });
                    
                    card.appendChild(cardBody);

                    // Card Footer
                    const cardFooter = document.createElement('div');
                    cardFooter.className = 'update-card-footer';
                    cardFooter.innerHTML = `
                        <span>Google BigQuery</span>
                        <a href="${entry.link}" target="_blank" class="card-link" title="View official release notes anchor">
                            <span>Official Note</span>
                            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" width="12" height="12"><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"></path><polyline points="15 3 21 3 21 9"></polyline><line x1="10" y1="14" x2="21" y2="3"></line></svg>
                        </a>
                    `;
                    card.appendChild(cardFooter);

                    // Click handler for Card Selection
                    card.addEventListener('click', () => toggleCardSelection(update.id, card));

                    groupDiv.appendChild(card);
                });

                elements.notesContainer.appendChild(groupDiv);
            }
        });

        // Toggle empty state if no entries found
        if (visibleEntriesCount === 0) {
            elements.notesContainer.style.display = 'none';
            elements.emptyState.style.display = 'flex';
        } else {
            elements.notesContainer.style.display = 'flex';
            elements.emptyState.style.display = 'none';
        }
    }

    // Handle search input with simple debounce
    let searchTimeout;
    elements.searchInput.addEventListener('input', (e) => {
        clearTimeout(searchTimeout);
        searchTimeout = setTimeout(() => {
            searchQuery = e.target.value.toLowerCase().trim();
            renderNotes();
        }, 150);
    });

    // Handle category chips click
    elements.categoryFilters.addEventListener('click', (e) => {
        const chip = e.target.closest('.filter-chip');
        if (!chip) return;

        // Reset active state
        elements.categoryFilters.querySelectorAll('.filter-chip').forEach(c => c.classList.remove('active'));
        
        // Make active
        chip.classList.add('active');
        activeCategory = chip.dataset.category;
        
        renderNotes();
    });

    elements.clearFiltersBtn.addEventListener('click', () => {
        elements.searchInput.value = '';
        searchQuery = '';
        
        elements.categoryFilters.querySelectorAll('.filter-chip').forEach(c => c.classList.remove('active'));
        elements.categoryFilters.querySelector('[data-category="all"]').classList.add('active');
        activeCategory = 'all';
        
        renderNotes();
    });

    /* ==========================================================================
       CARD SELECTION MANAGEMENT
       ========================================================================== */
    function toggleCardSelection(updateId, cardElement) {
        const isSelected = selectedUpdateId === updateId;
        
        // Remove selection from all cards
        elements.notesContainer.querySelectorAll('.update-card').forEach(card => {
            card.classList.remove('selected');
        });

        if (isSelected) {
            // Deselecting current card
            selectedUpdateId = null;
            hideSelectionBar();
        } else {
            // Selecting new card
            selectedUpdateId = updateId;
            cardElement.classList.add('selected');
            
            // Gather details for selection bar
            const category = cardElement.dataset.category;
            const date = cardElement.dataset.date;
            const plainText = cardElement.dataset.plainText;
            
            showSelectionBar(plainText);
        }
    }

    function showSelectionBar(previewText) {
        // Clean up preview text for floating bar (just first 60 chars)
        let trimmed = previewText.length > 70 ? previewText.substring(0, 70) + '...' : previewText;
        elements.selectionPreviewText.textContent = `"${trimmed}"`;
        elements.selectionBar.classList.add('active');
    }

    function hideSelectionBar() {
        elements.selectionBar.classList.remove('active');
    }

    elements.deselectBtn.addEventListener('click', () => {
        selectedUpdateId = null;
        elements.notesContainer.querySelectorAll('.update-card').forEach(card => {
            card.classList.remove('selected');
        });
        hideSelectionBar();
    });

    /* ==========================================================================
       TWEET COMPOSER MODAL & TWITTER INTENT
       ========================================================================== */
    elements.tweetActionBtn.addEventListener('click', () => {
        if (!selectedUpdateId) return;

        // Find selected card element
        const selectedCard = elements.notesContainer.querySelector(`.update-card[data-id="${selectedUpdateId}"]`);
        if (!selectedCard) return;

        const date = selectedCard.dataset.date;
        const category = selectedCard.dataset.category;
        const description = selectedCard.dataset.plainText;
        const officialLink = selectedCard.dataset.link;

        // Generate dynamic tweet draft
        // Formats:
        // "BigQuery Release ({Date}) - {Category}: {Truncated Description} {Link}"
        // Twitter automatically wraps links in t.co (counts as 23 chars)
        const hashtag = " #GoogleCloud #BigQuery";
        const header = `BigQuery Update (${date})\n📢 ${category}: `;
        
        // Calculate remaining size for description
        // Max (280) - Header length - Link length (23 + newlines) - hashtag length
        const linkLengthOffset = 24; // newline + link (23)
        const hashtagLengthOffset = hashtag.length;
        const overheadLength = header.length + linkLengthOffset + hashtagLengthOffset;
        const availableDescLength = TWEET_CHAR_LIMIT - overheadLength - 5; // offset safety

        let finalDescription = description;
        if (description.length > availableDescLength) {
            finalDescription = description.substring(0, availableDescLength) + '...';
        }

        const draftTweet = `${header}${finalDescription}\n${officialLink}${hashtag}`;
        
        // Populate and show Modal
        elements.tweetTextarea.value = draftTweet;
        updateCharCounter();
        
        elements.tweetModal.style.display = 'flex';
        // Focus and place cursor at end
        elements.tweetTextarea.focus();
        elements.tweetTextarea.setSelectionRange(draftTweet.length, draftTweet.length);
    });

    function closeComposerModal() {
        elements.tweetModal.style.display = 'none';
    }

    elements.closeModalBtn.addEventListener('click', closeComposerModal);
    
    // Close modal clicking outside
    elements.tweetModal.addEventListener('click', (e) => {
        if (e.target === elements.tweetModal) {
            closeComposerModal();
        }
    });

    // Handle changes in composer textarea
    elements.tweetTextarea.addEventListener('input', updateCharCounter);

    function updateCharCounter() {
        const text = elements.tweetTextarea.value;
        
        // Calculate length taking into account that Twitter treats URLs as 23 characters
        // We'll replace URLs in text with dummy 23 char strings to match Twitter character counts
        const urlRegex = /(https?:\/\/[^\s]+)/g;
        const processedText = text.replace(urlRegex, "x".repeat(23));
        const currentLength = processedText.length;
        
        const remaining = TWEET_CHAR_LIMIT - currentLength;
        elements.charCounter.textContent = remaining;

        // SVG progress ring math
        const progress = Math.min(currentLength / TWEET_CHAR_LIMIT, 1);
        const strokeDashoffset = PROGRESS_RING_CIRCUMFERENCE - (progress * PROGRESS_RING_CIRCUMFERENCE);
        elements.progressRingCircle.style.strokeDashoffset = strokeDashoffset;

        // Alert Colors based on remaining chars
        const ring = elements.progressRingCircle;
        const counter = elements.charCounter;
        
        ring.classList.remove('warning', 'danger');
        counter.classList.remove('warning', 'danger');
        
        if (remaining <= 0) {
            ring.style.stroke = 'var(--color-deprecation)';
            counter.classList.add('danger');
            elements.sendTweetBtn.disabled = true;
        } else if (remaining <= 20) {
            ring.style.stroke = 'var(--color-issue)';
            counter.classList.add('warning');
            elements.sendTweetBtn.disabled = false;
        } else {
            ring.style.stroke = 'var(--primary-color)';
            elements.sendTweetBtn.disabled = false;
        }
    }

    // Copy draft text to clipboard
    elements.copyTweetBtn.addEventListener('click', async () => {
        const text = elements.tweetTextarea.value;
        try {
            await navigator.clipboard.writeText(text);
            showToast('Tweet copied to clipboard!', 'success');
        } catch (err) {
            console.error('Failed to copy text: ', err);
            showToast('Failed to copy text to clipboard.', 'error');
        }
    });

    // Send tweet (Web Intent)
    elements.sendTweetBtn.addEventListener('click', () => {
        const text = elements.tweetTextarea.value;
        const encodedText = encodeURIComponent(text);
        const twitterUrl = `https://twitter.com/intent/tweet?text=${encodedText}`;
        window.open(twitterUrl, '_blank');
        closeComposerModal();
        showToast('Redirected to Twitter/X to post!', 'success');
    });

    /* ==========================================================================
       TOAST NOTIFICATION ENGINE
       ========================================================================== */
    function showToast(message, type = 'success') {
        const toast = document.createElement('div');
        toast.className = `toast ${type}`;
        
        // Select icon based on type
        let iconSvg = '';
        if (type === 'success') {
            iconSvg = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" width="20" height="20" style="color:var(--color-feature);"><circle cx="12" cy="12" r="10"></circle><polyline points="16 12 12 16 8 12"></polyline><line x1="12" y1="8" x2="12" y2="16"></line></svg>`;
        } else {
            iconSvg = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" width="20" height="20" style="color:var(--color-deprecation);"><circle cx="12" cy="12" r="10"></circle><line x1="12" y1="8" x2="12" y2="12"></line><line x1="12" y1="16" x2="12.01" y2="16"></line></svg>`;
        }
        
        toast.innerHTML = `
            ${iconSvg}
            <div class="toast-message">${message}</div>
            <button class="toast-close" aria-label="Close Toast">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" width="14" height="14"><line x1="18" y1="6" x2="6" y2="18"></line><line x1="6" y1="6" x2="18" y2="18"></line></svg>
            </button>
        `;
        
        // Bind close button
        toast.querySelector('.toast-close').addEventListener('click', () => {
            toast.remove();
        });
        
        elements.toastContainer.appendChild(toast);
        
        // Auto remove after 4.5 seconds
        setTimeout(() => {
            if (toast.parentNode) {
                toast.style.opacity = '0';
                toast.style.transform = 'translateY(-10px)';
                setTimeout(() => toast.remove(), 300);
            }
        }, 4500);
    }

    /* ==========================================================================
       APP INITIALIZATION
       ========================================================================== */
    initTheme();
    // Fetch initial notes
    fetchReleaseNotes(true);
});
