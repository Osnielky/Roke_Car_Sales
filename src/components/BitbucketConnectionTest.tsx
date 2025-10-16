import { useState } from 'react';
import { TestTube, CheckCircle, XCircle, AlertCircle, RefreshCw } from 'lucide-react';
import { bitbucketImageService } from '../utils/bitbucketImageService';

const BitbucketConnectionTest = () => {
  const [isTestingConnection, setIsTestingConnection] = useState(false);
  const [isTestingUpload, setIsTestingUpload] = useState(false);
  const [connectionResult, setConnectionResult] = useState<any>(null);
  const [uploadResult, setUploadResult] = useState<any>(null);

  const configInfo = bitbucketImageService.getConfigInfo();

  const testConnection = async () => {
    setIsTestingConnection(true);
    setConnectionResult(null);
    
    try {
      const result = await bitbucketImageService.testConnection();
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
      const result = await bitbucketImageService.testUpload();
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

  return (
    <div className="max-w-4xl mx-auto p-6 space-y-6">
      <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
        <div className="flex items-center space-x-3 mb-6">
          <TestTube className="h-6 w-6 text-primary-600" />
          <h2 className="text-xl font-semibold text-gray-900">
            Bitbucket Connection Test
          </h2>
        </div>

        {/* Configuration Info */}
        <div className="mb-6">
          <h3 className="text-lg font-medium text-gray-900 mb-3">Current Configuration</h3>
          <div className="bg-gray-50 rounded-lg p-4 space-y-2">
            <div className="flex justify-between">
              <span className="text-sm font-medium text-gray-600">Workspace:</span>
              <span className="text-sm text-gray-900">{configInfo.workspace}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-sm font-medium text-gray-600">Bucket Name:</span>
              <span className="text-sm text-gray-900">{configInfo.bucketName}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-sm font-medium text-gray-600">Base URL:</span>
              <span className="text-sm text-gray-900">{configInfo.baseUrl}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-sm font-medium text-gray-600">Access Token:</span>
              <div className="flex items-center space-x-2">
                <StatusIcon success={configInfo.hasToken} />
                <span className="text-sm text-gray-900">
                  {configInfo.hasToken ? 'Configured' : 'Not configured'}
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Connection Test */}
        <div className="mb-6">
          <div className="flex items-center justify-between mb-3">
            <h3 className="text-lg font-medium text-gray-900">Repository Connection</h3>
            <button
              onClick={testConnection}
              disabled={isTestingConnection}
              className="btn-primary flex items-center space-x-2"
            >
              {isTestingConnection ? (
                <RefreshCw className="h-4 w-4 animate-spin" />
              ) : (
                <TestTube className="h-4 w-4" />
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
                  
                  {connectionResult.details && connectionResult.success && (
                    <div className="mt-2 text-sm text-green-700">
                      <p><strong>Repository:</strong> {connectionResult.details.fullName}</p>
                      <p><strong>Private:</strong> {connectionResult.details.isPrivate ? 'Yes' : 'No'}</p>
                      <p><strong>Size:</strong> {connectionResult.details.size} bytes</p>
                    </div>
                  )}
                  
                  {connectionResult.details && !connectionResult.success && (
                    <pre className="mt-2 text-xs text-red-700 bg-red-100 p-2 rounded overflow-x-auto">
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
              className="btn-secondary flex items-center space-x-2"
            >
              {isTestingUpload ? (
                <RefreshCw className="h-4 w-4 animate-spin" />
              ) : (
                <TestTube className="h-4 w-4" />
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
                  
                  {uploadResult.url && (
                    <div className="mt-2">
                      <p className="text-sm text-green-700">
                        <strong>Test file URL:</strong>
                      </p>
                      <a 
                        href={uploadResult.url} 
                        target="_blank" 
                        rel="noopener noreferrer"
                        className="text-sm text-blue-600 hover:text-blue-800 break-all"
                      >
                        {uploadResult.url}
                      </a>
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Setup Instructions */}
        {!configInfo.hasToken && (
          <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4">
            <div className="flex items-start space-x-3">
              <AlertCircle className="h-5 w-5 text-yellow-600 flex-shrink-0 mt-0.5" />
              <div>
                <h4 className="font-medium text-yellow-800 mb-2">Setup Required</h4>
                <div className="text-sm text-yellow-700 space-y-2">
                  <p>To test the connection, you need to configure your Bitbucket credentials:</p>
                  <ol className="list-decimal list-inside space-y-1 ml-3">
                    <li>Create a repository in Bitbucket for storing images</li>
                    <li>Go to Bitbucket Settings → App passwords</li>
                    <li>Create a new app password with "Repositories: Write" permission</li>
                    <li>Create a <code className="bg-yellow-100 px-1 rounded">.env.local</code> file with:</li>
                  </ol>
                  <pre className="bg-yellow-100 p-2 rounded text-xs mt-2">
{`VITE_BITBUCKET_TOKEN=your_app_password_here
VITE_BITBUCKET_BUCKET=${configInfo.bucketName}
VITE_BITBUCKET_WORKSPACE=${configInfo.workspace}`}
                  </pre>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default BitbucketConnectionTest;