// Google Cloud Firestore Service with Auto Token Management
// Handles car data storage and retrieval with automatic token renewal

import { Car } from '../types';
import { tokenManager } from './tokenManager';

export interface FirestoreResult {
  success: boolean;
  data?: any;
  error?: string;
}

export interface CarWithId extends Car {
  id: string;
}

class GoogleCloudFirestoreService {
  private projectId: string;
  private accessToken: string;
  private baseUrl: string;

  constructor() {
    this.projectId = import.meta.env.VITE_GCS_PROJECT_ID || 'precise-crowbar-474919-j5';
    this.accessToken = import.meta.env.VITE_GCS_ACCESS_TOKEN || '';
    // Use local backend to avoid CORS issues
    this.baseUrl = 'http://localhost:3002/api/firestore';
    
    console.log('Firestore Service initialized (using local backend):');
    console.log('Project ID:', this.projectId);
    console.log('Backend URL:', this.baseUrl);
  }

  /**
   * Create standardized fetch options for backend requests
   */
  private getFetchOptions(method: string, body?: any): RequestInit {
    const options: RequestInit = {
      method,
      mode: 'cors',
      credentials: 'omit',
      headers: {
        'Content-Type': 'application/json',
        'Accept': 'application/json'
      }
    };
    
    if (body) {
      options.body = JSON.stringify(body);
    }
    
    return options;
  }

  /**
   * Check if response indicates token expiry and provide helpful message
   */
  private handleTokenExpiry(error: any): string {
    if (error?.error?.code === 401 && error?.error?.details?.[0]?.reason === 'ACCESS_TOKEN_EXPIRED') {
      return 'Token de acceso expirado. Por favor ejecuta "node get-token.cjs" para renovar el token.';
    }
    return error?.error?.message || 'Error desconocido';
  }

  /**
   * Get current access token with auto-renewal
   */
  private async getCurrentAccessToken(): Promise<string> {
    try {
      return await tokenManager.getCurrentToken();
    } catch (error) {
      console.error('Failed to get access token:', error);
      throw new Error('No access token available. Please run "npm run renew-token" to refresh.');
    }
  }

  /**
   * Test connection to Firestore
   */
  async testConnection(): Promise<FirestoreResult> {
    try {
      const token = await this.getCurrentAccessToken();
      console.log('Testing Firestore connection...');
      console.log('Project ID:', this.projectId);
      console.log('Base URL:', this.baseUrl);
      console.log('Token available:', !!token);
      
      // Test by trying to list the cars collection specifically
      const testUrl = `${this.baseUrl}/cars`;
      console.log('Test URL:', testUrl);
      
      const response = await fetch(testUrl, this.getFetchOptions('GET', token));

      console.log('Response status:', response.status);
      console.log('Response headers:', Object.fromEntries(response.headers.entries()));

      if (response.ok) {
        const data = await response.json();
        console.log('Response data:', data);
        return {
          success: true,
          data: {
            message: 'Firestore connection successful',
            projectId: this.projectId,
            documentsCount: data.documents?.length || 0,
            responseStatus: response.status
          }
        };
      } else {
        const errorText = await response.text();
        console.error('Response error:', errorText);
        return {
          success: false,
          error: `Firestore connection failed: ${response.status} - ${errorText}`
        };
      }
    } catch (error) {
      console.error('Connection test error:', error);
      return {
        success: false,
        error: `Connection test failed: ${error instanceof Error ? error.message : 'Unknown error'}`
      };
    }
  }

  /**
   * Add a new car to Firestore
   */
  async addCar(car: Omit<Car, 'id'>): Promise<FirestoreResult> {
    try {
      const token = await this.getCurrentAccessToken();
      
      // Generate a unique document ID
      const carId = `car_${Date.now()}_${Math.random().toString(36).substring(2, 15)}`;
      
      // Prepare car data for Firestore format
      const firestoreDoc = this.convertToFirestoreFormat({
        ...car,
        id: carId,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
      });

      const response = await fetch(`${this.baseUrl}/cars/${carId}`, 
        this.getFetchOptions('PATCH', token, { fields: firestoreDoc })
      );

      if (response.ok) {
        const data = await response.json();
        return {
          success: true,
          data: {
            id: carId,
            car: this.convertFromFirestoreFormat(data.fields)
          }
        };
      } else {
        const errorData = await response.text();
        return {
          success: false,
          error: `Failed to add car: ${response.status} - ${errorData}`
        };
      }
    } catch (error) {
      return {
        success: false,
        error: `Add car failed: ${error instanceof Error ? error.message : 'Unknown error'}`
      };
    }
  }

  /**
   * Get all cars from Firestore
   */
  async getAllCars(): Promise<FirestoreResult> {
    try {
      const token = await this.getCurrentAccessToken();
      
      const response = await fetch(`${this.baseUrl}/cars`, this.getFetchOptions('GET', token));

      if (response.ok) {
        const data = await response.json();
        const cars: CarWithId[] = [];
        
        console.log('🔍 Raw Firestore response:', data);
        
        if (data.documents) {
          for (const doc of data.documents) {
            const carId = doc.name.split('/').pop();
            console.log(`🚗 Processing car ${carId}:`, doc.fields);
            const carData = this.convertFromFirestoreFormat(doc.fields);
            console.log(`🔄 Converted car ${carId}:`, carData);
            cars.push({
              ...carData,
              id: carId
            });
          }
        }

        console.log('📋 Final cars array:', cars);
        return {
          success: true,
          data: cars
        };
      } else {
        const errorData = await response.text();
        let errorMessage = `Failed to get cars: ${response.status} - ${errorData}`;
        
        // If token expired, mark it and provide helpful message
        if (response.status === 401) {
          tokenManager.markTokenExpired();
          errorMessage = 'Token de acceso expirado. Por favor ejecuta "npm run renew-token" y recarga la página.';
        } else {
          // Try to parse error for better handling
          try {
            const parsedError = JSON.parse(errorData);
            errorMessage = this.handleTokenExpiry(parsedError);
          } catch {
            // Use default error message if parsing fails
          }
        }
        
        return {
          success: false,
          error: errorMessage
        };
      }
    } catch (error) {
      return {
        success: false,
        error: `Get cars failed: ${error instanceof Error ? error.message : 'Unknown error'}`
      };
    }
  }

  /**
   * Get a specific car by ID
   */
  async getCarById(carId: string): Promise<FirestoreResult> {
    try {
      const token = await this.getCurrentAccessToken();
      
      const response = await fetch(`${this.baseUrl}/cars/${carId}`, this.getFetchOptions('GET', token));

      if (response.ok) {
        const data = await response.json();
        const carData = this.convertFromFirestoreFormat(data.fields);
        
        return {
          success: true,
          data: {
            ...carData,
            id: carId
          }
        };
      } else if (response.status === 404) {
        return {
          success: false,
          error: 'Car not found'
        };
      } else {
        const errorData = await response.text();
        return {
          success: false,
          error: `Failed to get car: ${response.status} - ${errorData}`
        };
      }
    } catch (error) {
      return {
        success: false,
        error: `Get car failed: ${error instanceof Error ? error.message : 'Unknown error'}`
      };
    }
  }

  /**
   * Update a car in Firestore
   */
  async updateCar(carId: string, updates: Partial<Car>): Promise<FirestoreResult> {
    try {
      const token = await this.getCurrentAccessToken();
      
      console.log('🔄 Starting updateCar for:', carId, 'with updates:', updates);
      
      // First, get the existing car data
      const existingCarResult = await this.getCarById(carId);
      if (!existingCarResult.success) {
        return {
          success: false,
          error: `Failed to get existing car data: ${existingCarResult.error}`
        };
      }
      
      const existingCar = existingCarResult.data;
      console.log('📋 Existing car data:', existingCar);
      
      // Merge existing data with updates
      const mergedData = {
        ...existingCar,
        ...updates,
        updatedAt: new Date().toISOString()
      };
      
      console.log('🔗 Merged data:', mergedData);

      const firestoreDoc = this.convertToFirestoreFormat(mergedData);
      console.log('📤 Firestore format:', firestoreDoc);

      const response = await fetch(`${this.baseUrl}/cars/${carId}`, 
        this.getFetchOptions('PUT', token, { fields: firestoreDoc })
      );

      if (response.ok) {
        const data = await response.json();
        console.log('✅ Update response:', data);
        return {
          success: true,
          data: {
            id: carId,
            car: this.convertFromFirestoreFormat(data.fields)
          }
        };
      } else {
        const errorData = await response.text();
        console.error('❌ Update failed:', response.status, errorData);
        return {
          success: false,
          error: `Failed to update car: ${response.status} - ${errorData}`
        };
      }
    } catch (error) {
      console.error('💥 Update error:', error);
      return {
        success: false,
        error: `Update car failed: ${error instanceof Error ? error.message : 'Unknown error'}`
      };
    }
  }

  /**
   * Delete a car from Firestore
   */
  async deleteCar(carId: string): Promise<FirestoreResult> {
    try {
      const token = await this.getCurrentAccessToken();
      
      const response = await fetch(`${this.baseUrl}/cars/${carId}`, this.getFetchOptions('DELETE', token));

      if (response.ok) {
        return {
          success: true,
          data: { id: carId, deleted: true }
        };
      } else {
        const errorData = await response.text();
        return {
          success: false,
          error: `Failed to delete car: ${response.status} - ${errorData}`
        };
      }
    } catch (error) {
      return {
        success: false,
        error: `Delete car failed: ${error instanceof Error ? error.message : 'Unknown error'}`
      };
    }
  }

  /**
   * Search cars by criteria
   */
  async searchCars(criteria: {
    make?: string;
    model?: string;
    minPrice?: number;
    maxPrice?: number;
    year?: number;
    fuelType?: string;
    transmission?: string;
    isAvailable?: boolean;
  }): Promise<FirestoreResult> {
    try {
      // For now, get all cars and filter client-side
      // In production, you would use Firestore queries
      const allCarsResult = await this.getAllCars();
      
      if (!allCarsResult.success) {
        return allCarsResult;
      }

      let filteredCars = allCarsResult.data as CarWithId[];

      // Apply filters
      if (criteria.make) {
        filteredCars = filteredCars.filter(car => 
          car.make.toLowerCase().includes(criteria.make!.toLowerCase())
        );
      }

      if (criteria.model) {
        filteredCars = filteredCars.filter(car => 
          car.model.toLowerCase().includes(criteria.model!.toLowerCase())
        );
      }

      if (criteria.minPrice !== undefined) {
        filteredCars = filteredCars.filter(car => car.price >= criteria.minPrice!);
      }

      if (criteria.maxPrice !== undefined) {
        filteredCars = filteredCars.filter(car => car.price <= criteria.maxPrice!);
      }

      if (criteria.year) {
        filteredCars = filteredCars.filter(car => car.year === criteria.year);
      }

      if (criteria.fuelType) {
        filteredCars = filteredCars.filter(car => car.fuelType === criteria.fuelType);
      }

      if (criteria.transmission) {
        filteredCars = filteredCars.filter(car => car.transmission === criteria.transmission);
      }

      if (criteria.isAvailable !== undefined) {
        filteredCars = filteredCars.filter(car => car.isAvailable === criteria.isAvailable);
      }

      return {
        success: true,
        data: filteredCars
      };
    } catch (error) {
      return {
        success: false,
        error: `Search failed: ${error instanceof Error ? error.message : 'Unknown error'}`
      };
    }
  }

  /**
   * Convert JavaScript object to Firestore format
   */
  private convertToFirestoreFormat(obj: any): any {
    const result: any = {};
    
    for (const [key, value] of Object.entries(obj)) {
      if (value === null || value === undefined) {
        result[key] = { nullValue: null };
      } else if (typeof value === 'string') {
        result[key] = { stringValue: value };
      } else if (typeof value === 'number') {
        result[key] = Number.isInteger(value) ? { integerValue: value } : { doubleValue: value };
      } else if (typeof value === 'boolean') {
        result[key] = { booleanValue: value };
      } else if (Array.isArray(value)) {
        result[key] = {
          arrayValue: {
            values: value.map(item => 
              typeof item === 'string' ? { stringValue: item } : { stringValue: String(item) }
            )
          }
        };
      } else if (value instanceof Date) {
        result[key] = { timestampValue: value.toISOString() };
      } else {
        result[key] = { stringValue: String(value) };
      }
    }
    
    return result;
  }

  /**
   * Convert Firestore format to JavaScript object
   */
  private convertFromFirestoreFormat(fields: any): any {
    const result: any = {};
    
    console.log('🔄 Converting from Firestore format:', fields);
    
    for (const [key, value] of Object.entries(fields)) {
      const fieldValue = value as any;
      
      if (fieldValue.stringValue !== undefined) {
        result[key] = fieldValue.stringValue;
      } else if (fieldValue.integerValue !== undefined) {
        result[key] = parseInt(fieldValue.integerValue);
      } else if (fieldValue.doubleValue !== undefined) {
        result[key] = parseFloat(fieldValue.doubleValue);
      } else if (fieldValue.booleanValue !== undefined) {
        result[key] = fieldValue.booleanValue;
      } else if (fieldValue.arrayValue !== undefined) {
        result[key] = fieldValue.arrayValue.values?.map((item: any) => 
          item.stringValue || item.integerValue || item.doubleValue || item.booleanValue
        ) || [];
      } else if (fieldValue.timestampValue !== undefined) {
        result[key] = new Date(fieldValue.timestampValue);
      } else if (fieldValue.nullValue !== undefined) {
        result[key] = null;
      } else {
        console.warn(`⚠️ Unknown field type for ${key}:`, fieldValue);
        result[key] = fieldValue;
      }
    }
    
    console.log('✅ Converted result:', result);
    
    // Add default saleStatus if not present (for backward compatibility)
    if (!result.saleStatus) {
      result.saleStatus = 'available';
      console.log('🔧 Added default saleStatus: available');
    }
    
    return result;
  }

  /**
   * Get configuration info
   */
  getConfigInfo() {
    return {
      projectId: this.projectId,
      hasAccessToken: !!this.accessToken,
      baseUrl: this.baseUrl,
      isConfigured: !!this.projectId && !!this.accessToken
    };
  }
}

// Export singleton instance
export const firestoreService = new GoogleCloudFirestoreService();
export default firestoreService;