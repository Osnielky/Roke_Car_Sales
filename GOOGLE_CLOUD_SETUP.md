# Google Cloud Storage Setup Guide

Este proyecto está configurado específicamente para trabajar con **Google Cloud Storage** para el almacenamiento de imágenes de vehículos.

## 🔧 Configuración Rápida

### 1. Crear Proyecto en Google Cloud

1. Ve a [Google Cloud Console](https://console.cloud.google.com)
2. Crea un nuevo proyecto o selecciona uno existente
3. Habilita la **Cloud Storage API**

### 2. Crear Bucket de Storage

```bash
# Usando gcloud CLI
gcloud storage buckets create gs://car-images-tu-proyecto --location=us-central1

# O desde la consola web:
# Storage > Buckets > Create Bucket
```

### 3. Configurar Autenticación

#### Para Desarrollo (Local):

```bash
# Instalar Google Cloud SDK
# https://cloud.google.com/sdk/docs/install

# Autenticarse
gcloud auth login

# Obtener token de acceso
gcloud auth print-access-token
```

#### Para Producción:

1. Crear Service Account:
   ```bash
   gcloud iam service-accounts create car-sales-storage \
     --display-name="Car Sales Storage Service"
   ```

2. Asignar permisos:
   ```bash
   gcloud projects add-iam-policy-binding tu-proyecto-id \
     --member="serviceAccount:car-sales-storage@tu-proyecto-id.iam.gserviceaccount.com" \
     --role="roles/storage.admin"
   ```

3. Crear key JSON:
   ```bash
   gcloud iam service-accounts keys create key.json \
     --iam-account=car-sales-storage@tu-proyecto-id.iam.gserviceaccount.com
   ```

### 4. Configurar Variables de Entorno

Crea el archivo `.env.local`:

```bash
# Google Cloud Storage Configuration
VITE_GCS_PROJECT_ID=tu-proyecto-id
VITE_GCS_BUCKET_NAME=car-images-tu-proyecto
VITE_GCS_ACCESS_TOKEN=ya29.a0AfH6SMC... # Token obtenido con gcloud auth print-access-token
```

### 5. Configurar CORS (Opcional)

Para permitir uploads desde el navegador:

```json
[
  {
    "origin": ["http://localhost:3001", "https://tu-dominio.com"],
    "method": ["GET", "POST", "PUT", "DELETE"],
    "responseHeader": ["Content-Type"],
    "maxAgeSeconds": 3600
  }
]
```

Aplicar configuración CORS:
```bash
gcloud storage buckets update gs://car-images-tu-proyecto --cors-file=cors.json
```

## 🚀 Probar la Configuración

1. Ejecuta la aplicación:
   ```bash
   npm run dev
   ```

2. Ve al Admin Dashboard
3. Haz clic en "Test Google Cloud"
4. Ejecuta las pruebas de conexión y upload

## 📁 Estructura de Archivos

Los archivos se guardan con la siguiente estructura:
```
car-images/
├── 1634567890123-abc123def456.jpg
├── 1634567890124-def789ghi012.png
└── ...
```

Formato: `timestamp-randomstring.extension`

## 🔒 Consideraciones de Seguridad

### Desarrollo:
- ✅ Usar `gcloud auth print-access-token` para tokens temporales
- ✅ Tokens expiran automáticamente (1 hora)

### Producción:
- ⚠️ **NUNCA** exponer service account keys en código cliente
- ✅ Usar backend proxy para uploads
- ✅ Implementar signed URLs para uploads
- ✅ Configurar IAM policies restrictivas

## 🛠 Troubleshooting

### Error: "Invalid credentials"
```bash
# Renovar token
gcloud auth print-access-token
```

### Error: "Bucket not found"
```bash
# Verificar bucket existe
gcloud storage ls

# Verificar permisos
gcloud projects get-iam-policy tu-proyecto-id
```

### Error: "CORS policy"
```bash
# Verificar configuración CORS
gcloud storage buckets describe gs://car-images-tu-proyecto --format="value(cors)"
```

## 📚 Enlaces Útiles

- [Google Cloud Storage Documentation](https://cloud.google.com/storage/docs)
- [Authentication Guide](https://cloud.google.com/docs/authentication)
- [Storage Pricing](https://cloud.google.com/storage/pricing)
- [CORS Configuration](https://cloud.google.com/storage/docs/configuring-cors)

## 💰 Estimación de Costos

Para una aplicación de venta de autos con ~1000 imágenes:

- **Storage**: ~$0.02/mes (1GB)
- **Operations**: ~$0.01/mes (1000 requests)
- **Network**: Gratis (primer 1GB/mes)

**Total estimado**: ~$0.03/mes