// Fix bucket permissions
const { Storage } = require('@google-cloud/storage');

async function fixBucketPermissions() {
  try {
    const storage = new Storage({
      keyFilename: './service-account.json',
      projectId: 'precise-crowbar-474919-j5',
    });

    const bucketName = 'roke-car-images';
    const bucket = storage.bucket(bucketName);
    
    console.log('📋 Checking bucket configuration...');
    
    // Get bucket metadata
    const [metadata] = await bucket.getMetadata();
    console.log('Current uniform bucket-level access:', metadata.uniformBucketLevelAccess);
    
    // Disable uniform bucket-level access
    if (metadata.uniformBucketLevelAccess && metadata.uniformBucketLevelAccess.enabled) {
      console.log('🔧 Disabling uniform bucket-level access...');
      
      await bucket.setMetadata({
        uniformBucketLevelAccess: {
          enabled: false
        }
      });
      
      console.log('✅ Uniform bucket-level access disabled');
    }
    
    // Set bucket to be publicly readable
    console.log('🔓 Making bucket publicly readable...');
    
    try {
      await bucket.makePublic();
      console.log('✅ Bucket is now publicly readable');
    } catch (error) {
      console.log('⚠️ Could not make entire bucket public:', error.message);
      console.log('💡 Individual files will be made public after upload');
    }
    
  } catch (error) {
    console.error('❌ Error:', error.message);
  }
}

fixBucketPermissions();