# Sprints 3 y 4 — QR, aforo y administración

Implementación asistida por ChatGPT; requiere revisión del equipo. El QR contiene exclusivamente el identificador del ticket y se consulta mediante la API autenticada. La cámara requiere permiso del navegador y un contexto seguro (localhost o HTTPS). Existe consulta manual como alternativa.

El aforo de demostración es de 20 plazas. El registro serializa la comprobación de capacidad para no superar el límite. Al salir, el cupo vuelve a estar disponible. Los indicadores administrativos proceden de los registros persistidos; el CSV exporta hasta los últimos 100 registros y puede abrirse con Excel o LibreOffice. No es un archivo XLSX. Despliegue público, estadísticas de horas pico y tarifas avanzadas quedan pendientes.

## Pruebas propuestas

| Caso | Acción | Resultado esperado |
|---|---|---|
| QR-01 | Registrar entrada | Ticket QR visible |
| QR-02 | Escanear QR válido o ingresar su código | Registro correspondiente |
| QR-03 | Consultar código inexistente | Mensaje de error |
| AF-01 | Registrar vehículo | Aumenta ocupación y disminuye disponibilidad |
| AF-02 | Cobrar salida | Disminuye ocupación y libera cupo |
| AF-03 | Intentar entrada con 20 plazas ocupadas | Rechazo por aforo |
| AD-01 | Iniciar sesión como administrador | Métricas y registros persistidos |
| AD-02 | Exportar CSV | Archivo legible por Excel/LibreOffice |

No marcar casos como aprobados hasta ejecutarlos y conservar las evidencias.
