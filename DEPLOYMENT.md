# Roke Car Sales - Cloud Run Deployment

This guide will help you deploy the Roke Car Sales application to Google Cloud Run with continuous deployment.

## Prerequisites

1. **Google Cloud Project**: Create a new GCP project or use existing one
2. **Enable APIs**: 
   ```bash
   gcloud services enable run.googleapis.com
   gcloud services enable cloudbuild.googleapis.com
   gcloud services enable containerregistry.googleapis.com
   ```
3. **Install Google Cloud SDK**: [Download here](https://cloud.google.com/sdk/docs/install)
4. **Authenticate**: `gcloud auth login`

## Setup Instructions

### 1. Configure Project Settings

Update the following files with your project details:

**`.github/workflows/deploy.yml`**:
- Set `PROJECT_ID` in secrets
- Adjust `REGION` if needed

**`deploy.sh`**:
- Replace `your-gcp-project-id` with your actual project ID

**`service.yaml`**:
- Replace `PROJECT_ID` with your actual project ID

### 2. Set up GitHub Secrets

In your GitHub repository, go to Settings > Secrets and add:

- `GCP_PROJECT_ID`: Your Google Cloud Project ID
- `GCP_SA_KEY`: Service account key JSON (see below)

### 3. Create Service Account

```bash
# Create service account
gcloud iam service-accounts create github-actions \
    --display-name="GitHub Actions"

# Grant necessary permissions
gcloud projects add-iam-policy-binding PROJECT_ID \
    --member="serviceAccount:github-actions@PROJECT_ID.iam.gserviceaccount.com" \
    --role="roles/run.admin"

gcloud projects add-iam-policy-binding PROJECT_ID \
    --member="serviceAccount:github-actions@PROJECT_ID.iam.gserviceaccount.com" \
    --role="roles/storage.admin"

gcloud projects add-iam-policy-binding PROJECT_ID \
    --member="serviceAccount:github-actions@PROJECT_ID.iam.gserviceaccount.com" \
    --role="roles/cloudbuild.builds.editor"

# Create and download key
gcloud iam service-accounts keys create key.json \
    --iam-account=github-actions@PROJECT_ID.iam.gserviceaccount.com
```

Copy the contents of `key.json` and add it as `GCP_SA_KEY` secret in GitHub.

## Deployment Methods

### Method 1: Automatic Deployment (Recommended)

Push to the `main` branch to trigger automatic deployment via GitHub Actions.

### Method 2: Manual Deployment

```bash
# Make the script executable
chmod +x deploy.sh

# Run deployment
./deploy.sh
```

### Method 3: Using gcloud CLI

```bash
# Build and deploy in one command
gcloud run deploy roke-car-sales \
  --source . \
  --platform managed \
  --region us-central1 \
  --allow-unauthenticated
```

## Architecture

- **Frontend**: React + TypeScript + Tailwind CSS
- **Backend**: Node.js proxy server (runs separately)
- **Database**: Google Firestore
- **Hosting**: Google Cloud Run
- **CI/CD**: GitHub Actions

## Configuration

### Environment Variables

The application supports these environment variables:

- `NODE_ENV`: Set to `production` for production builds
- `VITE_API_URL`: Backend API URL (if different from default)

### Resource Limits

Current Cloud Run configuration:
- **Memory**: 512Mi
- **CPU**: 1 vCPU
- **Max Instances**: 10
- **Timeout**: 300 seconds

## Monitoring

After deployment, monitor your application:

```bash
# View logs
gcloud logs tail --service=roke-car-sales

# View service details
gcloud run services describe roke-car-sales --region us-central1
```

## Custom Domain (Optional)

To use a custom domain:

```bash
gcloud run domain-mappings create \
  --service roke-car-sales \
  --domain your-domain.com \
  --region us-central1
```

## Troubleshooting

### Common Issues

1. **Build Failures**: Check that all dependencies are in package.json
2. **Memory Issues**: Increase memory limit in service.yaml
3. **Authentication**: Verify service account permissions

### Logs

```bash
# Real-time logs
gcloud logs tail --service=roke-car-sales

# Filtered logs
gcloud logs read --service=roke-car-sales --limit=50
```

## Security

- Service runs with minimal permissions
- NGINX security headers enabled
- HTTPS enforced by Cloud Run
- No sensitive data in Docker image

## Cost Optimization

- Auto-scaling from 0 instances
- Pay-per-request pricing
- Optimized Docker image size
- Static asset caching

## Support

For deployment issues:
1. Check GitHub Actions logs
2. Review Cloud Run logs
3. Verify service account permissions
4. Test local Docker build