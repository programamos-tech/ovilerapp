SET
-- ============================================
-- ESQUEMA DE BASE DE DATOS
-- ============================================

ERROR:  column "schemaname" does not exist
LINE 1: SELECT 'CREATE TABLE IF NOT EXISTS ' || schemaname || '.' ||...
                                                ^

-- ============================================
-- DATOS
-- ============================================

                  List of relations
 Schema |          Name           | Type  |  Owner   
--------+-------------------------+-------+----------
 public | categories              | table | postgres
 public | clients                 | table | postgres
 public | company_config          | table | postgres
 public | credits                 | table | postgres
 public | logs                    | table | postgres
 public | payment_records         | table | postgres
 public | payments                | table | postgres
 public | products                | table | postgres
 public | roles                   | table | postgres
 public | sale_items              | table | postgres
 public | sale_payments           | table | postgres
 public | sales                   | table | postgres
 public | users                   | table | postgres
 public | warranties              | table | postgres
 public | warranty_products       | table | postgres
 public | warranty_status_history | table | postgres
(16 rows)

SET
