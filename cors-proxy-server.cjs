const express = require('express');
const cors = require('cors');
const fetch = require('node-fetch');

const app = express();
const PORT = 3002;

// Enable CORS for all routes
app.use(cors());
app.use(express.json());

// Proxy endpoint for Firestore
app.all('/firestore/*', async (req, res) => {
  try {
    const firestoreUrl = `https://firestore.googleapis.com/v1${req.url.replace('/firestore', '')}`;
    
    console.log(`🔄 Proxying ${req.method} request to:`, firestoreUrl);
    
    const options = {
      method: req.method,
      headers: {
        'Content-Type': 'application/json',
        ...req.headers
      },
      body: req.method !== 'GET' ? JSON.stringify(req.body) : undefined
    };

    // Remove host header to avoid conflicts
    delete options.headers.host;
    delete options.headers.origin;
    delete options.headers.referer;

    const response = await fetch(firestoreUrl, options);
    const data = await response.text();
    
    console.log(`✅ Response status: ${response.status}`);
    
    res.status(response.status);
    res.set('Content-Type', response.headers.get('content-type') || 'application/json');
    res.send(data);
    
  } catch (error) {
    console.error('❌ Proxy error:', error);
    res.status(500).json({ error: 'Proxy server error' });
  }
});

app.listen(PORT, () => {
  console.log(`🚀 CORS Proxy server running on http://localhost:${PORT}`);
  console.log(`📡 Proxying Firestore requests to avoid CORS issues`);
});

module.exports = app;