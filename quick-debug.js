// Quick debug script to check database data
const { execSync } = require('child_process');

try {
    // Check if server is running
    const response = execSync('powershell -Command "try { Invoke-WebRequest -Uri \'http://localhost:5051/api/categories\' -UseBasicParsing | Select-Object -ExpandProperty Content } catch { \'Server not running\' }"', { encoding: 'utf8' });
    console.log('Categories API response:', response);
    
    const assetsResponse = execSync('powershell -Command "try { Invoke-WebRequest -Uri \'http://localhost:5051/api/assets\' -UseBasicParsing | Select-Object -ExpandProperty Content } catch { \'Server not running\' }"', { encoding: 'utf8' });
    console.log('Assets API response (first 500 chars):', assetsResponse.substring(0, 500));
    
} catch (error) {
    console.error('Error:', error.message);
}
