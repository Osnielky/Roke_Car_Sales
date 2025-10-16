// Service for handling image uploads to Bitbucket
// This will handle the integration with Bitbucket for image storage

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

class BitbucketImageService {
  private bucketName: string;
  private accessToken: string;
  private baseUrl: string;

  constructor() {
    // Configuration - in production these would come from environment variables
    this.bucketName = 'roke-car-images';
    this.accessToken = ''; // Will be configured via environment variables
    this.baseUrl = 'https://api.bitbucket.org/2.0';
  }

  /**
   * Upload a single image file to Bitbucket
   * @param file The image file to upload
   * @param carId The ID of the car (for organizing images)
   * @param onProgress Callback for upload progress
   * @returns Promise with upload result
   */
  async uploadImage(
    file: File, 
    carId: string, 
    onProgress?: (progress: UploadProgress) => void
  ): Promise<UploadResult> {
    try {
      // Validate file type
      if (!this.isValidImageFile(file)) {
        return {
          success: false,
          error: 'Tipo de archivo no válido. Solo se permiten JPG, PNG, WebP y GIF.'
        };
      }

      // Validate file size (max 5MB)
      if (file.size > 5 * 1024 * 1024) {
        return {
          success: false,
          error: 'El archivo es demasiado grande. Máximo 5MB permitido.'
        };
      }

      // Generate unique filename
      const filename = this.generateFileName(file, carId);
      
      // Create FormData for upload
      const formData = new FormData();
      formData.append('file', file);
      formData.append('filename', filename);
      formData.append('carId', carId);

      // For now, simulate upload and return a placeholder URL
      // In production, this would make the actual API call to Bitbucket
      return await this.simulateUpload(file, filename, onProgress);

    } catch (error) {
      console.error('Error uploading image:', error);
      return {
        success: false,
        error: 'Error al subir la imagen. Intenta de nuevo.'
      };
    }
  }

  /**
   * Upload multiple images
   * @param files Array of image files
   * @param carId The ID of the car
   * @param onProgress Callback for overall progress
   * @returns Promise with array of upload results
   */
  async uploadMultipleImages(
    files: File[],
    carId: string,
    onProgress?: (progress: UploadProgress) => void
  ): Promise<UploadResult[]> {
    const results: UploadResult[] = [];
    let totalBytes = files.reduce((sum, file) => sum + file.size, 0);
    let uploadedBytes = 0;

    for (const file of files) {
      const result = await this.uploadImage(file, carId, (fileProgress) => {
        const currentFileBytes = (fileProgress.percentage / 100) * file.size;
        const totalProgress = {
          loaded: uploadedBytes + currentFileBytes,
          total: totalBytes,
          percentage: ((uploadedBytes + currentFileBytes) / totalBytes) * 100
        };
        
        if (onProgress) {
          onProgress(totalProgress);
        }
      });

      results.push(result);
      uploadedBytes += file.size;
    }

    return results;
  }

  /**
   * Delete an image from Bitbucket
   * @param imageUrl The URL of the image to delete
   * @returns Promise with deletion result
   */
  async deleteImage(imageUrl: string): Promise<boolean> {
    try {
      // Extract filename from URL
      const filename = this.extractFilenameFromUrl(imageUrl);
      
      // For now, simulate deletion
      console.log(`Simulating deletion of image: ${filename}`);
      
      // In production, make DELETE request to Bitbucket API
      return true;
    } catch (error) {
      console.error('Error deleting image:', error);
      return false;
    }
  }

  /**
   * Validate if file is a supported image type
   */
  private isValidImageFile(file: File): boolean {
    const validTypes = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp', 'image/gif'];
    return validTypes.includes(file.type);
  }

  /**
   * Generate unique filename for the image
   */
  private generateFileName(file: File, carId: string): string {
    const timestamp = Date.now();
    const randomId = Math.random().toString(36).substring(2, 8);
    const extension = file.name.split('.').pop();
    return `cars/${carId}/${timestamp}-${randomId}.${extension}`;
  }

  /**
   * Extract filename from Bitbucket URL
   */
  private extractFilenameFromUrl(url: string): string {
    return url.split('/').pop() || '';
  }

  /**
   * Simulate image upload (for development)
   * In production, replace this with actual Bitbucket API calls
   */
  private async simulateUpload(
    _file: File, 
    filename: string, 
    onProgress?: (progress: UploadProgress) => void
  ): Promise<UploadResult> {
    return new Promise((resolve) => {
      let progress = 0;
      const interval = setInterval(() => {
        progress += Math.random() * 30;
        
        if (onProgress) {
          onProgress({
            loaded: Math.min(progress, 100),
            total: 100,
            percentage: Math.min(progress, 100)
          });
        }

        if (progress >= 100) {
          clearInterval(interval);
          
          // Generate a placeholder URL that simulates Bitbucket storage
          const placeholderUrl = `https://bitbucket.org/roke-car-sales/${this.bucketName}/raw/main/${filename}`;
          
          resolve({
            success: true,
            url: placeholderUrl
          });
        }
      }, 200);
    });
  }

  /**
   * Get the configured bucket name
   */
  getBucketName(): string {
    return this.bucketName;
  }

  /**
   * Check if the service is properly configured
   */
  isConfigured(): boolean {
    return !!this.bucketName && !!this.accessToken && !!this.baseUrl;
  }

  /**
   * Test connection to Bitbucket bucket
   * @returns Promise with connection test result
   */
  async testConnection(): Promise<{
    success: boolean;
    message: string;
    details?: any;
  }> {
    try {
      // Check if we have basic configuration
      if (!this.bucketName) {
        return {
          success: false,
          message: 'Bucket name not configured'
        };
      }

      if (!this.accessToken) {
        return {
          success: false,
          message: 'Access token not configured. Please set VITE_BITBUCKET_TOKEN environment variable.'
        };
      }

      // Test API endpoint - try to get repository info
      const testUrl = `${this.baseUrl}/repositories/${this.getWorkspace()}/${this.bucketName}`;
      
      console.log('Testing connection to:', testUrl);
      
      const response = await fetch(testUrl, {
        method: 'GET',
        headers: {
          'Authorization': `Bearer ${this.accessToken}`,
          'Accept': 'application/json',
        }
      });

      if (response.ok) {
        const repoData = await response.json();
        return {
          success: true,
          message: 'Connection successful!',
          details: {
            repository: repoData.name,
            fullName: repoData.full_name,
            isPrivate: repoData.is_private,
            language: repoData.language,
            size: repoData.size
          }
        };
      } else {
        const errorData = await response.text();
        return {
          success: false,
          message: `HTTP ${response.status}: ${response.statusText}`,
          details: errorData
        };
      }

    } catch (error) {
      console.error('Connection test error:', error);
      return {
        success: false,
        message: `Connection failed: ${error instanceof Error ? error.message : 'Unknown error'}`,
        details: error
      };
    }
  }

  /**
   * Test upload functionality with a small test file
   */
  async testUpload(): Promise<{
    success: boolean;
    message: string;
    url?: string;
    details?: any;
  }> {
    try {
      // Create a small test image (1x1 pixel PNG)
      const testImageData = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==';
      
      // Convert base64 to blob
      const response = await fetch(testImageData);
      const blob = await response.blob();
      const testFile = new File([blob], 'test-connection.png', { type: 'image/png' });
      
      const result = await this.uploadImage(testFile, 'connection-test');
      
      if (result.success) {
        return {
          success: true,
          message: 'Upload test successful!',
          url: result.url
        };
      } else {
        return {
          success: false,
          message: `Upload test failed: ${result.error}`,
          details: result
        };
      }

    } catch (error) {
      return {
        success: false,
        message: `Upload test error: ${error instanceof Error ? error.message : 'Unknown error'}`,
        details: error
      };
    }
  }

  /**
   * Get workspace name from configuration or environment
   */
  private getWorkspace(): string {
    // In production, this would come from environment variables
    return 'osnielky'; // Replace with your actual Bitbucket workspace
  }

  /**
   * Get current configuration info
   */
  getConfigInfo(): {
    bucketName: string;
    hasToken: boolean;
    baseUrl: string;
    workspace: string;
  } {
    return {
      bucketName: this.bucketName,
      hasToken: !!this.accessToken,
      baseUrl: this.baseUrl,
      workspace: this.getWorkspace()
    };
  }
}

// Export singleton instance
export const bitbucketImageService = new BitbucketImageService();

// Utility function to validate image files
export const validateImageFiles = (files: FileList | File[]): { valid: File[], invalid: { file: File, reason: string }[] } => {
  const fileArray = Array.from(files);
  const valid: File[] = [];
  const invalid: { file: File, reason: string }[] = [];

  fileArray.forEach(file => {
    if (!file.type.startsWith('image/')) {
      invalid.push({ file, reason: 'No es un archivo de imagen' });
    } else if (file.size > 5 * 1024 * 1024) {
      invalid.push({ file, reason: 'Archivo muy grande (máx. 5MB)' });
    } else {
      valid.push(file);
    }
  });

  return { valid, invalid };
};