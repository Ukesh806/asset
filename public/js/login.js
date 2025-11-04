class LoginManager {
    constructor() {
        this.loginForm = document.getElementById('loginForm');
        this.setupEventListeners();
        this.checkExistingSession();
    }

    setupEventListeners() {
        this.loginForm.addEventListener('submit', (e) => this.handleLogin(e));
    }

    checkExistingSession() {
        const currentUser = localStorage.getItem('currentUser');
        const isLoggedIn = sessionStorage.getItem('isLoggedIn');
        if (currentUser && isLoggedIn) {
            window.location.href = 'index.html';
        }
    }

    async handleLogin(e) {
        e.preventDefault();

        try {
            const formData = new FormData(this.loginForm);
            const loginData = {
                username: formData.get('username'),
                password: formData.get('password')
            };

            console.log('Sending login request with data:', {
                username: loginData.username,
                password: '***'
            });

            const response = await fetch('/api/login', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify(loginData)
            });

            console.log('Response status:', response.status);
            console.log('Response headers:', response.headers);

            let data;

            try {
                data = await response.json();
                console.log('Response data:', data);
            } catch (jsonError) {
                console.error('Error parsing response:', jsonError);
                throw new Error('Server response is not valid JSON');
            }

            if (response.ok) {
                const userData = {
                    id: data.id,
                    name: data.name,
                    role: data.role,
                    department_name: data.department_name,
                    branch_name: data.branch_name,
                    loginTime: new Date().toISOString()
                };

                console.log('Login successful, user data:', userData);
                localStorage.setItem('currentUser', JSON.stringify(userData));
                sessionStorage.setItem('isLoggedIn', 'true');
                window.location.href = '/employees.html';
            } else {
                console.error('Login failed:', data);
                this.showError(data.error || 'Login failed. Please check your credentials.');
            }

        } catch (error) {
            console.error('Login error:', error);
            this.showError(error.message || 'Login failed. Please try again.');
        }
    }

    showError(message) {
        const errorDiv = document.getElementById('loginError');
        if (errorDiv) {
            errorDiv.textContent = message;
            errorDiv.style.display = 'block';
        } else {
            alert(message);
        }
    }
}

const loginManager = new LoginManager();
