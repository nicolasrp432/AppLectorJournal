-- Los cuatro retos de la ruta pasan de tres a seis niveles.
-- No cambia ninguna fila: las marcas existentes siguen siendo válidas.
-- Hasta aplicarla, la app sube como máximo el nivel 3 y conserva el resto en el dispositivo.
begin;
alter table public.detour_levels drop constraint if exists detour_levels_level_check;
alter table public.detour_levels
  add constraint detour_levels_level_check check (level between 1 and 6);
commit;
