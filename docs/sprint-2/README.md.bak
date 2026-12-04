# Sprint 2 — Flujo operativo mínimo

Registro de entrada por placa y tipo, búsqueda, salida y cobro integrado al turno. Las tarifas son supuestos de demostración, no cotizaciones comerciales: automóvil COP 3.000/hora iniciada y motocicleta COP 1.500/hora iniciada. No se implementan todavía QR, control de aforo ni reglas tarifarias avanzadas.

## Verificación funcional (base de datos de prueba)

| Caso | Acción | Resultado esperado |
|---|---|---|
| CP-01 | Intentar registrar sin turno | Operación rechazada |
| CP-02 | Abrir turno COP 50.000 y registrar ABC123 automóvil | Entrada persistida, ticket identificable |
| CP-03 | Registrar ABC123 de nuevo sin salida | Duplicado rechazado |
| CP-04 | Buscar ABC123 | Se muestra su entrada |
| CP-05 | Registrar salida antes de una hora | Cobro COP 3.000, registro cerrado |
| CP-06 | Intentar salida por segunda vez | Operación rechazada |
| CP-07 | Cerrar turno con COP 53.000 | Esperado COP 53.000; diferencia cero |

Registrar los resultados obtenidos, fecha de ejecución y capturas solo después de ejecutar la aplicación. El uso de IA se declara: implementación asistida por ChatGPT, destinada a revisión y validación por el equipo.
