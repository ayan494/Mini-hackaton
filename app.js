// =======================================================
// 1. DATA AND STATE MANAGEMENT (LocalStorage & Variables)
// =======================================================

// Constants for LocalStorage keys
const LS_USERS = 'socialite_users';
const LS_LOGGED_IN_USER = 'socialite_logged_in_user';
const LS_POSTS = 'socialite_posts';
const LS_LIKES = 'socialite_likes';
const LS_REACTIONS = 'socialite_reactions';
const LS_THEME = 'socialite_theme';
const LS_SORT_FILTER = 'socialite_sort_filter';

// Array of all available reaction emojis
const REACTIONS = ['😂', '👍', '😢', '🔥', '😡', '🎉'];

// State variables (populated on load)
let posts = [];
let users = {};
let loggedInUser = null;
let currentSort = localStorage.getItem(LS_SORT_FILTER) || 'latest';


// =======================================================
// 2. UTILITY FUNCTIONS (LocalStorage Handlers)
// =======================================================

/**
 * @function loadData
 * Loads all application data from localStorage.
 */
const loadData = () => {
    // Load Users
    const usersJson = localStorage.getItem(LS_USERS);
    users = usersJson ? JSON.parse(usersJson) : {};

    // Load Logged-in User
    const loggedInUserJson = localStorage.getItem(LS_LOGGED_IN_USER);
    loggedInUser = loggedInUserJson ? JSON.parse(loggedInUserJson) : null;

    // Load Posts
    const postsJson = localStorage.getItem(LS_POSTS);
    posts = postsJson ? JSON.parse(postsJson) : [];
    
    // Initialize likes and reactions if they don't exist in posts (for first-time users)
    posts = posts.map(post => ({
        ...post,
        likes: post.likes || [],
        reactions: post.reactions || {},
    }));
};

/**
 * @function saveData
 * Saves all major application data to localStorage.
 */
const saveData = () => {
    localStorage.setItem(LS_USERS, JSON.stringify(users));
    localStorage.setItem(LS_LOGGED_IN_USER, JSON.stringify(loggedInUser));
    localStorage.setItem(LS_POSTS, JSON.stringify(posts));
    localStorage.setItem(LS_SORT_FILTER, currentSort);
    // Likes and Reactions are saved within the posts array, so no separate save needed.
};

// =======================================================
// 3. AUTHENTICATION FLOW
// =======================================================

/**
 * @function setupAuthListeners
 * Attaches event listeners for the login and signup forms.
 */
const setupAuthListeners = () => {
    // DOM Element selectors
    const authView = document.getElementById('auth-view');
    const feedView = document.getElementById('feed-view');
    const loginSection = document.getElementById('login-section');
    const signupSection = document.getElementById('signup-section');
    const loginForm = document.getElementById('login-form');
    const signupForm = document.getElementById('signup-form');
    const loginError = document.getElementById('login-error');
    const signupError = document.getElementById('signup-error');
    
    // Navigation Links
    document.getElementById('show-signup').addEventListener('click', (e) => {
        e.preventDefault();
        loginSection.classList.add('hidden');
        signupSection.classList.remove('hidden');
        loginError.textContent = '';
        signupError.textContent = '';
    });

    document.getElementById('show-login').addEventListener('click', (e) => {
        e.preventDefault();
        signupSection.classList.add('hidden');
        loginSection.classList.remove('hidden');
        loginError.textContent = '';
        signupError.textContent = '';
    });

    // Handle Signup Form Submission
    signupForm.addEventListener('submit', (e) => {
        e.preventDefault();
        signupError.textContent = '';
        const name = document.getElementById('signup-name').value.trim();
        const email = document.getElementById('signup-email').value.trim();
        const password = document.getElementById('signup-password').value.trim();

        if (users[email]) {
            signupError.textContent = 'This email is already registered.';
            return;
        }

        // Basic validation
        if (password.length < 6) {
            signupError.textContent = 'Password must be at least 6 characters.';
            return;
        }

        // Save new user
        users[email] = { name, email, password }; // Note: In a real app, hash the password!
        localStorage.setItem(LS_USERS, JSON.stringify(users));
        
        // Auto-login after signup
        loggedInUser = { name, email };
        saveData();
        
        showFeedView();
    });

    // Handle Login Form Submission
    loginForm.addEventListener('submit', (e) => {
        e.preventDefault();
        loginError.textContent = '';
        const email = document.getElementById('login-email').value.trim();
        const password = document.getElementById('login-password').value.trim();

        const user = users[email];
        
        if (user && user.password === password) {
            loggedInUser = { name: user.name, email: user.email };
            saveData();
            showFeedView();
        } else {
            loginError.textContent = 'Invalid email or password.';
        }
    });
    
    // Logout Button
    document.getElementById('logout-button').addEventListener('click', () => {
        loggedInUser = null;
        saveData();
        showAuthView();
    });
};

/**
 * @function showFeedView
 * Transitions from auth view to the main feed view.
 */
const showFeedView = () => {
    document.getElementById('auth-view').classList.add('hidden');
    document.getElementById('feed-view').classList.remove('hidden');

    // Update welcome message
    document.getElementById('welcome-message').textContent = `Welcome, ${loggedInUser.name}!`;

    // Render posts and set up all feed listeners
    renderPosts();
    setupFeedListeners();
    setupThemeToggle();
    updateSortButtonState();
};

/**
 * @function showAuthView
 * Transitions from feed view back to the login view.
 */
const showAuthView = () => {
    document.getElementById('feed-view').classList.add('hidden');
    document.getElementById('auth-view').classList.remove('hidden');
    
    // Reset forms and show login section
    document.getElementById('login-form').reset();
    document.getElementById('signup-form').reset();
    document.getElementById('login-section').classList.remove('hidden');
    document.getElementById('signup-section').classList.add('hidden');
    document.getElementById('login-error').textContent = '';
    document.getElementById('signup-error').textContent = '';
};


// =======================================================
// 4. POST FEED RENDERING
// =======================================================

/**
 * @function renderPosts
 * Sorts posts and renders the entire feed into the DOM.
 * @param {Array<Object>} [postsToRender=posts] - Optional subset of posts to display (used for search).
 */
const renderPosts = (postsToRender = posts) => {
    const container = document.getElementById('posts-container');
    container.innerHTML = ''; // Clear existing posts
    
    // Apply sorting based on currentSort state
    let sortedPosts = [...postsToRender];

    if (currentSort === 'latest') {
        sortedPosts.sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp));
    } else if (currentSort === 'oldest') {
        sortedPosts.sort((a, b) => new Date(a.timestamp) - new Date(b.timestamp));
    } else if (currentSort === 'most-liked') {
        // Sort by total likes (length of the likes array)
        sortedPosts.sort((a, b) => b.likes.length - a.likes.length);
    }
    
    // Show/hide "No posts" message
    const noPostsMessage = document.getElementById('no-posts-message');
    if (sortedPosts.length === 0) {
        noPostsMessage.classList.remove('hidden');
    } else {
        noPostsMessage.classList.add('hidden');
    }

    sortedPosts.forEach(post => {
        const postElement = createPostElement(post);
        container.appendChild(postElement);
    });
};

/**
 * @function createPostElement
 * Creates the full DOM element for a single post card.
 * @param {Object} post - The post object.
 * @returns {HTMLElement} - The fully constructed post card element.
 */
const createPostElement = (post) => {
    const postCard = document.createElement('div');
    postCard.className = 'card post-card';
    postCard.dataset.id = post.id;
    
    const isOwner = post.userEmail === loggedInUser.email;
    const isLiked = post.likes.includes(loggedInUser.email);
    const userReaction = Object.keys(post.reactions).find(r => post.reactions[r].includes(loggedInUser.email));
    
    // Formatting timestamp
    const date = new Date(post.timestamp);
    const formattedTime = date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    const formattedDate = date.toLocaleDateString();

    postCard.innerHTML = `
        <div class="post-header">
            <div>
                <span class="post-user">${post.userName}</span>
                <div class="post-meta">${formattedDate} at ${formattedTime}</div>
            </div>
            ${isOwner ? `
                <div class="action-buttons">
                    <button class="action-button edit-button" data-id="${post.id}"><i class="fas fa-edit"></i> Edit</button>
                    <button class="action-button delete-button" data-id="${post.id}"><i class="fas fa-trash-alt"></i> Delete</button>
                </div>
            ` : ''}
        </div>
        
        <div class="post-text">${post.text}</div>
        
        ${post.imageUrl ? `<img src="${post.imageUrl}" alt="Post Image" class="post-image" onerror="this.style.display='none'">` : ''}

        <div class="reaction-container">
            ${REACTIONS.map(reaction => `
                <button class="reaction-button ${userReaction === reaction ? 'active-reaction' : ''}" 
                        data-reaction="${reaction}" 
                        data-id="${post.id}">
                    ${reaction}
                </button>
            `).join('')}
        </div>
        
        ${getReactionSummaryHtml(post)}

        <div class="post-actions">
            <button class="action-button like-button ${isLiked ? 'liked' : ''}" data-id="${post.id}">
                <i class="${isLiked ? 'fas' : 'far'} fa-heart"></i>
                <span class="like-count">${post.likes.length}</span>
            </button>
        </div>
    `;
    
    return postCard;
};

/**
 * @function getReactionSummaryHtml
 * Generates the HTML string for displaying the count of each reaction.
 * @param {Object} post - The post object.
 * @returns {string} - HTML string for the reaction summary.
 */
const getReactionSummaryHtml = (post) => {
    const summary = [];
    let totalReactions = 0;
    
    // Create an array of [reaction, count] pairs for non-zero reactions
    const reactionCounts = Object.keys(post.reactions)
        .map(reaction => [reaction, post.reactions[reaction].length])
        .filter(([, count]) => count > 0)
        .sort((a, b) => b[1] - a[1]); // Sort by count descending

    if (reactionCounts.length === 0) return '';
    
    reactionCounts.forEach(([reaction, count]) => {
        totalReactions += count;
        summary.push(`${reaction}${count}`);
    });

    return `
        <div class="reaction-summary">
            <span>Reactions:</span>
            ${summary.join(' ')}
        </div>
    `;
};

// =======================================================
// 5. POST MANAGEMENT (Create, Delete, Edit)
// =======================================================

/**
 * @function setupFeedListeners
 * Attaches main event listeners for post creation, feed interactions, and controls.
 */
const setupFeedListeners = () => {
    // 1. Post Creation
    document.getElementById('post-form').addEventListener('submit', handlePostCreation);
    
    // 2. Emoji Picker
    document.querySelectorAll('.emoji-option').forEach(emoji => {
        emoji.addEventListener('click', (e) => {
            const textarea = document.getElementById('post-text');
            textarea.value += e.target.dataset.emoji;
            textarea.focus();
        });
    });

    // 3. Feed Interactions (Delegated listeners for likes, delete, edit, reactions)
    document.getElementById('posts-container').addEventListener('click', handlePostActions);
    
    // 4. Search
    document.getElementById('search-input').addEventListener('input', handleSearch);

    // 5. Sort Controls
    document.querySelectorAll('.control-button').forEach(button => {
        button.addEventListener('click', handleSortChange);
    });

    // 6. Modal Listeners (Edit Post)
    document.getElementById('close-modal').addEventListener('click', () => toggleModal(false));
    document.getElementById('edit-form').addEventListener('submit', handlePostEditSave);
    
    // 7. Theme Toggle Listener is handled in a separate function
};

/**
 * @function handlePostCreation
 * Handles the submission of the new post form.
 * @param {Event} e - The form submission event.
 */
const handlePostCreation = (e) => {
    e.preventDefault();

    const text = document.getElementById('post-text').value.trim();
    const imageUrl = document.getElementById('post-image-url').value.trim();

    if (!text) return; // Prevent empty posts

    const newPost = {
        id: Date.now().toString(), // Simple unique ID
        userName: loggedInUser.name,
        userEmail: loggedInUser.email,
        text: text,
        imageUrl: imageUrl,
        timestamp: new Date().toISOString(),
        likes: [], // Store emails of users who liked
        reactions: {}, // Store reactions: { 'emoji': ['user1@e.com', 'user2@e.com'] }
    };

    // Add post and save
    posts.unshift(newPost); // Latest first
    saveData();
    
    // Clear form and re-render the feed
    document.getElementById('post-form').reset();
    renderPosts();
};

/**
 * @function handlePostActions
 * A delegated event handler for interactions within the post feed (like, delete, edit, reaction).
 * @param {Event} e - The click event on the feed container.
 */
const handlePostActions = (e) => {
    const target = e.target.closest('.action-button, .reaction-button');
    if (!target) return;

    const postId = target.dataset.id;
    const postIndex = posts.findIndex(p => p.id === postId);

    if (postIndex === -1) return;

    if (target.classList.contains('delete-button')) {
        handlePostDeletion(postId, postIndex);
    } else if (target.classList.contains('like-button')) {
        handleLikeToggle(postIndex);
    } else if (target.classList.contains('edit-button')) {
        handlePostEdit(postIndex);
    } else if (target.classList.contains('reaction-button')) {
        handleReactionToggle(postIndex, target.dataset.reaction);
    }
};

/**
 * @function handlePostDeletion
 * Handles the removal of a post from the data and DOM.
 * @param {string} postId - The ID of the post to delete.
 * @param {number} postIndex - The index of the post in the `posts` array.
 */
const handlePostDeletion = (postId, postIndex) => {
    // Ask confirmation
    if (!confirm('Are you sure you want to delete this post? This cannot be undone.')) {
        return;
    }

    // Remove from array
    posts.splice(postIndex, 1);
    saveData();
    
    // Remove from DOM
    const postElement = document.querySelector(`.post-card[data-id="${postId}"]`);
    if (postElement) {
        postElement.remove();
    }
    
    // Re-render check for "No posts" message
    if (posts.length === 0) {
        document.getElementById('no-posts-message').classList.remove('hidden');
    }
};

/**
 * @function handleLikeToggle
 * Toggles the like status on a post for the logged-in user.
 * @param {number} postIndex - The index of the post in the `posts` array.
 */
const handleLikeToggle = (postIndex) => {
    const post = posts[postIndex];
    const userEmail = loggedInUser.email;
    const likeIndex = post.likes.indexOf(userEmail);

    if (likeIndex > -1) {
        // Unlike
        post.likes.splice(likeIndex, 1);
    } else {
        // Like
        post.likes.push(userEmail);
    }

    saveData();
    renderPosts(); // Re-render to update the button and count
};

/**
 * @function handleReactionToggle
 * Toggles a specific reaction on a post for the logged-in user.
 * @param {number} postIndex - The index of the post.
 * @param {string} emoji - The emoji character for the reaction.
 */
const handleReactionToggle = (postIndex, emoji) => {
    const post = posts[postIndex];
    const userEmail = loggedInUser.email;
    
    // 1. Remove user from ALL other reactions on this post
    REACTIONS.forEach(r => {
        post.reactions[r] = post.reactions[r] || [];
        const index = post.reactions[r].indexOf(userEmail);
        if (index > -1) {
            post.reactions[r].splice(index, 1);
        }
    });

    // 2. Check if the user had the same reaction before
    const wasReacted = post.reactions[emoji] && post.reactions[emoji].includes(userEmail);

    if (!wasReacted) {
        // Add the new reaction
        post.reactions[emoji] = post.reactions[emoji] || [];
        post.reactions[emoji].push(userEmail);
    } 
    // If it was already reacted, it was removed in step 1, effectively toggling it off.

    saveData();
    renderPosts(); // Re-render to update buttons and summary
};


// =======================================================
// 6. EDIT POST MODAL
// =======================================================

let postToEditId = null;

/**
 * @function toggleModal
 * Shows or hides the edit post modal.
 * @param {boolean} show - True to show, false to hide.
 */
const toggleModal = (show) => {
    const modal = document.getElementById('edit-modal');
    if (show) {
        modal.classList.add('visible');
    } else {
        modal.classList.remove('visible');
    }
};

/**
 * @function handlePostEdit
 * Loads the post data into the modal and shows it.
 * @param {number} postIndex - The index of the post to edit.
 */
const handlePostEdit = (postIndex) => {
    const post = posts[postIndex];
    
    // Store the ID globally for saving
    postToEditId = post.id;
    
    // Populate modal fields
    document.getElementById('edit-text').value = post.text;
    document.getElementById('edit-image-url').value = post.imageUrl || '';
    
    toggleModal(true);
};

/**
 * @function handlePostEditSave
 * Handles the form submission within the edit modal.
 * @param {Event} e - The form submission event.
 */
const handlePostEditSave = (e) => {
    e.preventDefault();
    
    if (!postToEditId) return;

    const postIndex = posts.findIndex(p => p.id === postToEditId);
    if (postIndex === -1) return;

    // Get updated values
    const newText = document.getElementById('edit-text').value.trim();
    const newImageUrl = document.getElementById('edit-image-url').value.trim();

    // Update the post object
    posts[postIndex].text = newText;
    posts[postIndex].imageUrl = newImageUrl;
    
    saveData();
    renderPosts();
    toggleModal(false);
    postToEditId = null; // Clear the ID
};


// =======================================================
// 7. SEARCH, SORT & FILTER
// =======================================================

/**
 * @function handleSearch
 * Filters posts based on the search input and re-renders.
 * @param {Event} e - The input event from the search bar.
 */
const handleSearch = (e) => {
    const searchTerm = e.target.value.toLowerCase().trim();
    
    if (searchTerm.length > 0) {
        const filteredPosts = posts.filter(post => 
            post.text.toLowerCase().includes(searchTerm) ||
            post.userName.toLowerCase().includes(searchTerm)
        );
        renderPosts(filteredPosts);
    } else {
        renderPosts(); // Show all posts if search is cleared
    }
};

/**
 * @function handleSortChange
 * Updates the sort state and re-renders the feed.
 * @param {Event} e - The click event from a sort button.
 */
const handleSortChange = (e) => {
    const newSort = e.target.dataset.sort;
    if (currentSort === newSort) return; // Avoid unnecessary re-sort
    
    currentSort = newSort;
    saveData(); // Persist the new sort state
    
    updateSortButtonState();
    renderPosts();
};

/**
 * @function updateSortButtonState
 * Updates the 'active' class on sort buttons based on the `currentSort` state.
 */
const updateSortButtonState = () => {
    document.querySelectorAll('.control-button').forEach(button => {
        button.classList.remove('active');
        if (button.dataset.sort === currentSort) {
            button.classList.add('active');
        }
    });
};


// =======================================================
// 8. DARK / LIGHT MODE
// =======================================================

/**
 * @function setupThemeToggle
 * Initializes the theme and attaches the toggle listener.
 */
const setupThemeToggle = () => {
    const theme = localStorage.getItem(LS_THEME);
    const body = document.body;
    const icon = document.querySelector('#toggle-theme i');
    
    // Apply saved theme or default to light
    if (theme === 'dark') {
        body.classList.add('dark-mode');
        icon.className = 'fas fa-sun'; // Show sun icon
    } else {
        body.classList.remove('dark-mode');
        icon.className = 'fas fa-moon'; // Show moon icon
    }

    document.getElementById('toggle-theme').addEventListener('click', () => {
        body.classList.toggle('dark-mode');
        const isDarkMode = body.classList.contains('dark-mode');
        
        // Toggle icon and save preference
        if (isDarkMode) {
            localStorage.setItem(LS_THEME, 'dark');
            icon.className = 'fas fa-sun';
        } else {
            localStorage.setItem(LS_THEME, 'light');
            icon.className = 'fas fa-moon';
        }
    });
};

// =======================================================
// 9. INITIALIZATION
// =======================================================

/**
 * @function init
 * The main function to set up the entire application on load.
 */
const init = () => {
    loadData();
    setupAuthListeners();
    setupThemeToggle(); // Apply theme even on auth view
    
    // Auto-login check
    if (loggedInUser) {
        showFeedView();
    } else {
        showAuthView();
    }
};

// Start the application when the DOM is fully loaded
document.addEventListener('DOMContentLoaded', init);