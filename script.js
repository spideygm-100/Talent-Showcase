// --- DOM Elements ---
const views = ['auth-section', 'setup-section', 'feed-section', 'profile-section'];
const navbar = document.getElementById('navbar');
const appState = { currentUser: null };

// --- Utility: View Router ---
function showView(viewId) {
    views.forEach(v => document.getElementById(v).classList.add('hidden'));
    document.getElementById(viewId).classList.remove('hidden');
    
    // Toggle Navbar visibility
    if (viewId === 'auth-section' || viewId === 'setup-section') {
        navbar.classList.add('hidden');
    } else {
        navbar.classList.remove('hidden');
    }
}

// --- Utility: File to Base64 (For Images) ---
// Note: LocalStorage has a ~5MB limit. Base64 strings are large. 
// In a real app, you'd upload to a cloud server and save the URL.
function getBase64(file) {
    return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.readAsDataURL(file);
        reader.onload = () => resolve(reader.result);
        reader.onerror = error => reject(error);
    });
}

// --- Initialization ---
function initApp() {
    const userId = DB.getCurrentUserId();
    if (userId) {
        appState.currentUser = DB.getUser(userId);
        if (!appState.currentUser.isSetup) {
            showView('setup-section');
        } else {
            loadFeed();
            showView('feed-section');
        }
    } else {
        showView('auth-section');
    }
}

// --- Authentication Logic ---
document.getElementById('show-register').onclick = (e) => { e.preventDefault(); document.getElementById('login-form-container').classList.add('hidden'); document.getElementById('register-form-container').classList.remove('hidden'); };
document.getElementById('show-login').onclick = (e) => { e.preventDefault(); document.getElementById('register-form-container').classList.add('hidden'); document.getElementById('login-form-container').classList.remove('hidden'); };

document.getElementById('register-form').addEventListener('submit', (e) => {
    e.preventDefault();
    const email = document.getElementById('reg-email').value;
    const pass = document.getElementById('reg-password').value;
    const res = DB.registerUser(email, pass);
    if(res.error) alert(res.error);
    else {
        alert("Registered! Please log in.");
        document.getElementById('show-login').click();
    }
});

document.getElementById('login-form').addEventListener('submit', (e) => {
    e.preventDefault();
    const email = document.getElementById('login-email').value;
    const pass = document.getElementById('login-password').value;
    const res = DB.loginUser(email, pass);
    if(res.error) alert(res.error);
    else { initApp(); }
});

document.getElementById('nav-logout').addEventListener('click', (e) => {
    e.preventDefault();
    DB.logoutUser();
    appState.currentUser = null;
    initApp();
});

// --- Profile Setup Logic ---
document.getElementById('setup-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const file = document.getElementById('setup-photo').files[0];
    const photoBase64 = await getBase64(file);
    
    const profileData = {
        name: document.getElementById('setup-name').value,
        username: document.getElementById('setup-username').value,
        phone: document.getElementById('setup-phone').value,
        dob: document.getElementById('setup-dob').value,
        talent: document.getElementById('setup-talent').value,
        photo: photoBase64
    };

    appState.currentUser = DB.saveProfileSetup(appState.currentUser.id, profileData);
    initApp();
});

// --- Feed & Posts Logic ---
function loadFeed() {
    const feedContainer = document.getElementById('feed-container');
    feedContainer.innerHTML = '';
    const posts = DB.getFeed();

    if(posts.length === 0) {
        feedContainer.innerHTML = `<p class="text-center" style="margin-top:50px;">No posts yet. Go to your profile to showcase your talent!</p>`;
        return;
    }

    posts.forEach(post => {
        const user = DB.getUser(post.userId);
        const isMe = user.id === appState.currentUser.id;
        const isFollowing = DB.isFollowing(appState.currentUser.id, user.id);
        const likesCount = DB.getLikesCount(post.id);
        const hasLiked = DB.hasLiked(appState.currentUser.id, post.id);

        const followBtnHtml = isMe ? '' : `<button class="follow-btn ${isFollowing ? 'following' : 'unfollowed'}" onclick="handleFollow('${user.id}')">${isFollowing ? 'Following' : 'Follow'}</button>`;
        const likeBtnStyle = hasLiked ? 'color: red;' : 'color: inherit;';

        const postHTML = `
            <div class="post-card">
                <div class="post-header">
                    <div class="post-user-info" style="cursor:pointer;" onclick="loadProfile('${user.id}')">
                        <img src="${user.photo}" class="post-avatar" alt="dp">
                        <div>
                            <strong>${user.username}</strong><br>
                            <small>${user.talent}</small>
                        </div>
                    </div>
                    ${followBtnHtml}
                </div>
                <img src="${post.image}" class="post-image" alt="talent post">
                <div class="post-actions">
                    <button onclick="handleLike('${post.id}')" style="${likeBtnStyle}">❤️ ${likesCount}</button>
                    <p style="margin-top: 10px;"><strong>${user.username}</strong> ${post.caption}</p>
                </div>
            </div>
        `;
        feedContainer.insertAdjacentHTML('beforeend', postHTML);
    });
}

// --- Follow & Like Handlers (Global Scope for inline onclick) ---
window.handleFollow = function(targetUserId) {
    DB.toggleFollow(appState.currentUser.id, targetUserId);
    loadFeed(); // Refresh UI
};

window.handleLike = function(postId) {
    DB.toggleLike(appState.currentUser.id, postId);
    loadFeed(); // Refresh UI
};

// --- Profile Page Logic ---
window.loadProfile = function(userIdToLoad) {
    const userId = userIdToLoad || appState.currentUser.id;
    const user = DB.getUser(userId);
    const stats = DB.getFollowStats(userId);
    const posts = DB.getUserPosts(userId);

    // Populate Info
    document.getElementById('prof-image').src = user.photo;
    document.getElementById('prof-username').innerText = user.username;
    document.getElementById('prof-name').innerText = user.name;
    document.getElementById('prof-talent').innerText = user.talent;
    document.getElementById('prof-followers').innerText = stats.followers;
    document.getElementById('prof-following').innerText = stats.following;
    document.getElementById('prof-posts-count').innerText = posts.length;

    // Toggle Create Post Form (Only show on my own profile)
    const createPostSection = document.querySelector('.create-post');
    if (userId === appState.currentUser.id) {
        createPostSection.classList.remove('hidden');
    } else {
        createPostSection.classList.add('hidden');
    }

    // Populate Grid
    const grid = document.getElementById('profile-grid');
    grid.innerHTML = '';
    posts.forEach(post => {
        grid.insertAdjacentHTML('beforeend', `<img src="${post.image}" class="grid-item">`);
    });

    showView('profile-section');
};

document.getElementById('create-post-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const file = document.getElementById('post-image').files[0];
    const caption = document.getElementById('post-caption').value;
    
    try {
        const imageBase64 = await getBase64(file);
        DB.createPost(appState.currentUser.id, imageBase64, caption);
        document.getElementById('create-post-form').reset();
        loadProfile(); // Refresh my profile
    } catch(err) {
        alert("Image file too large for LocalStorage simulation. Please use a smaller image under 500kb.");
    }
});

// --- Navigation Listeners ---
document.getElementById('nav-home').addEventListener('click', (e) => { e.preventDefault(); loadFeed(); showView('feed-section'); closeMobileNav(); });
document.getElementById('nav-profile').addEventListener('click', (e) => { e.preventDefault(); loadProfile(); closeMobileNav(); });

// --- Hamburger Menu Logic ---
const hamburger = document.getElementById('hamburger');
const navLinks = document.getElementById('nav-links');

hamburger.addEventListener('click', () => {
    navLinks.classList.toggle('active');
});

function closeMobileNav() {
    navLinks.classList.remove('active');
}

// Start App
initApp();
