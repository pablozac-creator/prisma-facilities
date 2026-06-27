-- SEED DEMO MSU AGRO — SQL plano sin bloques DO

insert into ordenes_trabajo (instalacion_id, sector_id, tipo, numero, titulo, descripcion, prioridad, estado, solicitado_por, asignado_a, fecha_inicio, fecha_cierre)
select
  '00000000-0000-0000-0000-000000000001',
  s.id,
  'OT', 1,
  'Mantenimiento preventivo linea de procesado',
  'Lubricacion y revision de rodamientos de transportadoras',
  'alta', 'en_progreso',
  '8a3af3e9-81df-4df1-8314-5b4e56c00502',
  'eec975f3-d9b5-49fc-859b-064fdb553c20',
  now() - interval '2 days', null
from sectores s where s.nombre = 'Linea Principal' and s.instalacion_id = '00000000-0000-0000-0000-000000000001';

insert into ordenes_trabajo (instalacion_id, sector_id, tipo, numero, titulo, descripcion, prioridad, estado, solicitado_por, asignado_a, fecha_inicio)
select
  '00000000-0000-0000-0000-000000000001', s.id,
  'OT', 2, 'Revision sistema de vapor blancheador',
  'Verificar presion y estado de valvulas de vapor',
  'media', 'asignada',
  '8a3af3e9-81df-4df1-8314-5b4e56c00502',
  'eec975f3-d9b5-49fc-859b-064fdb553c20', null
from sectores s where s.nombre = 'Blancheado' and s.instalacion_id = '00000000-0000-0000-0000-000000000001';

insert into ordenes_trabajo (instalacion_id, sector_id, tipo, numero, titulo, descripcion, prioridad, estado, solicitado_por)
select
  '00000000-0000-0000-0000-000000000001', s.id,
  'OT', 3, 'Cambio de filtros DMP',
  'Reemplazo de filtros de aire en sala DMP segun plan anual',
  'baja', 'pendiente',
  '8a3af3e9-81df-4df1-8314-5b4e56c00502'
from sectores s where s.nombre = 'DMP' and s.instalacion_id = '00000000-0000-0000-0000-000000000001';

insert into ordenes_trabajo (instalacion_id, sector_id, tipo, numero, titulo, descripcion, prioridad, estado, solicitado_por, asignado_a, fecha_inicio)
select
  '00000000-0000-0000-0000-000000000001', s.id,
  'OT', 4, 'Falla en quemador secadero 01',
  'Quemador no enciende. Revision urgente requerida.',
  'urgente', 'en_progreso',
  '8a3af3e9-81df-4df1-8314-5b4e56c00502',
  'eec975f3-d9b5-49fc-859b-064fdb553c20',
  now() - interval '1 day'
from sectores s where s.nombre = 'Secado 01' and s.instalacion_id = '00000000-0000-0000-0000-000000000001';

insert into ordenes_trabajo (instalacion_id, sector_id, tipo, numero, titulo, descripcion, prioridad, estado, solicitado_por, asignado_a, fecha_inicio, fecha_cierre)
select
  '00000000-0000-0000-0000-000000000001', s.id,
  'OT', 5, 'Organizacion y inventario de panol',
  'Relevamiento de herramientas y materiales disponibles',
  'baja', 'cerrada',
  '8a3af3e9-81df-4df1-8314-5b4e56c00502',
  'eec975f3-d9b5-49fc-859b-064fdb553c20',
  now() - interval '5 days', now() - interval '1 day'
from sectores s where s.nombre = 'Taller y Panol' and s.instalacion_id = '00000000-0000-0000-0000-000000000001';

insert into ordenes_trabajo (instalacion_id, sector_id, tipo, numero, titulo, descripcion, prioridad, estado, solicitado_por, asignado_a, fecha_inicio, fecha_cierre)
select
  '00000000-0000-0000-0000-000000000001', s.id,
  'OT', 6, 'Control temperatura camara de frio',
  'Verificar calibracion de termostatos y sensores',
  'media', 'cerrada',
  '8a3af3e9-81df-4df1-8314-5b4e56c00502',
  'eec975f3-d9b5-49fc-859b-064fdb553c20',
  now() - interval '3 days', now() - interval '1 day'
from sectores s where s.nombre = 'Camara de Frio' and s.instalacion_id = '00000000-0000-0000-0000-000000000001';

insert into ordenes_trabajo (instalacion_id, sector_id, tipo, numero, titulo, descripcion, prioridad, estado, solicitado_por, asignado_a)
select
  '00000000-0000-0000-0000-000000000001', s.id,
  'OT', 7, 'Reparacion puerta de acceso vehicular',
  'Puerta enrollable sin funcionamiento. Reparar actuador.',
  'alta', 'asignada',
  '8a3af3e9-81df-4df1-8314-5b4e56c00502',
  'eec975f3-d9b5-49fc-859b-064fdb553c20'
from sectores s where s.nombre = 'Sector de Carga' and s.instalacion_id = '00000000-0000-0000-0000-000000000001';

insert into ordenes_trabajo (instalacion_id, sector_id, tipo, numero, titulo, descripcion, prioridad, estado, solicitado_por)
select
  '00000000-0000-0000-0000-000000000001', s.id,
  'OT', 8, 'Inspeccion sistema contra incendios acopio',
  'Revision anual de rociadores y detectores de humo',
  'media', 'pendiente',
  '8a3af3e9-81df-4df1-8314-5b4e56c00502'
from sectores s where s.nombre = 'Celda de Acopio 01' and s.instalacion_id = '00000000-0000-0000-0000-000000000001';

insert into ordenes_trabajo (instalacion_id, sector_id, tipo, numero, titulo, descripcion, prioridad, estado, presupuesto_estado, solicitado_por)
select
  '00000000-0000-0000-0000-000000000001', s.id,
  'OTA', 1, 'Provision de rodamientos SKF linea principal',
  'Necesidad de repuesto no previsto en contrato. Cotizar rodamientos FAG 6205 x6 unidades.',
  'alta', 'pendiente', 'pendiente',
  '8a3af3e9-81df-4df1-8314-5b4e56c00502'
from sectores s where s.nombre = 'Linea Principal' and s.instalacion_id = '00000000-0000-0000-0000-000000000001';

insert into ordenes_trabajo (instalacion_id, sector_id, tipo, numero, titulo, descripcion, prioridad, estado, presupuesto_estado, solicitado_por)
select
  '00000000-0000-0000-0000-000000000001', s.id,
  'OTA', 2, 'Instalacion de nuevo tablero electrico DMP',
  'Montaje de tablero electrico seccional para zona DMP. Incluye materiales y mano de obra.',
  'media', 'pendiente', 'pendiente',
  '8a3af3e9-81df-4df1-8314-5b4e56c00502'
from sectores s where s.nombre = 'DMP' and s.instalacion_id = '00000000-0000-0000-0000-000000000001';
