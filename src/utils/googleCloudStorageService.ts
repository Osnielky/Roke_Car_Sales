// Google Cloud Storage Image Service
// Handles image uploads specifically to Google Cloud Storage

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

// Service Account interface
interface ServiceAccount {
  type: string;
  project_id: string;
  private_key_id: string;
  private_key: string;
  client_email: string;
  client_id: string;
  auth_uri: string;
  token_uri: string;
  auth_provider_x509_cert_url: string;
  universe_domain?: string;
}

class GoogleCloudStorageService {
  private bucketName: string;
  private projectId: string;
  private accessToken: string;
  private baseUrl: string;
  private serviceAccount: ServiceAccount | null = null;

  constructor() {
    // Configuration from environment variables
    this.bucketName = import.meta.env.VITE_GCS_BUCKET_NAME || 'car-images';
    this.projectId = import.meta.env.VITE_GCS_PROJECT_ID || '';
    this.accessToken = import.meta.env.VITE_GCS_ACCESS_TOKEN || '';
    this.baseUrl = 'https://storage.googleapis.com';
    
    // Try to load service account if available
    this.loadServiceAccount();
  }

  /**
   * Load service account from JSON file
   */
  private async loadServiceAccount() {
    try {
      const response = await fetch('/service-account.json');
      if (response.ok) {
        this.serviceAccount = await response.json();
        this.projectId = this.serviceAccount?.project_id || this.projectId;
      }
    } catch (error) {
      console.warn('Service account file not found, using environment variables');
    }
  }

  /**
   * Get access token using service account
   */
  private async getAccessTokenFromServiceAccount(): Promise<string> {
    if (!this.serviceAccount) {
      throw new Error('Service account not loaded');
    }

    // Create JWT assertion (for future implementation)
    // const header = {
    //   alg: 'RS256',
    //   typ: 'JWT'
    // };

    // const now = Math.floor(Date.now() / 1000);
    // const payload = {
    //   iss: this.serviceAccount.client_email,
    //   scope: 'https://www.googleapis.com/auth/devstorage.full_control',
    //   aud: this.serviceAccount.token_uri,
    //   exp: now + 3600, // 1 hour
    //   iat: now
    // };

    try {
      // For production, you would need to properly sign the JWT
      // For now, we'll use the token from environment variable
      if (this.accessToken) {
        return this.accessToken;
      }
      throw new Error('No access token available');
    } catch (error) {
      throw new Error('Failed to get access token from service account');
    }
  }

  /**
   * Get current access token
   */
  private async getCurrentAccessToken(): Promise<string> {
    if (this.accessToken) {
      return this.accessToken;
    }
    
    if (this.serviceAccount) {
      return await this.getAccessTokenFromServiceAccount();
    }
    
    throw new Error('No access token or service account available');
  }

  /**
   * Upload a single image file to Google Cloud Storage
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
          error: 'Google Cloud Storage not configured. Please check environment variables.'
        };
      }

      // Generate unique filename
      const filename = this.generateFilename(file);
      
      // Upload to Google Cloud Storage
      return await this.uploadToGCS(file, filename, onProgress);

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
      
      // Log any failures but continue with other files
      if (!result.success) {
        console.warn(`Upload failed for file ${file.name}:`, result.error);
      }
    }
    
    return results;
  }

  /**
   * Test connection to Google Cloud Storage
   */
  async testConnection(): Promise<TestResult> {
    try {
      if (!this.isConfigured()) {
        return {
          success: false,
          message: 'Google Cloud Storage credentials not configured',
          details: 'Please check your environment variables (GCS_PROJECT_ID, GCS_ACCESS_TOKEN, etc.)'
        };
      }

      // Get current access token
      const token = await this.getCurrentAccessToken();

      // Test by trying to list the bucket
      const response = await fetch(`${this.baseUrl}/storage/v1/b/${this.bucketName}`, {
        method: 'GET',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      });

      if (response.ok) {
        const bucketInfo = await response.json();
        return {
          success: true,
          message: 'Google Cloud Storage connection successful',
          details: {
            bucketName: bucketInfo.name,
            location: bucketInfo.location,
            storageClass: bucketInfo.storageClass,
            timeCreated: bucketInfo.timeCreated
          }
        };
      } else {
        const errorData = await response.text();
        return {
          success: false,
          message: 'Google Cloud Storage connection failed',
          details: `Status: ${response.status} - ${errorData}`
        };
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
      const testContent = new Blob(['Test upload from Car Sales App - Google Cloud Storage'], { type: 'text/plain' });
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
      provider: 'Google Cloud Storage',
      bucketName: this.bucketName,
      projectId: this.projectId,
      hasAccessToken: !!this.accessToken,
      hasProjectId: !!this.projectId,
      isConfigured: this.isConfigured(),
      baseUrl: this.baseUrl
    };
  }

  // Private helper methods

  private isConfigured(): boolean {
    return !!(this.bucketName && this.projectId && this.accessToken);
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

  private async uploadToGCS(file: File, filename: string, onProgress?: (progress: UploadProgress) => void): Promise<UploadResult> {
    try {
      // Get current access token
      const token = await this.getCurrentAccessToken();
      
      // Upload URL for Google Cloud Storage
      const uploadUrl = `${this.baseUrl}/upload/storage/v1/b/${this.bucketName}/o?uploadType=media&name=${encodeURIComponent(filename)}`;
      
      // Create XMLHttpRequest for progress tracking
      return new Promise((resolve) => {
        const xhr = new XMLHttpRequest();
        
        xhr.upload.onprogress = (event) => {
          if (event.lengthComputable && onProgress) {
            const progress = {
              loaded: event.loaded,
              total: event.total,
              percentage: Math.round((event.loaded / event.total) * 100)
            };
            onProgress(progress);
          }
        };

        xhr.onload = () => {
          if (xhr.status === 200) {
            // Make the uploaded file public
            this.makeFilePublic(filename).then(() => {
              const publicUrl = `${this.baseUrl}/${this.bucketName}/${filename}`;
              resolve({
                success: true,
                url: publicUrl
              });
            }).catch(() => {
              // Even if making public fails, the upload succeeded
              const publicUrl = `${this.baseUrl}/${this.bucketName}/${filename}`;
              resolve({
                success: true,
                url: publicUrl
              });
            });
          } else {
            resolve({
              success: false,
              error: `Upload failed with status: ${xhr.status}`
            });
          }
        };

        xhr.onerror = () => {
          resolve({
            success: false,
            error: 'Upload failed due to network error'
          });
        };

        xhr.open('POST', uploadUrl);
        xhr.setRequestHeader('Authorization', `Bearer ${token}`);
        xhr.setRequestHeader('Content-Type', file.type);
        xhr.send(file);
      });

    } catch (error) {
      return {
        success: false,
        error: `Google Cloud Storage upload error: ${error instanceof Error ? error.message : 'Unknown error'}`
      };
    }
  }

  private async makeFilePublic(filename: string): Promise<void> {
    try {
      // Get current access token
      const token = await this.getCurrentAccessToken();
      const url = `${this.baseUrl}/storage/v1/b/${this.bucketName}/o/${encodeURIComponent(filename)}/acl`;
      
      await fetch(url, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          entity: 'allUsers',
          role: 'READER'
        })
      });
    } catch (error) {
      console.warn('Failed to make file public:', error);
      // Don't throw error, file upload still succeeded
    }
  }

  /**
   * Delete a file from Google Cloud Storage
   * @param filename The filename to delete
   */
  async deleteFile(filename: string): Promise<boolean> {
    try {
      const url = `${this.baseUrl}/storage/v1/b/${this.bucketName}/o/${encodeURIComponent(filename)}`;
      
      const response = await fetch(url, {
        method: 'DELETE',
        headers: {
          'Authorization': `Bearer ${this.accessToken}`
        }
      });

      return response.ok;
    } catch (error) {
      console.error('Delete file error:', error);
      return false;
    }
  }

  /**
   * Get file metadata
   * @param filename The filename to get metadata for
   */
  async getFileMetadata(filename: string): Promise<any> {
    try {
      const url = `${this.baseUrl}/storage/v1/b/${this.bucketName}/o/${encodeURIComponent(filename)}`;
      
      const response = await fetch(url, {
        headers: {
          'Authorization': `Bearer ${this.accessToken}`
        }
      });

      if (response.ok) {
        return await response.json();
      }
      return null;
    } catch (error) {
      console.error('Get file metadata error:', error);
      return null;
    }
  }
}

// Export singleton instance
export const googleCloudStorageService = new GoogleCloudStorageService();
export default googleCloudStorageService;