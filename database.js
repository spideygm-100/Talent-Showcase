// Database Simulation using LocalStorage
const DB = {
    init() {
        if (!localStorage.getItem('users')) localStorage.setItem('users', JSON.stringify([]));
        if (!localStorage.getItem('posts')) localStorage.setItem('posts', JSON.stringify([]));
        if (!localStorage.getItem('follows')) localStorage.setItem('follows', JSON.stringify([])); // {followerId, followingId}
        if (!localStorage.getItem('likes')) localStorage.setItem('likes', JSON.stringify([])); // {userId, postId}
    },

    // --- Authentication ---
    registerUser(email, password) {
        let users = JSON.parse(localStorage.getItem('users'));
        if (users.find(u => u.email === email)) return { error: "Email already exists" };
        
        let newUser = { id: Date.now().toString(), email, password, isSetup: false };
        users.push(newUser);
        localStorage.setItem('users', JSON.stringify(users));
        return { success: true, user: newUser };
    },

    loginUser(email, password) {
        let users = JSON.parse(localStorage.getItem('users'));
        let user = users.find(u => u.email === email && u.password === password);
        if (user) {
            localStorage.setItem('session', user.id);
            return { success: true, user };
        }
        return { error: "Invalid credentials" };
    },

    logoutUser() { localStorage.removeItem('session'); },
    getCurrentUserId() { return localStorage.getItem('session'); },

    // --- Profiles ---
    saveProfileSetup(userId, profileData) {
        let users = JSON.parse(localStorage.getItem('users'));
        let userIndex = users.findIndex(u => u.id === userId);
        if (userIndex > -1) {
            users[userIndex] = { ...users[userIndex], ...profileData, isSetup: true };
            localStorage.setItem('users', JSON.stringify(users));
            return users[userIndex];
        }
    },

    getUser(userId) {
        let users = JSON.parse(localStorage.getItem('users'));
        return users.find(u => u.id === userId);
    },

    // --- Posts ---
    createPost(userId, imageBase64, caption) {
        let posts = JSON.parse(localStorage.getItem('posts'));
        let newPost = { id: Date.now().toString(), userId, image: imageBase64, caption, timestamp: Date.now() };
        posts.push(newPost);
        localStorage.setItem('posts', JSON.stringify(posts));
    },

    getFeed() {
        let posts = JSON.parse(localStorage.getItem('posts'));
        return posts.sort((a, b) => b.timestamp - a.timestamp); // Newest first
    },

    getUserPosts(userId) {
        let posts = JSON.parse(localStorage.getItem('posts'));
        return posts.filter(p => p.userId === userId).sort((a, b) => b.timestamp - a.timestamp);
    },

    // --- Follows & Likes ---
    toggleFollow(followerId, followingId) {
        let follows = JSON.parse(localStorage.getItem('follows'));
        let existingIndex = follows.findIndex(f => f.followerId === followerId && f.followingId === followingId);
        
        if (existingIndex > -1) follows.splice(existingIndex, 1); // Unfollow
        else follows.push({ followerId, followingId }); // Follow
        
        localStorage.setItem('follows', JSON.stringify(follows));
    },

    isFollowing(followerId, followingId) {
        let follows = JSON.parse(localStorage.getItem('follows'));
        return follows.some(f => f.followerId === followerId && f.followingId === followingId);
    },

    getFollowStats(userId) {
        let follows = JSON.parse(localStorage.getItem('follows'));
        let followers = follows.filter(f => f.followingId === userId).length;
        let following = follows.filter(f => f.followerId === userId).length;
        return { followers, following };
    },

    toggleLike(userId, postId) {
        let likes = JSON.parse(localStorage.getItem('likes'));
        let existingIndex = likes.findIndex(l => l.userId === userId && l.postId === postId);
        
        if (existingIndex > -1) likes.splice(existingIndex, 1); // Unlike
        else likes.push({ userId, postId }); // Like
        
        localStorage.setItem('likes', JSON.stringify(likes));
    },

    getLikesCount(postId) {
        let likes = JSON.parse(localStorage.getItem('likes'));
        return likes.filter(l => l.postId === postId).length;
    },
    
    hasLiked(userId, postId) {
        let likes = JSON.parse(localStorage.getItem('likes'));
        return likes.some(l => l.userId === userId && l.postId === postId);
    }
};

// Initialize DB on load
DB.init();
