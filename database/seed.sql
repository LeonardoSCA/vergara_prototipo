-- Datos iniciales (sincronizados con js/data.js)
DELETE FROM productos;

INSERT INTO productos (codigo, nombre, precio, stock, reorden, historial) VALUES
  ('7750001', 'Arroz 5 kg',          24.0,  180, 60, '[30,34,28,36,40,38]'),
  ('7750002', 'Aceite 1 L',           9.5,  120, 40, '[22,25,24,30,28,33]'),
  ('7750003', 'Azúcar 1 kg',          4.2,  150, 50, '[40,38,45,42,47,44]'),
  ('7750004', 'Fideos 500 g',         3.1,  130, 50, '[50,48,52,55,53,60]'),
  ('7750005', 'Leche 400 g',          4.8,   95, 30, '[35,30,34,38,36,40]'),
  ('7750006', 'Atún 170 g',           6.5,   95, 40, '[18,20,22,19,21,23]'),
  ('7750007', 'Detergente 1 kg',      8.9,   72, 35, '[12,14,13,15,14,16]'),
  ('7750008', 'Galletas 6 pack',      5.5,   88, 40, '[25,28,26,30,27,29]'),
  ('7750009', 'Agua 625 ml x6',      12.0,   64, 30, '[20,22,24,21,23,25]'),
  ('7750010', 'Café molido 200 g',   15.0,   56, 28, '[10,11,12,11,13,12]');

INSERT OR REPLACE INTO meta (clave, valor) VALUES ('siguiente_id', '1');