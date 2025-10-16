// Script to create bucket in Google Cloud Storage
const { Storage } = require('@google-cloud/storage');

async function createBucket() {
  try {
    const storage = new Storage({
      keyFilename: './service-account.json',
      projectId: 'precise-crowbar-474919-j5',
    });

    const bucketName = 'roke-car-images';
    
    // Check if bucket exists
    const [buckets] = await storage.getBuckets();
    const bucketExists = buckets.some(bucket => bucket.name === bucketName);
    
    if (bucketExists) {
      console.log(`✅ Bucket ${bucketName} already exists`);
    } else {
      console.log(`Creating bucket ${bucketName}...`);
      
      // Create bucket
      const [bucket] = await storage.createBucket(bucketName, {
        location: 'US',
        storageClass: 'STANDARD',
      });
      
      console.log(`✅ Bucket ${bucket.name} created successfully`);
    }
    
    // Make bucket public for reading
    const bucket = storage.bucket(bucketName);
    
    try {
      await bucket.addBinding('roles/storage.objectViewer', ['allUsers']);
      console.log(`✅ Bucket ${bucketName} is now publicly readable`);
    } catch (error) {
      console.log(`⚠️ Could not make bucket public: ${error.message}`);
    }
    
    // Set CORS policy
    await bucket.setCorsConfiguration([
      {
        maxAgeSeconds: 3600,
        method: ['GET', 'POST', 'PUT', 'DELETE', 'HEAD'],
        origin: ['http://localhost:3001', 'http://localhost:3000'],
        responseHeader: ['Content-Type', 'Access-Control-Allow-Origin'],
      },
    ]);
    
    console.log(`✅ CORS policy configured for ${bucketName}`);
    
  } catch (error) {
    console.error('❌ Error:', error.message);
  }
}

createBucket();