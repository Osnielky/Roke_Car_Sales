// Test upload to Google Cloud Storage
const { Storage } = require('@google-cloud/storage');
const fs = require('fs');
const path = require('path');

async function testUpload() {
  try {
    const storage = new Storage({
      keyFilename: './service-account.json',
      projectId: 'precise-crowbar-474919-j5',
    });

    const bucketName = 'roke-car-images';
    const bucket = storage.bucket(bucketName);
    
    // Create a test file
    const testContent = 'Test upload from Car Sales App - ' + new Date().toISOString();
    const testFileName = `test-${Date.now()}.txt`;
    const tempFilePath = path.join(__dirname, testFileName);
    
    fs.writeFileSync(tempFilePath, testContent);
    
    console.log(`📤 Uploading test file: ${testFileName}`);
    
    // Upload file
    const [file] = await bucket.upload(tempFilePath, {
      destination: `car-images/${testFileName}`,
      metadata: {
        cacheControl: 'public, max-age=31536000',
      },
    });
    
    // Make file public
    await file.makePublic();
    
    const publicUrl = `https://storage.googleapis.com/${bucketName}/car-images/${testFileName}`;
    
    console.log(`✅ File uploaded successfully!`);
    console.log(`🔗 Public URL: ${publicUrl}`);
    
    // Clean up local test file
    fs.unlinkSync(tempFilePath);
    
    console.log(`🧹 Temporary file cleaned up`);
    
    return publicUrl;
    
  } catch (error) {
    console.error('❌ Upload failed:', error.message);
  }
}

testUpload();