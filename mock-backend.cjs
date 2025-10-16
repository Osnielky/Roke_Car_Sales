const express = require('express');
const cors = require('cors');

const app = express();
const PORT = 3002;

app.use(cors());
app.use(express.json());

// Test routes without Firestore for now
app.get('/health', (req, res) => {
  res.json({ 
    status: 'OK', 
    service: 'Firestore Backend Proxy (Test Mode)',
    port: PORT,
    timestamp: new Date().toISOString()
  });
});

app.get('/api/firestore/test', (req, res) => {
  console.log('🔍 Testing connection (mock)...');
  res.json({
    success: true,
    data: { message: 'Test connection successful (mock)' }
  });
});

app.get('/api/firestore/cars', (req, res) => {
  console.log('📡 Getting all cars (mock)...');
  res.json({
    success: true,
    data: {
      documents: [
        {
          name: 'projects/precise-crowbar-474919-j5/databases/(default)/documents/cars/test-car-1',
          fields: {
            make: { stringValue: 'Toyota' },
            model: { stringValue: 'Camry' },
            year: { integerValue: 2023 },
            price: { doubleValue: 25000 },
            saleStatus: { stringValue: 'available' }
          }
        }
      ]
    }
  });
});

app.put('/api/firestore/cars/:id', (req, res) => {
  console.log('🔄 Updating car (mock):', req.params.id, req.body);
  res.json({
    success: true,
    data: { message: `Car ${req.params.id} updated successfully (mock)` }
  });
});

app.listen(PORT, () => {
  console.log(`🚀 Mock Firestore Backend running on http://localhost:${PORT}`);
  console.log(`📡 Routes available:`);
  console.log(`   GET  /api/firestore/test`);
  console.log(`   GET  /api/firestore/cars`);
  console.log(`   PUT  /api/firestore/cars/:id`);
  console.log(`🔗 Health check: http://localhost:${PORT}/health`);
}).on('error', (err) => {
  console.error('❌ Server error:', err);
});

process.on('uncaughtException', (error) => {
  console.error('💥 Uncaught Exception:', error);
});

process.on('unhandledRejection', (reason, promise) => {
  console.error('💥 Unhandled Rejection at:', promise, 'reason:', reason);
});