#!/usr/bin/env python3
"""
Script para exportar la base de datos de zonat usando Supabase client
"""
import os
import sys
from supabase import create_client, Client
from datetime import datetime

# Credenciales de zonat develop
SUPABASE_URL = "https://bbkihtgpuzyywhmkwtgc.supabase.co"
SUPABASE_KEY = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImJia2lodGdwdXp5eXdobWt3dGdjIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc2MTMyODAzMiwiZXhwIjoyMDc2OTA0MDMyfQ.IVwGBykWyy2UH724J1TKUnaq47ccIXVUOoPxI2E-ghw"

def export_table_data(supabase: Client, table_name: str, output_file):
    """Exporta los datos de una tabla"""
    try:
        # Obtener todos los datos de la tabla
        response = supabase.table(table_name).select("*").execute()
        
        if response.data:
            output_file.write(f"\n-- Datos de la tabla {table_name}\n")
            output_file.write(f"INSERT INTO {table_name} VALUES\n")
            
            values = []
            for row in response.data:
                # Convertir valores a formato SQL
                row_values = []
                for key, value in row.items():
                    if value is None:
                        row_values.append("NULL")
                    elif isinstance(value, str):
                        # Escapar comillas simples
                        escaped = value.replace("'", "''")
                        row_values.append(f"'{escaped}'")
                    elif isinstance(value, bool):
                        row_values.append("TRUE" if value else "FALSE")
                    elif isinstance(value, (int, float)):
                        row_values.append(str(value))
                    else:
                        # Para JSON y otros tipos
                        import json
                        row_values.append(f"'{json.dumps(value).replace(chr(39), chr(39)+chr(39))}'")
                
                values.append(f"({', '.join(row_values)})")
            
            output_file.write(",\n".join(values))
            output_file.write(";\n\n")
            print(f"✅ Exportados {len(response.data)} registros de {table_name}")
        else:
            print(f"ℹ️  Tabla {table_name} está vacía")
    except Exception as e:
        print(f"❌ Error exportando {table_name}: {e}")

def main():
    # Crear directorio de exportaciones
    os.makedirs("database/exports", exist_ok=True)
    
    output_file = f"database/exports/zonat-develop-{datetime.now().strftime('%Y%m%d-%H%M%S')}.sql"
    
    print(f"🚀 Exportando base de datos de zonat...")
    print(f"   Output: {output_file}")
    
    # Crear cliente de Supabase
    supabase: Client = create_client(SUPABASE_URL, SUPABASE_KEY)
    
    # Lista de tablas a exportar (en orden de dependencias)
    tables = [
        "roles",
        "users", 
        "categories",
        "clients",
        "products",
        "company_config",
        "sales",
        "sale_items",
        "sale_payments",
        "credits",
        "payment_records",
        "warranties",
        "warranty_products",
        "warranty_status_history",
        "payments",
        "logs"
    ]
    
    with open(output_file, 'w', encoding='utf-8') as f:
        f.write(f"-- Exportación de base de datos zonat develop\n")
        f.write(f"-- Fecha: {datetime.now().strftime('%Y-%m-%d %H:%M:%S')}\n")
        f.write(f"-- Proyecto: bbkihtgpuzyywhmkwtgc\n\n")
        
        for table in tables:
            export_table_data(supabase, table, f)
    
    print(f"\n✅ Exportación completada!")
    print(f"   Archivo: {output_file}")
    print(f"   Tamaño: {os.path.getsize(output_file) / 1024:.2f} KB")

if __name__ == "__main__":
    main()


