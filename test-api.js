import fetch from 'node-fetch';

async function testAPI() {
    try {
        // Create test employee
        console.log('Creating test employee...');
        const createResponse = await fetch('http://localhost:5051/api/employees', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                name: 'test_user',
                password: 'test123',
                position: 'manager',
                departmentId: 1,
                branchId: 1
            })
        });
        
        const createResult = await createResponse.json();
        console.log('Create result:', createResult);

        // Try to login
        console.log('\nTesting login...');
        const loginResponse = await fetch('http://localhost:5051/api/login', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                username: 'test_user',
                password: 'test123'
            })
        });
        
        const loginResult = await loginResponse.json();
        console.log('Login result:', loginResult);
    } catch (error) {
        console.error('Error:', error);
    }
}

testAPI();
