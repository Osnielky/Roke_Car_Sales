import { useState } from 'react';
import { Cloud, CheckCircle, XCircle, AlertCircle, RefreshCw, Database } from 'lucide-react';
import { cloudStorageService } from '../utils/cloudStorageService';

const CloudStorageConnectionTest = () => {
  const [isTestingConnection, setIsTestingConnection] = useState(false);
  const [isTestingUpload, setIsTestingUpload] = useState(false);
  const [connectionResult, setConnectionResult] = useState<any>(null);
  const [uploadResult, setUploadResult] = useState<any>(null);

  const configInfo = cloudStorageService.getConfigInfo();

  const testConnection = async () => {
    setIsTestingConnection(true);
    setConnectionResult(null);
    
    try {
      const result = await cloudStorageService.testConnection();
      setConnectionResult(result);
    } catch (error) {
      setConnectionResult({
        success: false,
        message: 'Test failed with error',
        details: error
      });
    } finally {
      setIsTestingConnection(false);
    }
  };

  const testUpload = async () => {
    setIsTestingUpload(true);
    setUploadResult(null);
    
    try {
      const result = await cloudStorageService.testUpload();
      setUploadResult(result);
    } catch (error) {
      setUploadResult({
        success: false,
        message: 'Upload test failed with error',
        details: error
      });
    } finally {
      setIsTestingUpload(false);
    }
  };

  const StatusIcon = ({ success }: { success?: boolean }) => {
    if (success === undefined) return <AlertCircle className="h-5 w-5 text-gray-400" />;
    return success ? 
      <CheckCircle className="h-5 w-5 text-green-600" /> : 
      <XCircle className="h-5 w-5 text-red-600" />;
  };

  const getProviderName = (provider: string) => {
    switch (provider.toLowerCase()) {
      case 'aws': return 'Amazon S3';
      case 'gcp': return 'Google Cloud Storage';
      case 'azure': return 'Azure Blob Storage';
      case 's3-compatible': return 'S3-Compatible Storage';
      default: return 'Generic Cloud Storage';
    }
  };

  return (
    <div className="max-w-4xl mx-auto p-6 space-y-6">
      <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
        <div className="flex items-center space-x-3 mb-6">
          <Cloud className="h-6 w-6 text-primary-600" />
          <h2 className="text-xl font-semibold text-gray-900">
            Cloud Storage Connection Test
          </h2>
        </div>

        {/* Configuration Info */}
        <div className="mb-6">
          <h3 className="text-lg font-medium text-gray-900 mb-3">Current Configuration</h3>
          <div className="bg-gray-50 rounded-lg p-4 space-y-2">
            <div className="flex justify-between">
              <span className="text-sm font-medium text-gray-600">Provider:</span>
              <span className="text-sm text-gray-900 flex items-center">
                <Database className="h-4 w-4 mr-1" />
                {getProviderName(configInfo.provider)}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-sm font-medium text-gray-600">Bucket Name:</span>
              <span className="text-sm text-gray-900">{configInfo.bucketName}</span>
            </div>
            {configInfo.region && (
              <div className="flex justify-between">
                <span className="text-sm font-medium text-gray-600">Region:</span>
                <span className="text-sm text-gray-900">{configInfo.region}</span>
              </div>
            )}
            {configInfo.endpoint && (
              <div className="flex justify-between">
                <span className="text-sm font-medium text-gray-600">Endpoint:</span>
                <span className="text-sm text-gray-900 break-all">{configInfo.endpoint}</span>
              </div>
            )}
            <div className="flex justify-between">
              <span className="text-sm font-medium text-gray-600">Access Key:</span>
              <div className="flex items-center space-x-2">
                <StatusIcon success={configInfo.hasAccessKey} />
                <span className="text-sm text-gray-900">
                  {configInfo.hasAccessKey ? 'Configured' : 'Not configured'}
                </span>
              </div>
            </div>
            <div className="flex justify-between">
              <span className="text-sm font-medium text-gray-600">Secret Key:</span>
              <div className="flex items-center space-x-2">
                <StatusIcon success={configInfo.hasSecretKey} />
                <span className="text-sm text-gray-900">
                  {configInfo.hasSecretKey ? 'Configured' : 'Not configured'}
                </span>
              </div>
            </div>
            <div className="flex justify-between">
              <span className="text-sm font-medium text-gray-600">Overall Status:</span>
              <div className="flex items-center space-x-2">
                <StatusIcon success={configInfo.isConfigured} />
                <span className="text-sm text-gray-900">
                  {configInfo.isConfigured ? 'Ready' : 'Needs configuration'}
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Connection Test */}
        <div className="mb-6">
          <div className="flex items-center justify-between mb-3">
            <h3 className="text-lg font-medium text-gray-900">Bucket Connection</h3>
            <button
              onClick={testConnection}
              disabled={isTestingConnection || !configInfo.isConfigured}
              className="btn-primary flex items-center space-x-2 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {isTestingConnection ? (
                <RefreshCw className="h-4 w-4 animate-spin" />
              ) : (
                <Cloud className="h-4 w-4" />
              )}
              <span>
                {isTestingConnection ? 'Testing...' : 'Test Connection'}
              </span>
            </button>
          </div>

          {connectionResult && (
            <div className={`p-4 rounded-lg border ${
              connectionResult.success 
                ? 'bg-green-50 border-green-200' 
                : 'bg-red-50 border-red-200'
            }`}>
              <div className="flex items-start space-x-3">
                <StatusIcon success={connectionResult.success} />
                <div className="flex-1">
                  <p className={`font-medium ${
                    connectionResult.success ? 'text-green-800' : 'text-red-800'
                  }`}>
                    {connectionResult.message}
                  </p>
                  
                  {connectionResult.details && (
                    <pre className={`mt-2 text-xs p-2 rounded overflow-x-auto ${
                      connectionResult.success 
                        ? 'text-green-700 bg-green-100' 
                        : 'text-red-700 bg-red-100'
                    }`}>
                      {typeof connectionResult.details === 'string' 
                        ? connectionResult.details 
                        : JSON.stringify(connectionResult.details, null, 2)
                      }
                    </pre>
                  )}
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Upload Test */}
        <div className="mb-6">
          <div className="flex items-center justify-between mb-3">
            <h3 className="text-lg font-medium text-gray-900">Upload Functionality</h3>
            <button
              onClick={testUpload}
              disabled={isTestingUpload || !connectionResult?.success}
              className="btn-secondary flex items-center space-x-2 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {isTestingUpload ? (
                <RefreshCw className="h-4 w-4 animate-spin" />
              ) : (
                <Cloud className="h-4 w-4" />
              )}
              <span>
                {isTestingUpload ? 'Testing Upload...' : 'Test Upload'}
              </span>
            </button>
          </div>

          {uploadResult && (
            <div className={`p-4 rounded-lg border ${
              uploadResult.success 
                ? 'bg-green-50 border-green-200' 
                : 'bg-red-50 border-red-200'
            }`}>
              <div className="flex items-start space-x-3">
                <StatusIcon success={uploadResult.success} />
                <div className="flex-1">
                  <p className={`font-medium ${
                    uploadResult.success ? 'text-green-800' : 'text-red-800'
                  }`}>
                    {uploadResult.message}
                  </p>
                  
                  {uploadResult.details?.url && (
                    <div className="mt-2">
                      <p className="text-sm text-green-700">
                        <strong>Test file URL:</strong>
                      </p>
                      <a 
                        href={uploadResult.details.url} 
                        target="_blank" 
                        rel="noopener noreferrer"
                        className="text-sm text-blue-600 hover:text-blue-800 break-all"
                      >
                        {uploadResult.details.url}
                      </a>
                    </div>
                  )}

                  {uploadResult.details && typeof uploadResult.details === 'string' && (
                    <pre className="mt-2 text-xs text-red-700 bg-red-100 p-2 rounded overflow-x-auto">
                      {uploadResult.details}
                    </pre>
                  )}
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Setup Instructions */}
        {!configInfo.isConfigured && (
          <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4">
            <div className="flex items-start space-x-3">
              <AlertCircle className="h-5 w-5 text-yellow-600 flex-shrink-0 mt-0.5" />
              <div>
                <h4 className="font-medium text-yellow-800 mb-2">Setup Required</h4>
                <div className="text-sm text-yellow-700 space-y-2">
                  <p>To test the connection, you need to configure your cloud storage credentials:</p>
                  
                  <div className="bg-yellow-100 p-3 rounded text-xs">
                    <p className="font-medium mb-2">Create a <code>.env.local</code> file with:</p>
                    <pre className="whitespace-pre-wrap">
{`# Choose your provider: aws, gcp, azure, s3-compatible, or generic
VITE_CLOUD_PROVIDER=${configInfo.provider}

# Your bucket/container name
VITE_CLOUD_BUCKET_NAME=${configInfo.bucketName}

# Region (for AWS/GCP)
VITE_CLOUD_REGION=us-east-1

# Endpoint URL (for S3-compatible or custom)
VITE_CLOUD_ENDPOINT=https://your-endpoint.com

# Access credentials
VITE_CLOUD_ACCESS_KEY=your_access_key_here
VITE_CLOUD_SECRET_KEY=your_secret_key_here`}
                    </pre>
                  </div>

                  <div className="mt-3">
                    <p className="font-medium mb-1">Provider-specific setup:</p>
                    <ul className="list-disc list-inside space-y-1 ml-3 text-xs">
                      <li><strong>AWS S3:</strong> Use IAM Access Key and Secret from AWS Console</li>
                      <li><strong>Google Cloud:</strong> Use Service Account JSON key or OAuth token</li>
                      <li><strong>Azure:</strong> Use Storage Account key from Azure Portal</li>
                      <li><strong>S3-Compatible:</strong> Use credentials from your provider (DigitalOcean, MinIO, etc.)</li>
                    </ul>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default CloudStorageConnectionTest;