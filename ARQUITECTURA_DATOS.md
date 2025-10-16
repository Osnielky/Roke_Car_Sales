# 🏗️ Arquitectura de Datos - Roke Car Sales

## 📊 **Flujo de Datos Completo**

### **1. Almacenamiento de Imágenes → Google Cloud Storage**
```
Usuario selecciona imágenes → ImageUpload Component → GCS Bucket → URLs públicas
```

**Detalles:**
- **Bucket**: `roke-car-images`
- **Estructura de archivos**: `cars/{timestamp}-{filename}`
- **Tipos permitidos**: JPEG, PNG, GIF, WebP (máx 10MB)
- **Resultado**: URLs públicas accesibles

### **2. Almacenamiento de Datos → Google Cloud Firestore**
```
AddCarForm → formData + URLs de imágenes → Firestore Collection 'cars'
```

**Estructura del documento:**
```typescript
{
  id: string,
  make: string,
  model: string,
  year: number,
  price: number,
  mileage: number,
  color: string,
  fuelType: 'Gasoline' | 'Diesel' | 'Electric' | 'Hybrid',
  transmission: 'Manual' | 'Automatic',
  condition: 'New' | 'Used' | 'Certified Pre-Owned',
  description: string,
  images: string[], // ← URLs de Google Cloud Storage
  features: string[],
  createdAt: Date,
  updatedAt: Date,
  isAvailable: boolean
}
```

## 🔄 **Flujo Paso a Paso**

### **Agregar Nuevo Auto:**

1. **Usuario** llena el formulario en `AddCarForm`
2. **Usuario** selecciona imágenes usando `ImageUpload`
3. **ImageUpload** component:
   - Valida archivos (tipo, tamaño)
   - Sube cada imagen a Google Cloud Storage
   - Obtiene URLs públicas
   - Llama `onImagesUploaded(urls[])`
4. **AddCarForm** recibe las URLs y las agrega a `formData.images`
5. **Usuario** hace submit del formulario
6. **handleSubmit** llama `addCar(formData)` 
7. **CarContext** llama `firestoreService.addCar()`
8. **Auto guardado** en Firestore con URLs de imágenes

### **Mostrar Autos:**

1. **CarContext** carga autos desde Firestore al iniciar app
2. **Cada auto** tiene array de URLs de imágenes en `images[]`
3. **Componentes** muestran imágenes directamente desde URLs de GCS

## 🔧 **Servicios Integrados**

### **Google Cloud Storage Service**
- **Propósito**: Almacenar archivos de imágenes
- **Autenticación**: Service Account Token
- **Operaciones**: Upload, Make Public, Get Public URL

### **Google Cloud Firestore Service**  
- **Propósito**: Base de datos de documentos JSON
- **Autenticación**: Service Account Token (mismo)
- **Operaciones**: CRUD completo para colección 'cars'

## 📡 **Estado Actual de Integración**

### ✅ **Implementado:**
- Service Account configurado con permisos para GCS + Firestore
- Base de datos Firestore creada y operacional
- ImageUpload component funcional con GCS
- AddCarForm integrado con ambos servicios
- CarContext cargando desde Firestore (no localStorage)

### 🎯 **Flujo Operacional:**
```
Imágenes → GCS Bucket → URLs públicas → Firestore documents → App UI
```

### 📊 **Resultado Final:**
- **Imágenes**: Almacenadas físicamente en Google Cloud Storage
- **Metadatos**: Guardados en Firestore con referencias a URLs de imágenes
- **Aplicación**: Carga datos de Firestore y muestra imágenes desde GCS
- **Persistencia**: 100% cloud-native, sin datos locales

## 🔒 **Configuración de Seguridad**

### **Firestore Rules:**
- Base de datos en modo nativo
- Configurada en "modo de prueba" (30 días)
- Acceso mediante Service Account Token

### **Google Cloud Storage:**
- Bucket con acceso público para lectura
- Escritura solo via Service Account
- URLs públicas para imágenes de autos
