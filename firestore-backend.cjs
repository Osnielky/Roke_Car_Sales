const express = require('express');
const cors = require('cors');
const { GoogleAuth } = require('google-auth-library');
const app = express();
const PORT = 3002;

// Middleware
app.use(cors());
app.use(express.json());

// Google Auth setup
const auth = new GoogleAuth({
  keyFile: './service-account.json',
  scopes: [
    'https://www.googleapis.com/auth/datastore',
    'https://www.googleapis.com/auth/cloud-platform'
  ]
});

// Helper function to make authenticated requests to Firestore
async function makeFirestoreRequest(method, path, body = null) {
  try {
    const client = await auth.getClient();
    const projectId = 'precise-crowbar-474919-j5';
    const url = `https://firestore.googleapis.com/v1/projects/${projectId}/databases/(default)/documents${path}`;
    
    const headers = {
      'Content-Type': 'application/json'
    };
    
    const requestConfig = {
      method,
      url,
      headers
    };
    
    if (body) {
      requestConfig.data = body;
    }
    
    const response = await client.request(requestConfig);
    return { success: true, data: response.data };
  } catch (error) {
    console.error('Firestore request error:', error);
    return { 
      success: false, 
      error: error.message,
      details: error.response?.data || error
    };
  }
}

// Routes

// Test connection
app.get('/api/firestore/test', async (req, res) => {
  console.log('🔍 Testing Firestore connection...');
  const result = await makeFirestoreRequest('GET', '/cars');
  res.json(result);
});

// Get all cars
app.get('/api/firestore/cars', async (req, res) => {
  console.log('📡 Getting all cars...');
  const result = await makeFirestoreRequest('GET', '/cars');
  res.json(result);
});

// Get car by ID
app.get('/api/firestore/cars/:id', async (req, res) => {
  console.log('🔍 Getting car:', req.params.id);
  const result = await makeFirestoreRequest('GET', `/cars/${req.params.id}`);
  res.json(result);
});

// Add new car
app.post('/api/firestore/cars/:id', async (req, res) => {
  console.log('➕ Adding car:', req.params.id);
  const result = await makeFirestoreRequest('PATCH', `/cars/${req.params.id}`, req.body);
  res.json(result);
});

// Update car
app.put('/api/firestore/cars/:id', async (req, res) => {
  console.log('🔄 Updating car:', req.params.id);
  // Use PATCH to create or update the document
  const result = await makeFirestoreRequest('PATCH', `/cars/${req.params.id}`, req.body);
  res.json(result);
});

// Delete car
app.delete('/api/firestore/cars/:id', async (req, res) => {
  console.log('🗑️ Deleting car:', req.params.id);
  const result = await makeFirestoreRequest('DELETE', `/cars/${req.params.id}`);
  res.json(result);
});

// Health check
app.get('/health', (req, res) => {
  res.json({ 
    status: 'OK', 
    service: 'Firestore Backend Proxy',
    port: PORT,
    timestamp: new Date().toISOString()
  });
});

app.listen(PORT, () => {
  console.log(`🚀 Firestore Backend Proxy running on http://localhost:${PORT}`);
  console.log(`📡 Routes available:`);
  console.log(`   GET  /api/firestore/test`);
  console.log(`   GET  /api/firestore/cars`);
  console.log(`   GET  /api/firestore/cars/:id`);
  console.log(`   POST /api/firestore/cars/:id`);
  console.log(`   PUT  /api/firestore/cars/:id`);
  console.log(`   DELETE /api/firestore/cars/:id`);
  console.log(`🔗 Health check: http://localhost:${PORT}/health`);
}).on('error', (err) => {
  console.error('❌ Server error:', err);
});

// Handle process errors
process.on('uncaughtException', (error) => {
  console.error('💥 Uncaught Exception:', error);
});

process.on('unhandledRejection', (reason, promise) => {
  console.error('💥 Unhandled Rejection at:', promise, 'reason:', reason);
});

module.exports = app;