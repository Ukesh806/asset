class AuthManager {
    constructor() {
        this.checkAuthentication();
        this.setupLogoutHandler();
        this.updateUserDisplay();
    }

    checkAuthentication() {
        const currentPage = window.location.pathname.split('/').pop() || 'index.html';
        
        // Don't check auth for login page
        if (currentPage === 'login.html') {
            const currentUser = localStorage.getItem('currentUser');
            const isLoggedIn = sessionStorage.getItem('isLoggedIn');
            if (currentUser && isLoggedIn) {
                window.location.href = 'index.html';
            }
            return;
        }

        const currentUser = localStorage.getItem('currentUser');
        const isLoggedIn = sessionStorage.getItem('isLoggedIn');

        if (!currentUser || !isLoggedIn) {
            // Clear any stale data
            localStorage.removeItem('currentUser');
            sessionStorage.removeItem('isLoggedIn');
            // Redirect to login
            window.location.href = 'login.html';
            return;
        }

        try {
            // Check if login is recent (within 24 hours)
            const userData = JSON.parse(currentUser);
            const loginTime = new Date(userData.loginTime);
            const now = new Date();
            const hoursSinceLogin = (now - loginTime) / (1000 * 60 * 60);

            if (hoursSinceLogin > 24) {
                this.handleLogout();
                return;
            }
        } catch (error) {
            console.error('Error checking authentication:', error);
            this.handleLogout();
        }
    }

    setupLogoutHandler() {
        // Update all logout buttons
        document.querySelectorAll('[onclick="logout()"]').forEach(button => {
            button.onclick = (e) => {
                e.preventDefault();
                this.handleLogout();
            };
        });
    }

    handleLogout() {
        if (confirm('Are you sure you want to logout?')) {
            localStorage.removeItem('currentUser');
            sessionStorage.removeItem('isLoggedIn');
            window.location.href = 'login.html';
        }
    }

    updateUserDisplay() {
        const currentUser = localStorage.getItem('currentUser');
        if (currentUser) {
            try {
                const userData = JSON.parse(currentUser);
                const userNameSpan = document.getElementById('currentUserName');
                if (userNameSpan) {
                    userNameSpan.textContent = userData.name;
                }
            } catch (error) {
                console.error('Error updating user display:', error);
            }
        }
    }
}

// Initialize auth manager
const authManager = new AuthManager();
