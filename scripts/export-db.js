#!/usr/bin/env node

/**
 * Script para exportar la base de datos de zonat usando Supabase client
 */

const { createClient } = require('@supabase/supabase-js');
const fs = require('fs');
const path = require('path');

// Credenciales de zonat develop
const SUPABASE_URL = 'https://bbkihtgpuzyywhmkwtgc.supabase.co';
const SUPABASE_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImJia2lodGdwdXp5eXdobWt3dGdjIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc2MTMyODAzMiwiZXhwIjoyMDc2OTA0MDMyfQ.IVwGBykWyy2UH724J1TKUnaq47ccIXVUOoPxI2E-ghw';

// Crear cliente
const supabase = createClient(SUPABASE_URL, SUPABASE_KEY);

// Tablas en orden de dependencias
const tables = [
  'roles',
  'users',
  'categories',
  'clients',
  'products',
  'company_config',
  'sales',
  'sale_items',
  'sale_payments',
  'credits',
  'payment_records',
  'warranties',
  'warranty_products',
  'warranty_status_history',
  'payments',
  'logs'
];

function escapeSQL(value) {
  if (value === null || value === undefined) {
    return 'NULL';
  }
  if (typeof value === 'boolean') {
    return value ? 'TRUE' : 'FALSE';
  }
  if (typeof value === 'number') {
    return value.toString();
  }
  if (typeof value === 'object') {
    return `'${JSON.stringify(value).replace(/'/g, "''")}'`;
  }
  // String
  return `'${String(value).replace(/'/g, "''")}'`;
}

async function exportTable(tableName) {
  try {
    console.log(`📦 Exportando tabla: ${tableName}...`);
    
    const { data, error } = await supabase
      .from(tableName)
      .select('*');
    
    if (error) {
      console.error(`❌ Error en ${tableName}:`, error.message);
      return '';
    }
    
    if (!data || data.length === 0) {
      console.log(`   ℹ️  Tabla ${tableName} está vacía`);
      return `-- Tabla ${tableName} está vacía\n`;
    }
    
    let sql = `\n-- Datos de la tabla ${tableName} (${data.length} registros)\n`;
    sql += `INSERT INTO ${tableName} VALUES\n`;
    
    const values = data.map(row => {
      const rowValues = Object.values(row).map(escapeSQL);
      return `(${rowValues.join(', ')})`;
    });
    
    sql += values.join(',\n');
    sql += ';\n\n';
    
    console.log(`   ✅ Exportados ${data.length} registros`);
    return sql;
  } catch (error) {
    console.error(`❌ Error exportando ${tableName}:`, error.message);
    return `-- Error exportando ${tableName}: ${error.message}\n`;
  }
}

async function main() {
  const exportsDir = path.join(__dirname, '..', 'database', 'exports');
  if (!fs.existsSync(exportsDir)) {
    fs.mkdirSync(exportsDir, { recursive: true });
  }
  
  const timestamp = new Date().toISOString().replace(/[:.]/g, '-').slice(0, -5);
  const outputFile = path.join(exportsDir, `zonat-develop-${timestamp}.sql`);
  
  console.log('🚀 Exportando base de datos de zonat develop...');
  console.log(`   Output: ${outputFile}\n`);
  
  let sql = `-- Exportación de base de datos zonat develop\n`;
  sql += `-- Fecha: ${new Date().toISOString()}\n`;
  sql += `-- Proyecto: bbkihtgpuzyywhmkwtgc\n`;
  sql += `-- URL: ${SUPABASE_URL}\n\n`;
  sql += `-- Desactivar constraints temporalmente\n`;
  sql += `SET session_replication_role = replica;\n\n`;
  
  // Exportar cada tabla
  for (const table of tables) {
    const tableSQL = await exportTable(table);
    sql += tableSQL;
  }
  
  sql += `-- Reactivar constraints\n`;
  sql += `SET session_replication_role = DEFAULT;\n`;
  
  // Escribir archivo
  fs.writeFileSync(outputFile, sql, 'utf8');
  
  const stats = fs.statSync(outputFile);
  const sizeKB = (stats.size / 1024).toFixed(2);
  
  console.log(`\n✅ Exportación completada!`);
  console.log(`   Archivo: ${outputFile}`);
  console.log(`   Tamaño: ${sizeKB} KB`);
}

main().catch(console.error);


