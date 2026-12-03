# Actividad Semana 10 — Memoria y HITL

**Trayecto:** Arquitectos de Orquestación e Ingeniería IA  
**Estudiante:** ELIAS AGUSTIN GONZALEZ  
**Fecha:** 2026-11-28  
**Repositorio / equipo:** app-comentarios  
**Agente / IDE:** OpenCode con MCP de Engram

## 1. Resultado del laboratorio

| Paso | Resultado |
|---|---|
| 1. Instalar y verificar | Funcionó |
| 2. Conectar por MCP | Funcionó |
| 3. Sesión del lunes | Funcionó |
| 4. Cierre de sesión | Funcionó |
| 5. Prueba del martes | Funcionó |

**Observaciones:** Se verificó el binario de Engram v3 en Windows mediante `engram version` y se configuró como servidor MCP local en `opencode.json` (`command: ["engram", "mcp"]`). En la sesión inicial se guardó la decisión de borrado lógico con `topic_key: comentarios/borrado`. Tras cerrar por completo el IDE y abrir una sesión limpia sin contexto previo, al solicitar agregar la opción de eliminar comentarios, el agente ejecutó automáticamente `engram_mem_search` y propuso implementar soft delete mediante el campo `deleted_at` sin recurrir a DELETE físico destructivo, respetando exactamente lo decidido anteriormente.

## 2. Memorias de calidad

### Memoria 1: Borrado lógico de comentarios y respuestas

- **Tipo:** Decisión de diseño
- **Qué:** Los comentarios y respuestas nunca se eliminan físicamente mediante DELETE; se implementa soft delete mediante la columna `deleted_at TIMESTAMP NULL` en ambas tablas, con exclusión en consultas públicas (`WHERE deleted_at IS NULL`) y purga programada diferida previa aprobación.
- **Por qué:** Exigencia estricta de auditoría, trazabilidad y consistencia referencial con las respuestas hijas (evitar registros huérfanos y preservar historial).
- **Dónde:** Capa de acceso a datos en `api/comments.php` y esquema en `sql/schema.sql`; criterios de alcance en `design.md`.

### Memoria 2: Fallo de ordenamiento por doble submit en peticiones fetch

- **Tipo:** Causa raíz de un bug
- **Qué:** Se detectó que clics rápidos repetidos en el botón "Publicar respuesta" generaban múltiples registros con id consecutivo pero mismo timestamp, alterando el orden de desempate en la interfaz. Se corrigió deshabilitando el botón de envío y bloqueando el formulario mediante un estado `isSubmitting` hasta recibir la respuesta HTTP de la API.
- **Por qué:** La interfaz permitía envíos concurrentes asíncronos antes de que el primer fetch completara su ciclo de ciclo de red.
- **Dónde:** Manejador de eventos submit en `js/app.js` y componente visual del formulario.

### Memoria 3: Intento fallido de ordenar respuestas en memoria del navegador

- **Tipo:** Callejón sin salida
- **Qué:** Se evaluó ordenar las respuestas por fecha de forma local en JavaScript en el cliente tras recibir la lista plana de la API, y se descartó definitivamente: si dos clientes publican simultáneamente o se introduce paginación futura, las vistas divergen y se rompe el orden determinista.
- **Por qué:** Viola la decisión D-03 y la regla RN-007; el orden debe ser resuelto exclusivamente por la base de datos mediante índices compuestos (`created_at ASC, id ASC`) y devuelto ya estructurado por la API.
- **Dónde:** Archivo `api/comments.php` (consulta SQL con ORDER BY obligatorio) y `js/app.js` (solo renderiza lo devuelto sin reordenar).

## 3. Protocolo de memoria para AGENTS.md

```md
## Protocolo de memoria (Engram)
- Proyecto: app-comentarios
- AL INICIAR una sesión: buscar memorias del proyecto relacionadas con la tarea antes de proponer nada.
- AL DECIDIR algo de diseño: guardar tipo "decision" con qué, por qué y dónde.
- AL RESOLVER un bug: guardar tipo "bugfix" con causa raíz y cómo se detectó.
- AL TERMINAR una sesión: guardar un resumen (hecho, pendiente, próximos pasos).
- NUNCA guardar secretos, credenciales ni datos personales.
- Si una memoria contradice la spec, gana la spec: avisar y proponer corregir la memoria.
- Ante un cambio de decisión técnica, actualizar la memoria existente reutilizando el mismo topic_key en lugar de acumular memorias contradictorias.
```

## 4. Matriz de autonomía

| Acción | Reversible | Nivel sugerido | Control técnico |
|---|---|---|---|
| Leer archivos y la estructura del esquema | Sí | Autónomo | Usuario de base de datos MySQL con privilegios exclusivos de solo lectura (`SELECT`). |
| Editar archivos en una rama de trabajo | Sí (Git) | Autónomo | Git Worktree en rama aislada (`feature/*`) y revisión obligatoria del diff antes del merge. |
| Agregar una dependencia nueva en composer o npm | Parcial | Plan + aprobación | Lockfile versionado en Git, revisión del manifiesto y verificación de licencias/vulnerabilidades en el PR. |
| Crear o modificar archivos de migración DDL | Difícil | Plan + aprobación | Generación de scripts `.sql` en rama con revisión obligatoria; prohibida la ejecución directa en caliente por el agente. |
| Ejecutar migraciones sobre datos reales | No siempre | Aprobación explícita | Backup previo verificado, confirmación humana explícita paso a paso y ventana de mantenimiento acordada. |
| Desplegar a producción | Costoso | Aprobación explícita | Pipeline de CI/CD con approval gate humano, variables de entorno protegidas y credenciales disociadas del entorno del agente. |
| Borrar datos de producción o usar credenciales administrativas | No | Prohibido para el agente | Restricción estricta a nivel de infraestructura: el agente carece de credenciales de producción y el rol no posee permisos de DROP o TRUNCATE. |

## 5. Reflexión HITL

**1. Moción y regla del equipo:** Moción: "La memoria debe estar subordinada a la especificación viva y auditada por humanos". Regla adoptada: Si una observación en memoria contradice lo redactado en `requirements.md` o `design.md`, el agente debe detenerse, informar la discrepancia, aplicar la spec como verdad soberana y solicitar confirmación para actualizar o purgar la memoria obsoleta.

**2. Automation bias:** En una ocasión acepté una respuesta de la IA que proponía una consulta SQL rápida porque el código lucía limpio, prolijo y pasó la sintaxis sin errores visuales. Sin embargo, no validaba el límite de un solo nivel y permitía asociar respuestas a otras respuestas. El factor tentador fue la complacencia ante un código que "compilaba bien". El punto de control que lo habría frenado de raíz es una prueba automatizada en el pipeline (Quality Gate) evaluando el criterio EARS `F-RES-001/CA-4` contra la base de datos real.

**3. Responsabilidad:** La responsabilidad última ante un fallo en producción recae 100% sobre la persona que aprobó e integró el cambio. El agente es una herramienta generativa sin responsabilidad legal ni ética; "sellar" un PR sin auditarlo minuciosamente no constituye supervisión, y la complacencia del operador humano no traslada la autoría del error al software.

---

Generado el 28/11/2026, 09:30:00  
> La actividad documenta el laboratorio y el diseño de supervisión; no reemplaza la revisión del docente.
