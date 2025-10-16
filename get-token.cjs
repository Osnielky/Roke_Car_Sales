// Script to get access token from service account for Google Cloud Storage and Firestore
const fs = require('fs');
const { GoogleAuth } = require('google-auth-library');

async function getAccessToken() {
  try {
    const auth = new GoogleAuth({
      keyFilename: './service-account.json',
      scopes: [
        'https://www.googleapis.com/auth/devstorage.full_control',
        'https://www.googleapis.com/auth/datastore'
      ],
    });

    const client = await auth.getClient();
    const accessToken = await client.getAccessToken();
    
    console.log('Access Token:', accessToken.token);
    
    // Update .env.local file
    const envPath = './.env.local';
    let envContent = fs.readFileSync(envPath, 'utf8');
    
    // Replace the token line
    envContent = envContent.replace(
      /VITE_GCS_ACCESS_TOKEN=.*/,
      `VITE_GCS_ACCESS_TOKEN=${accessToken.token}`
    );
    
    fs.writeFileSync(envPath, envContent);
    console.log('✅ Access token updated in .env.local');
    
    return accessToken.token;
  } catch (error) {
    console.error('❌ Error getting access token:', error);
  }
}

getAccessToken();