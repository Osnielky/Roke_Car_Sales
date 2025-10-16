const express = require('express');
const cors = require('cors');

const app = express();
const PORT = 3002;

app.use(cors());
app.use(express.json());

app.get('/health', (req, res) => {
  res.json({ 
    status: 'OK', 
    service: 'Test Backend',
    port: PORT,
    timestamp: new Date().toISOString()
  });
});

app.listen(PORT, () => {
  console.log(`✅ Test Backend running on http://localhost:${PORT}`);
}).on('error', (err) => {
  console.error('❌ Server error:', err);
});

console.log('🚀 Starting test backend...');