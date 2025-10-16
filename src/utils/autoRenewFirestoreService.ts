// Auto-renewing Firestore Service
import { Car } from '../types';

export interface FirestoreResult {
  success: boolean;
  data?: any;
  error?: string;
}

export interface CarWithId extends Car {
  id: string;
}

interface TokenInfo {
  token: string;
  expiresAt: number;
}

class AutoRenewFirestoreService {
  private projectId: string;
  private baseUrl: string;
  private tokenInfo: TokenInfo | null = null;

  constructor() {
    this.projectId = 'precise-crowbar-474919-j5';
    this.baseUrl = `https://firestore.googleapis.com/v1/projects/${this.projectId}/databases/(default)/documents`;
  }

  /**
   * Get a fresh token by calling our token generation endpoint
   */
  private async refreshToken(): Promise<string> {
    try {
      console.log('🔄 Renovando token...');
      
      // Call a simple endpoint that generates a fresh token
      const response = await fetch('/api/refresh-token', {
        method: 'POST'
      });
      
      if (response.ok) {
        const data = await response.json();
        this.tokenInfo = {
          token: data.token,
          expiresAt: Date.now() + 3000000 // 50 minutes (to be safe)
        };
        console.log('✅ Token renovado exitosamente');
        return data.token;
      } else {
        throw new Error('Failed to refresh token');
      }
    } catch (error) {
      console.error('❌ Error renovando token:', error);
      // Fallback: try to get from environment
      const envToken = import.meta.env.VITE_GCS_ACCESS_TOKEN;
      if (envToken) {
        console.log('📝 Usando token del archivo de configuración');
        this.tokenInfo = {
          token: envToken,
          expiresAt: Date.now() + 3000000
        };
        return envToken;
      }
      throw error;
    }
  }

  /**
   * Get current valid access token (auto-renew if needed)
   */
  private async getCurrentAccessToken(): Promise<string> {
    // Check if we have a valid token
    if (this.tokenInfo && this.tokenInfo.expiresAt > Date.now()) {
      return this.tokenInfo.token;
    }
    
    // Token expired or not available, refresh it
    return await this.refreshToken();
  }

  /**
   * Make authenticated request with auto-retry on token expiry
   */
  private async makeRequest(url: string, options: RequestInit = {}): Promise<Response> {
    try {
      const token = await this.getCurrentAccessToken();
      
      const response = await fetch(url, {
        ...options,
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
          ...options.headers
        }
      });

      // If we get 401, try once more with fresh token
      if (response.status === 401) {
        console.log('🔄 Token expirado, renovando automáticamente...');
        const freshToken = await this.refreshToken();
        
        return await fetch(url, {
          ...options,
          headers: {
            'Authorization': `Bearer ${freshToken}`,
            'Content-Type': 'application/json',
            ...options.headers
          }
        });
      }
      
      return response;
    } catch (error) {
      console.error('Request failed:', error);
      throw error;
    }
  }

  /**
   * Test connection to Firestore
   */
  async testConnection(): Promise<FirestoreResult> {
    try {
      console.log('Testing Firestore connection...');
      
      const response = await this.makeRequest(`${this.baseUrl}/cars`);

      if (response.ok) {
        const data = await response.json();
        return {
          success: true,
          data: {
            message: 'Firestore connection successful',
            documentsCount: data.documents?.length || 0,
            responseStatus: response.status
          }
        };
      } else {
        const errorText = await response.text();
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
      const carId = Date.now().toString();
      const firestoreData = this.convertToFirestoreFormat(car);
      
      const response = await this.makeRequest(`${this.baseUrl}/cars/${carId}`, {
        method: 'PATCH',
        body: JSON.stringify({
          fields: firestoreData
        })
      });

      if (response.ok) {
        return {
          success: true,
          data: {
            id: carId,
            ...car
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
      const response = await this.makeRequest(`${this.baseUrl}/cars`);

      if (response.ok) {
        const data = await response.json();
        const cars: CarWithId[] = [];
        
        if (data.documents) {
          for (const doc of data.documents) {
            const carId = doc.name.split('/').pop();
            const carData = this.convertFromFirestoreFormat(doc.fields);
            cars.push({
              ...carData,
              id: carId
            });
          }
        }

        return {
          success: true,
          data: cars
        };
      } else {
        const errorData = await response.text();
        return {
          success: false,
          error: `Failed to get cars: ${response.status} - ${errorData}`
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
   * Update a car in Firestore
   */
  async updateCar(carId: string, updates: Partial<Car>): Promise<FirestoreResult> {
    try {
      const firestoreData = this.convertToFirestoreFormat(updates);
      
      const response = await this.makeRequest(`${this.baseUrl}/cars/${carId}`, {
        method: 'PATCH',
        body: JSON.stringify({
          fields: firestoreData
        })
      });

      if (response.ok) {
        return {
          success: true,
          data: { id: carId, ...updates }
        };
      } else {
        const errorData = await response.text();
        return {
          success: false,
          error: `Failed to update car: ${response.status} - ${errorData}`
        };
      }
    } catch (error) {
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
      const response = await this.makeRequest(`${this.baseUrl}/cars/${carId}`, {
        method: 'DELETE'
      });

      if (response.ok) {
        return {
          success: true,
          data: { id: carId }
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
        result[key] = fieldValue;
      }
    }
    
    return result;
  }
}

// Export singleton instance
export const autoRenewFirestoreService = new AutoRenewFirestoreService();
export default autoRenewFirestoreService;