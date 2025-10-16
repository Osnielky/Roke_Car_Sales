#!/usr/bin/env node

// Script para renovar token y reiniciar servidor
const { exec } = require('child_process');
const fs = require('fs');

async function renewTokenAndRestart() {
  console.log('🔄 Renovando token de acceso...');
  
  try {
    // Generar nuevo token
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
    
    console.log('✅ Token renovado exitosamente');
    console.log('💡 Recarga la página del navegador para usar el nuevo token');
    
  } catch (error) {
    console.error('❌ Error renovando token:', error.message);
    process.exit(1);
  }
}

// Ejecutar si se llama directamente
if (require.main === module) {
  renewTokenAndRestart();
}

module.exports = { renewTokenAndRestart };