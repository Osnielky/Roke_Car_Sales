// Cloud Storage Image Service
// Handles image uploads to cloud storage bucket (AWS S3, Google Cloud, Azure, etc.)

export interface UploadProgress {
  loaded: number;
  total: number;
  percentage: number;
}

export interface UploadResult {
  success: boolean;
  url?: string;
  error?: string;
}

export interface TestResult {
  success: boolean;
  message: string;
  details?: any;
}

class CloudStorageImageService {
  private bucketName: string;
  private region: string;
  private endpoint: string;
  private accessKey: string;
  private secretKey: string;
  private provider: string;

  constructor() {
    // Configuration from environment variables
    this.bucketName = import.meta.env.VITE_CLOUD_BUCKET_NAME || 'car-images';
    this.region = import.meta.env.VITE_CLOUD_REGION || 'us-east-1';
    this.endpoint = import.meta.env.VITE_CLOUD_ENDPOINT || '';
    this.accessKey = import.meta.env.VITE_CLOUD_ACCESS_KEY || '';
    this.secretKey = import.meta.env.VITE_CLOUD_SECRET_KEY || '';
    this.provider = import.meta.env.VITE_CLOUD_PROVIDER || 'aws'; // aws, gcp, azure, s3-compatible
  }

  /**
   * Upload a single image file to cloud storage
   * @param file The image file to upload
   * @param onProgress Optional callback for upload progress
   * @returns Promise<UploadResult>
   */
  async uploadImage(
    file: File, 
    onProgress?: (progress: UploadProgress) => void
  ): Promise<UploadResult> {
    try {
      // Validate file
      const validation = this.validateFile(file);
      if (!validation.isValid) {
        return {
          success: false,
          error: validation.error
        };
      }

      // Check configuration
      if (!this.isConfigured()) {
        return {
          success: false,
          error: 'Cloud storage not configured. Please check environment variables.'
        };
      }

      // Generate unique filename
      const filename = this.generateFilename(file);
      
      // Upload based on provider
      switch (this.provider.toLowerCase()) {
        case 'aws':
          return await this.uploadToAWS(file, filename, onProgress);
        case 'gcp':
          return await this.uploadToGCP(file, filename, onProgress);
        case 'azure':
          return await this.uploadToAzure(file, filename, onProgress);
        case 's3-compatible':
          return await this.uploadToS3Compatible(file, filename, onProgress);
        default:
          return await this.uploadGeneric(file, filename, onProgress);
      }

    } catch (error) {
      console.error('Upload error:', error);
      return {
        success: false,
        error: `Upload failed: ${error instanceof Error ? error.message : 'Unknown error'}`
      };
    }
  }

  /**
   * Upload multiple images
   * @param files Array of image files
   * @param onProgress Progress callback
   * @returns Promise<UploadResult[]>
   */
  async uploadMultipleImages(
    files: File[],
    onProgress?: (progress: UploadProgress) => void
  ): Promise<UploadResult[]> {
    const results: UploadResult[] = [];
    
    for (let i = 0; i < files.length; i++) {
      const file = files[i];
      
      const result = await this.uploadImage(file, (fileProgress) => {
        if (onProgress) {
          // Calculate overall progress
          const overallProgress = {
            loaded: (i * 100) + fileProgress.percentage,
            total: files.length * 100,
            percentage: Math.round(((i * 100) + fileProgress.percentage) / files.length)
          };
          onProgress(overallProgress);
        }
      });
      
      results.push(result);
      
      // Stop if upload fails and user wants to stop on error
      if (!result.success) {
        console.warn(`Upload failed for file ${file.name}:`, result.error);
      }
    }
    
    return results;
  }

  /**
   * Test connection to cloud storage
   */
  async testConnection(): Promise<TestResult> {
    try {
      if (!this.isConfigured()) {
        return {
          success: false,
          message: 'Cloud storage credentials not configured',
          details: 'Please check your environment variables'
        };
      }

      // Try to list bucket or perform a simple operation based on provider
      switch (this.provider.toLowerCase()) {
        case 'aws':
          return await this.testAWSConnection();
        case 'gcp':
          return await this.testGCPConnection();
        case 'azure':
          return await this.testAzureConnection();
        case 's3-compatible':
          return await this.testS3CompatibleConnection();
        default:
          return await this.testGenericConnection();
      }

    } catch (error) {
      return {
        success: false,
        message: 'Connection test failed',
        details: error instanceof Error ? error.message : 'Unknown error'
      };
    }
  }

  /**
   * Test upload functionality
   */
  async testUpload(): Promise<TestResult> {
    try {
      // Create a small test file
      const testContent = new Blob(['Test upload from Car Sales App'], { type: 'text/plain' });
      const testFile = new File([testContent], 'test-upload.txt', { type: 'text/plain' });

      const result = await this.uploadImage(testFile);
      
      if (result.success) {
        return {
          success: true,
          message: 'Upload test successful',
          details: { url: result.url }
        };
      } else {
        return {
          success: false,
          message: 'Upload test failed',
          details: result.error
        };
      }
    } catch (error) {
      return {
        success: false,
        message: 'Upload test failed with error',
        details: error instanceof Error ? error.message : 'Unknown error'
      };
    }
  }

  /**
   * Get configuration information
   */
  getConfigInfo() {
    return {
      provider: this.provider,
      bucketName: this.bucketName,
      region: this.region,
      endpoint: this.endpoint,
      hasAccessKey: !!this.accessKey,
      hasSecretKey: !!this.secretKey,
      isConfigured: this.isConfigured()
    };
  }

  // Private helper methods

  private isConfigured(): boolean {
    return !!(this.bucketName && this.accessKey && this.secretKey);
  }

  private validateFile(file: File): { isValid: boolean; error?: string } {
    // Check file size (max 10MB)
    const maxSize = 10 * 1024 * 1024;
    if (file.size > maxSize) {
      return {
        isValid: false,
        error: 'File size exceeds 10MB limit'
      };
    }

    // Check file type
    const allowedTypes = ['image/jpeg', 'image/jpg', 'image/png', 'image/gif', 'image/webp'];
    if (!allowedTypes.includes(file.type)) {
      return {
        isValid: false,
        error: 'Invalid file type. Only JPEG, PNG, GIF, and WebP images are allowed'
      };
    }

    return { isValid: true };
  }

  private generateFilename(file: File): string {
    const timestamp = Date.now();
    const randomString = Math.random().toString(36).substring(2, 15);
    const extension = file.name.split('.').pop();
    return `car-images/${timestamp}-${randomString}.${extension}`;
  }

  // Provider-specific upload methods

  private async uploadToAWS(file: File, filename: string, _onProgress?: (progress: UploadProgress) => void): Promise<UploadResult> {
    // AWS S3 upload implementation
    try {
      const formData = new FormData();
      formData.append('key', filename);
      formData.append('file', file);

      const response = await fetch(`https://${this.bucketName}.s3.${this.region}.amazonaws.com/`, {
        method: 'POST',
        body: formData,
        headers: {
          'Authorization': `AWS ${this.accessKey}:${this.secretKey}`
        }
      });

      if (response.ok) {
        const url = `https://${this.bucketName}.s3.${this.region}.amazonaws.com/${filename}`;
        return {
          success: true,
          url: url
        };
      } else {
        return {
          success: false,
          error: `AWS S3 upload failed: ${response.statusText}`
        };
      }
    } catch (error) {
      return {
        success: false,
        error: `AWS S3 upload error: ${error instanceof Error ? error.message : 'Unknown error'}`
      };
    }
  }

  private async uploadToGCP(file: File, filename: string, _onProgress?: (progress: UploadProgress) => void): Promise<UploadResult> {
    // Google Cloud Storage upload implementation
    try {
      const url = `https://storage.googleapis.com/upload/storage/v1/b/${this.bucketName}/o?uploadType=media&name=${encodeURIComponent(filename)}`;
      
      const response = await fetch(url, {
        method: 'POST',
        body: file,
        headers: {
          'Authorization': `Bearer ${this.accessKey}`,
          'Content-Type': file.type
        }
      });

      if (response.ok) {
        const publicUrl = `https://storage.googleapis.com/${this.bucketName}/${filename}`;
        return {
          success: true,
          url: publicUrl
        };
      } else {
        return {
          success: false,
          error: `Google Cloud Storage upload failed: ${response.statusText}`
        };
      }
    } catch (error) {
      return {
        success: false,
        error: `GCP upload error: ${error instanceof Error ? error.message : 'Unknown error'}`
      };
    }
  }

  private async uploadToAzure(file: File, filename: string, _onProgress?: (progress: UploadProgress) => void): Promise<UploadResult> {
    // Azure Blob Storage upload implementation
    try {
      const url = `https://${this.accessKey}.blob.core.windows.net/${this.bucketName}/${filename}`;
      
      const response = await fetch(url, {
        method: 'PUT',
        body: file,
        headers: {
          'x-ms-blob-type': 'BlockBlob',
          'x-ms-version': '2020-04-08',
          'Authorization': `SharedKey ${this.accessKey}:${this.secretKey}`
        }
      });

      if (response.ok) {
        return {
          success: true,
          url: url
        };
      } else {
        return {
          success: false,
          error: `Azure Blob Storage upload failed: ${response.statusText}`
        };
      }
    } catch (error) {
      return {
        success: false,
        error: `Azure upload error: ${error instanceof Error ? error.message : 'Unknown error'}`
      };
    }
  }

  private async uploadToS3Compatible(file: File, filename: string, _onProgress?: (progress: UploadProgress) => void): Promise<UploadResult> {
    // S3-compatible storage (like DigitalOcean Spaces, MinIO, etc.)
    try {
      const url = `${this.endpoint}/${this.bucketName}/${filename}`;
      
      const response = await fetch(url, {
        method: 'PUT',
        body: file,
        headers: {
          'Authorization': `AWS ${this.accessKey}:${this.secretKey}`,
          'Content-Type': file.type
        }
      });

      if (response.ok) {
        return {
          success: true,
          url: url
        };
      } else {
        return {
          success: false,
          error: `S3-compatible upload failed: ${response.statusText}`
        };
      }
    } catch (error) {
      return {
        success: false,
        error: `S3-compatible upload error: ${error instanceof Error ? error.message : 'Unknown error'}`
      };
    }
  }

  private async uploadGeneric(file: File, filename: string, _onProgress?: (progress: UploadProgress) => void): Promise<UploadResult> {
    // Generic upload for custom endpoints
    try {
      const formData = new FormData();
      formData.append('file', file);
      formData.append('filename', filename);

      const response = await fetch(this.endpoint, {
        method: 'POST',
        body: formData,
        headers: {
          'Authorization': `Bearer ${this.accessKey}`
        }
      });

      if (response.ok) {
        const result = await response.json();
        return {
          success: true,
          url: result.url || `${this.endpoint}/${filename}`
        };
      } else {
        return {
          success: false,
          error: `Generic upload failed: ${response.statusText}`
        };
      }
    } catch (error) {
      return {
        success: false,
        error: `Generic upload error: ${error instanceof Error ? error.message : 'Unknown error'}`
      };
    }
  }

  // Connection test methods

  private async testAWSConnection(): Promise<TestResult> {
    try {
      const response = await fetch(`https://${this.bucketName}.s3.${this.region}.amazonaws.com/`, {
        method: 'GET',
        headers: {
          'Authorization': `AWS ${this.accessKey}:${this.secretKey}`
        }
      });

      return {
        success: response.ok,
        message: response.ok ? 'AWS S3 connection successful' : 'AWS S3 connection failed',
        details: response.ok ? 'Bucket is accessible' : `Status: ${response.status}`
      };
    } catch (error) {
      return {
        success: false,
        message: 'AWS S3 connection test failed',
        details: error instanceof Error ? error.message : 'Unknown error'
      };
    }
  }

  private async testGCPConnection(): Promise<TestResult> {
    try {
      const response = await fetch(`https://storage.googleapis.com/storage/v1/b/${this.bucketName}`, {
        headers: {
          'Authorization': `Bearer ${this.accessKey}`
        }
      });

      return {
        success: response.ok,
        message: response.ok ? 'Google Cloud Storage connection successful' : 'GCP connection failed',
        details: response.ok ? 'Bucket is accessible' : `Status: ${response.status}`
      };
    } catch (error) {
      return {
        success: false,
        message: 'GCP connection test failed',
        details: error instanceof Error ? error.message : 'Unknown error'
      };
    }
  }

  private async testAzureConnection(): Promise<TestResult> {
    try {
      const response = await fetch(`https://${this.accessKey}.blob.core.windows.net/${this.bucketName}?restype=container`, {
        headers: {
          'Authorization': `SharedKey ${this.accessKey}:${this.secretKey}`,
          'x-ms-version': '2020-04-08'
        }
      });

      return {
        success: response.ok,
        message: response.ok ? 'Azure Blob Storage connection successful' : 'Azure connection failed',
        details: response.ok ? 'Container is accessible' : `Status: ${response.status}`
      };
    } catch (error) {
      return {
        success: false,
        message: 'Azure connection test failed',
        details: error instanceof Error ? error.message : 'Unknown error'
      };
    }
  }

  private async testS3CompatibleConnection(): Promise<TestResult> {
    try {
      const response = await fetch(`${this.endpoint}/${this.bucketName}/`, {
        headers: {
          'Authorization': `AWS ${this.accessKey}:${this.secretKey}`
        }
      });

      return {
        success: response.ok,
        message: response.ok ? 'S3-compatible storage connection successful' : 'S3-compatible connection failed',
        details: response.ok ? 'Bucket is accessible' : `Status: ${response.status}`
      };
    } catch (error) {
      return {
        success: false,
        message: 'S3-compatible connection test failed',
        details: error instanceof Error ? error.message : 'Unknown error'
      };
    }
  }

  private async testGenericConnection(): Promise<TestResult> {
    try {
      const response = await fetch(this.endpoint, {
        headers: {
          'Authorization': `Bearer ${this.accessKey}`
        }
      });

      return {
        success: response.ok,
        message: response.ok ? 'Generic storage connection successful' : 'Generic connection failed',
        details: response.ok ? 'Endpoint is accessible' : `Status: ${response.status}`
      };
    } catch (error) {
      return {
        success: false,
        message: 'Generic connection test failed',
        details: error instanceof Error ? error.message : 'Unknown error'
      };
    }
  }
}

// Export singleton instance
export const cloudStorageService = new CloudStorageImageService();
export default cloudStorageService;