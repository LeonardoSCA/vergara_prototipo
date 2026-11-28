-- Demo v3: 14 entregas listas hoy (planificación elige ~8); 6 entregadas; más datos para rutas.
DELETE FROM pedidos;
DELETE FROM movimientos;
DELETE FROM notificaciones;
DELETE FROM segmentos;

UPDATE productos SET stock = 165, historial = '[30,34,28,36,40,38]' WHERE codigo = '7750001';
UPDATE productos SET stock = 105, historial = '[22,25,24,30,28,33]' WHERE codigo = '7750002';
UPDATE productos SET stock = 138, historial = '[40,38,45,42,47,44]' WHERE codigo = '7750003';
UPDATE productos SET stock = 118, historial = '[50,48,52,55,53,60]' WHERE codigo = '7750004';
UPDATE productos SET stock = 82,  historial = '[35,30,34,38,36,40]' WHERE codigo = '7750005';
UPDATE productos SET stock = 90,  historial = '[18,20,22,19,21,23]' WHERE codigo = '7750006';
UPDATE productos SET stock = 68,  historial = '[12,14,13,15,14,16]' WHERE codigo = '7750007';
UPDATE productos SET stock = 80,  historial = '[25,28,26,30,27,29]' WHERE codigo = '7750008';
UPDATE productos SET stock = 58,  historial = '[20,22,24,21,23,25]' WHERE codigo = '7750009';
UPDATE productos SET stock = 52,  historial = '[10,11,12,11,13,12]' WHERE codigo = '7750010';

-- 6 entregados · 3 pendientes · 14 listos (en_ruta=0: el front planifica la mejor ruta al abrir Distribución)
INSERT INTO pedidos (id, cliente_idx, items, total, estado, riesgo, prioridad, firmado_por, km_tramo, km, creado, preparado, entregado, en_ruta) VALUES
  (1, 0, '[{"codigo":"7750001","nombre":"Arroz 5 kg","cantidad":2,"precio":24},{"codigo":"7750006","nombre":"Atún 170 g","cantidad":4,"precio":6.5}]', 74.0, 'Entregado', 'bajo', 'normal', 'María López', 14.8, 14.8, 1732000000000, 1732040000000, 1732080000000, 0),
  (2, 1, '[{"codigo":"7750002","nombre":"Aceite 1 L","cantidad":3,"precio":9.5},{"codigo":"7750010","nombre":"Café molido 200 g","cantidad":2,"precio":15}]', 58.5, 'Entregado', 'bajo', 'normal', 'Carlos Rivas', 9.5, 9.5, 1731950000000, 1731980000000, 1732020000000, 0),
  (3, 2, '[{"codigo":"7750004","nombre":"Fideos 500 g","cantidad":8,"precio":3.1},{"codigo":"7750008","nombre":"Galletas 6 pack","cantidad":3,"precio":5.5}]', 41.3, 'Entregado', 'bajo', 'normal', 'Jorge San Martín', 16.0, 16.0, 1731900000000, 1731930000000, 1731970000000, 0),
  (4, 3, '[{"codigo":"7750003","nombre":"Azúcar 1 kg","cantidad":6,"precio":4.2},{"codigo":"7750009","nombre":"Agua 625 ml x6","cantidad":2,"precio":12}]', 49.2, 'Entregado', 'medio', 'alta', 'Rosa Mendoza', 18.2, 18.2, 1731850000000, 1731880000000, 1731920000000, 0),
  (5, 4, '[{"codigo":"7750007","nombre":"Detergente 1 kg","cantidad":2,"precio":8.9},{"codigo":"7750005","nombre":"Leche 400 g","cantidad":5,"precio":4.8}]', 41.8, 'Entregado', 'bajo', 'normal', 'Luis Prado', 29.0, 29.0, 1731800000000, 1731830000000, 1731870000000, 0),
  (6, 5, '[{"codigo":"7750006","nombre":"Atún 170 g","cantidad":6,"precio":6.5}]', 39.0, 'Entregado', 'bajo', 'normal', 'Patricia Callao', 21.5, 21.5, 1731750000000, 1731780000000, 1731820000000, 0),
  (7, 6, '[{"codigo":"7750002","nombre":"Aceite 1 L","cantidad":2,"precio":9.5}]', 19.0, 'Pendiente', 'bajo', 'normal', NULL, NULL, NULL, 1732700000000, NULL, NULL, 0),
  (8, 7, '[{"codigo":"7750008","nombre":"Galletas 6 pack","cantidad":4,"precio":5.5},{"codigo":"7750009","nombre":"Agua 625 ml x6","cantidad":1,"precio":12}]', 34.0, 'Pendiente', 'medio', 'alta', NULL, NULL, NULL, 1732710000000, NULL, NULL, 0),
  (9, 8, '[{"codigo":"7750010","nombre":"Café molido 200 g","cantidad":1,"precio":15}]', 15.0, 'Pendiente', 'bajo', 'normal', NULL, NULL, NULL, 1732720000000, NULL, NULL, 0),
  (10, 0, '[{"codigo":"7750001","nombre":"Arroz 5 kg","cantidad":3,"precio":24},{"codigo":"7750003","nombre":"Azúcar 1 kg","cantidad":4,"precio":4.2}]', 88.8, 'Listo', 'bajo', 'normal', NULL, NULL, NULL, 1732550000000, 1732580000000, NULL, 0),
  (11, 1, '[{"codigo":"7750006","nombre":"Atún 170 g","cantidad":5,"precio":6.5},{"codigo":"7750004","nombre":"Fideos 500 g","cantidad":6,"precio":3.1}]', 51.1, 'Listo', 'bajo', 'normal', NULL, NULL, NULL, 1732555000000, 1732585000000, NULL, 0),
  (12, 2, '[{"codigo":"7750007","nombre":"Detergente 1 kg","cantidad":2,"precio":8.9},{"codigo":"7750002","nombre":"Aceite 1 L","cantidad":2,"precio":9.5}]', 36.8, 'Listo', 'medio', 'alta', NULL, NULL, NULL, 1732560000000, 1732590000000, NULL, 0),
  (13, 3, '[{"codigo":"7750008","nombre":"Galletas 6 pack","cantidad":6,"precio":5.5}]', 33.0, 'Listo', 'bajo', 'normal', NULL, NULL, NULL, 1732565000000, 1732595000000, NULL, 0),
  (14, 4, '[{"codigo":"7750009","nombre":"Agua 625 ml x6","cantidad":3,"precio":12},{"codigo":"7750005","nombre":"Leche 400 g","cantidad":4,"precio":4.8}]', 55.2, 'Listo', 'bajo', 'normal', NULL, NULL, NULL, 1732570000000, 1732600000000, NULL, 0),
  (15, 5, '[{"codigo":"7750001","nombre":"Arroz 5 kg","cantidad":2,"precio":24},{"codigo":"7750010","nombre":"Café molido 200 g","cantidad":1,"precio":15}]', 63.0, 'Listo', 'alto', 'urgente', NULL, NULL, NULL, 1732575000000, 1732605000000, NULL, 0),
  (16, 6, '[{"codigo":"7750003","nombre":"Azúcar 1 kg","cantidad":8,"precio":4.2}]', 33.6, 'Listo', 'bajo', 'normal', NULL, NULL, NULL, 1732580000000, 1732610000000, NULL, 0),
  (17, 7, '[{"codigo":"7750006","nombre":"Atún 170 g","cantidad":4,"precio":6.5},{"codigo":"7750007","nombre":"Detergente 1 kg","cantidad":1,"precio":8.9}]', 34.9, 'Listo', 'medio', 'alta', NULL, NULL, NULL, 1732585000000, 1732615000000, NULL, 0),
  (18, 8, '[{"codigo":"7750004","nombre":"Fideos 500 g","cantidad":10,"precio":3.1},{"codigo":"7750002","nombre":"Aceite 1 L","cantidad":1,"precio":9.5}]', 40.5, 'Listo', 'bajo', 'normal', NULL, NULL, NULL, 1732590000000, 1732620000000, NULL, 0),
  (19, 9, '[{"codigo":"7750005","nombre":"Leche 400 g","cantidad":6,"precio":4.8},{"codigo":"7750008","nombre":"Galletas 6 pack","cantidad":2,"precio":5.5}]', 39.8, 'Listo', 'bajo', 'normal', NULL, NULL, NULL, 1732595000000, 1732625000000, NULL, 0),
  (20, 0, '[{"codigo":"7750009","nombre":"Agua 625 ml x6","cantidad":2,"precio":12},{"codigo":"7750006","nombre":"Atún 170 g","cantidad":3,"precio":6.5}]', 43.5, 'Listo', 'medio', 'alta', NULL, NULL, NULL, 1732600000000, 1732630000000, NULL, 0),
  (21, 9, '[{"codigo":"7750010","nombre":"Café molido 200 g","cantidad":2,"precio":15}]', 30.0, 'Listo', 'bajo', 'normal', NULL, NULL, NULL, 1732605000000, 1732635000000, NULL, 0),
  (22, 4, '[{"codigo":"7750002","nombre":"Aceite 1 L","cantidad":4,"precio":9.5}]', 38.0, 'Listo', 'alto', 'urgente', NULL, NULL, NULL, 1732610000000, 1732640000000, NULL, 0),
  (23, 1, '[{"codigo":"7750005","nombre":"Leche 400 g","cantidad":5,"precio":4.8},{"codigo":"7750003","nombre":"Azúcar 1 kg","cantidad":3,"precio":4.2}]', 36.6, 'Listo', 'bajo', 'normal', NULL, NULL, NULL, 1732615000000, 1732645000000, NULL, 0);

INSERT INTO movimientos (fecha, codigo, nombre, motivo, cantidad, saldo) VALUES
  (1731700000000, '7750001', 'Arroz 5 kg', 'Entrada proveedor', 60, 200),
  (1731750000000, '7750006', 'Atún 170 g', 'Entrada proveedor', 40, 120),
  (1731800000000, '7750007', 'Detergente 1 kg', 'Reposición EOQ', 24, 72),
  (1731900000000, '7750010', 'Café molido 200 g', 'Entrada proveedor', 30, 60),
  (1732000000000, '7750002', 'Aceite 1 L', 'Venta pedido #2', -3, 117),
  (1732010000000, '7750008', 'Galletas 6 pack', 'Venta pedido #3', -3, 85),
  (1732020000000, '7750009', 'Agua 625 ml x6', 'Entrada proveedor', 20, 64),
  (1732550000000, '7750003', 'Azúcar 1 kg', 'Salida manual', -4, 138),
  (1732560000000, '7750005', 'Leche 400 g', 'Venta pedido #14', -4, 82);

INSERT INTO notificaciones (cliente_idx, texto, fecha) VALUES
  (0, 'Pedido #1 entregado. Recibió: María López.', 1732080000000),
  (1, 'Pedido #2 entregado. Recibió: Carlos Rivas.', 1732020000000),
  (2, 'Pedido #3 entregado. Recibió: Jorge San Martín.', 1731970000000),
  (3, 'Pedido #4 entregado. Recibió: Rosa Mendoza.', 1731920000000),
  (5, 'Pedido #15 preparado (prioridad urgente). Listo para ruta del día.', 1732605000000),
  (6, 'Pedido #7 confirmado (S/ 19.00). Pendiente de preparar en almacén.', 1732700000000),
  (8, 'Pedido #18 preparado. En lista de entregas de hoy.', 1732620000000);

INSERT INTO segmentos (nombre, segmento) VALUES
  ('Bodega Los Olivos', 'VIP'),
  ('Minimarket Aurora', 'Frecuente'),
  ('Bodega San José', 'Frecuente'),
  ('Tienda Doña Rosa', 'Ocasional'),
  ('Minimarket Miraflores', 'VIP'),
  ('Bodega Callao Centro', 'Frecuente'),
  ('Bodega SJL Norte', 'Ocasional'),
  ('Tienda Surco Plaza', 'VIP'),
  ('Bodega Ate Vitarte', 'Frecuente'),
  ('Minimarket Carabayllo', 'Ocasional');

INSERT OR REPLACE INTO meta (clave, valor) VALUES ('siguiente_id', '24');
INSERT OR REPLACE INTO meta (clave, valor) VALUES ('demo_datos', '3');