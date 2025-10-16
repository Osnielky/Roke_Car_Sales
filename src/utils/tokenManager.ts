// Token Management Service
export class TokenManager {
  private static instance: TokenManager;
  private tokenExpirationTime: number = 0;
  private refreshPromise: Promise<string> | null = null;

  private constructor() {}

  static getInstance(): TokenManager {
    if (!TokenManager.instance) {
      TokenManager.instance = new TokenManager();
    }
    return TokenManager.instance;
  }

  /**
   * Check if the current token is likely expired
   */
  isTokenExpired(): boolean {
    // Consider token expired 5 minutes before actual expiry
    return Date.now() > this.tokenExpirationTime - 300000;
  }

  /**
   * Get a fresh token by running the token generation script
   */
  async refreshToken(): Promise<string> {
    // Prevent multiple simultaneous refresh attempts
    if (this.refreshPromise) {
      return this.refreshPromise;
    }

    this.refreshPromise = this.performTokenRefresh();
    
    try {
      const token = await this.refreshPromise;
      this.refreshPromise = null;
      return token;
    } catch (error) {
      this.refreshPromise = null;
      throw error;
    }
  }

  private async performTokenRefresh(): Promise<string> {
    try {
      console.log('🔄 Ejecutando renovación de token...');
      
      // In a real-world scenario, this would call a backend endpoint
      // For now, we'll show instructions to the user
      const instruction = `
⚠️ TOKEN EXPIRADO ⚠️

Para renovar el token, ejecuta en la terminal:
npm run renew-token

Luego recarga la página.
      `;
      
      console.warn(instruction);
      alert(instruction);
      
      // Return the current token from env as fallback
      const currentToken = import.meta.env.VITE_GCS_ACCESS_TOKEN;
      if (currentToken) {
        // Set expiration to 50 minutes from now
        this.tokenExpirationTime = Date.now() + 3000000;
        return currentToken;
      }
      
      throw new Error('No token available');
    } catch (error) {
      console.error('❌ Error en renovación de token:', error);
      throw error;
    }
  }

  /**
   * Get current token (refresh if needed)
   */
  async getCurrentToken(): Promise<string> {
    const currentToken = import.meta.env.VITE_GCS_ACCESS_TOKEN;
    
    if (!currentToken) {
      throw new Error('No access token configured');
    }

    // If we haven't set an expiration time, set it now
    if (this.tokenExpirationTime === 0) {
      this.tokenExpirationTime = Date.now() + 3000000; // 50 minutes
    }

    // If token is expired, try to refresh
    if (this.isTokenExpired()) {
      return await this.refreshToken();
    }

    return currentToken;
  }

  /**
   * Mark token as expired (call this when getting 401 errors)
   */
  markTokenExpired(): void {
    this.tokenExpirationTime = 0;
  }
}

export const tokenManager = TokenManager.getInstance();