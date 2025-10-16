#!/usr/bin/env node

// Auto Token Refresh con Hot Reload
const fs = require('fs');
const path = require('path');
const { exec } = require('child_process');

console.log('🔄 Iniciando renovación automática de token...');

async function renewTokenWithHotReload() {
  try {
    // 1. Generar nuevo token
    console.log('📝 Generando nuevo token...');
    await new Promise((resolve, reject) => {
      exec('node get-token.cjs', (error, stdout, stderr) => {
        if (error) {
          reject(error);
          return;
        }
        console.log(stdout);
        resolve();
      });
    });

    // 2. Crear un archivo temporal para forzar hot reload
    const tempFile = path.join(__dirname, 'src', '.token-refresh-trigger');
    const timestamp = new Date().toISOString();
    
    fs.writeFileSync(tempFile, `// Token refreshed at: ${timestamp}\nexport const tokenRefreshTime = "${timestamp}";`);
    
    console.log('✅ Token renovado y aplicado');
    console.log('🔥 Hot reload activado - el servidor se actualizará automáticamente');
    
    // 3. Limpiar archivo temporal después de un segundo
    setTimeout(() => {
      try {
        if (fs.existsSync(tempFile)) {
          fs.unlinkSync(tempFile);
        }
      } catch (e) {
        // Ignorar errores de limpieza
      }
    }, 2000);

  } catch (error) {
    console.error('❌ Error en renovación automática:', error.message);
    process.exit(1);
  }
}

renewTokenWithHotReload();