// Simple Express server to proxy Google Cloud requests
const express = require('express');
const cors = require('cors');
const { GoogleAuth } = require('google-auth-library');
const path = require('path');

const app = express();
const PORT = 3002;

// Middleware
app.use(cors());
app.use(express.json());

// Initialize Google Auth
const auth = new GoogleAuth({
  keyFilename: path.join(__dirname, 'service-account.json'),
  scopes: [
    'https://www.googleapis.com/auth/devstorage.full_control',
    'https://www.googleapis.com/auth/datastore'
  ],
});

let authClient = null;

// Initialize auth client
async function initAuth() {
  try {
    authClient = await auth.getClient();
    console.log('✅ Google Auth initialized');
  } catch (error) {
    console.error('❌ Auth initialization failed:', error);
  }
}

// Get fresh access token
app.get('/api/token', async (req, res) => {
  try {
    if (!authClient) {
      await initAuth();
    }
    
    const accessToken = await authClient.getAccessToken();
    
    res.json({ 
      success: true, 
      token: accessToken.token,
      expiresAt: new Date(Date.now() + 3600000).toISOString() // 1 hour from now
    });
  } catch (error) {
    console.error('Token generation error:', error);
    res.status(500).json({ 
      success: false, 
      error: error.message 
    });
  }
});

// Proxy requests to Firestore
app.all('/api/firestore/*', async (req, res) => {
  try {
    if (!authClient) {
      await initAuth();
    }

    const accessToken = await authClient.getAccessToken();
    const firestoreUrl = req.url.replace('/api/firestore', 'https://firestore.googleapis.com/v1/projects/precise-crowbar-474919-j5/databases/(default)/documents');
    
    const response = await fetch(firestoreUrl, {
      method: req.method,
      headers: {
        'Authorization': `Bearer ${accessToken.token}`,
        'Content-Type': 'application/json',
        ...req.headers
      },
      body: req.method !== 'GET' ? JSON.stringify(req.body) : undefined
    });

    const data = await response.json();
    
    if (response.ok) {
      res.json(data);
    } else {
      res.status(response.status).json(data);
    }
    
  } catch (error) {
    console.error('Proxy error:', error);
    res.status(500).json({ error: error.message });
  }
});

// Proxy requests to Cloud Storage
app.all('/api/storage/*', async (req, res) => {
  try {
    if (!authClient) {
      await initAuth();
    }

    const accessToken = await authClient.getAccessToken();
    const storageUrl = req.url.replace('/api/storage', 'https://storage.googleapis.com');
    
    const response = await fetch(storageUrl, {
      method: req.method,
      headers: {
        'Authorization': `Bearer ${accessToken.token}`,
        ...req.headers
      },
      body: req.method !== 'GET' ? req.body : undefined
    });

    if (response.ok) {
      const data = await response.text();
      res.send(data);
    } else {
      const error = await response.text();
      res.status(response.status).send(error);
    }
    
  } catch (error) {
    console.error('Storage proxy error:', error);
    res.status(500).json({ error: error.message });
  }
});

// Health check
app.get('/api/health', (req, res) => {
  res.json({ 
    status: 'OK', 
    timestamp: new Date().toISOString(),
    authReady: !!authClient 
  });
});

// Start server
app.listen(PORT, async () => {
  console.log(`🚀 Proxy server running on http://localhost:${PORT}`);
  console.log('🔑 Initializing Google Auth...');
  await initAuth();
});

module.exports = app;