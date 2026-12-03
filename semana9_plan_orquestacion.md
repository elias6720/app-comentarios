# Plan de orquestación — Semana 9

**Actividad:** Sistemas multi-agente · Git Worktrees  
**Estudiante:** ELIAS AGUSTIN GONZALEZ  
**Fecha:** 2026-11-18

## 1. Tarea y frentes

**Tarea:** Implementar la feature completa de respuestas a comentarios, desacoplando la interfaz y renderizado asíncrono en frontend respecto de la validación autoritativa y persistencia relacional en backend.

**IDs de la spec:** F-RES-001 (alta y visualización de respuestas anidadas sin recarga), RN-001 (longitud 3-500 caracteres), RN-002 (texto no vacío) y RN-004 (restricción estructural de un solo nivel).

## 2. Prueba de independencia

| Pregunta | Respuesta |
|---|---|
| ¿B necesita el resultado parcial de A? | No |
| ¿Comparten archivo o contrato crítico? | No |
| ¿Cada worker tiene salida verificable? | Sí |

**Justificación:** Los frentes están desacoplados mediante un contrato de interfaz JSON cerrado fijado previamente por el orquestador (`POST /api/comments.php` con `{ comment_id, author, content }`). El Worker A trabaja exclusivamente sobre `index.html`, `css/style.css` y `js/app.js` (UI, formularios dinámicos y eventos fetch). El Worker B trabaja exclusivamente sobre `api/comments.php` y `config.php` (validación del payload, verificación de existencia del padre en `comments` e inserción en tabla `replies`). Al no compartir archivos físicos en disco y operar sobre worktrees separados, no existe riesgo de merge conflict durante la ejecución paralela.

## 3. Workers, ramas y worktrees

### Worker 1: Worker A · Frontend

- **Rol:** UI y estado de la conversación para respuestas anidadas
- **Rama:** `feature/respuestas-ui-frontend`
- **Worktree:** `../frontend-worker`
- **Alcance:** `index.html`, `css/style.css`, `js/app.js`; criterios F-RES-001/CA-1 y F-RES-001/CA-3
- **Criterio de listo:** Botón "Responder" funcional en comentarios principales, apertura de formulario local, consumo asíncrono de la API sin recargar la página (RN-008) y ausencia de botón responder en las respuestas (RN-004 visual).
- **Detenerse si:** El backend requiere parámetros distintos al contrato JSON prefijado o si se detecta necesidad de alterar el esquema de base de datos.

### Worker 2: Worker B · Backend

- **Rol:** Seguridad, validación autoritativa y persistencia de respuestas
- **Rama:** `feature/respuestas-api-backend`
- **Worktree:** `../backend-worker`
- **Alcance:** `api/comments.php`, `config.php`; reglas RN-001, RN-002, RN-004 y RN-010
- **Criterio de listo:** Endpoint `POST /api/comments.php` valida longitud (3 a 500 caracteres tras trim), rechaza intentos de responder a una respuesta con HTTP 400/404, persiste en `replies` con PDO parametrizado (anti-SQLi) y devuelve HTTP 201 en caso de éxito.
- **Detenerse si:** Se solicita modificar la interfaz de usuario, tocar archivos CSS o relajar la regla de un solo nivel.

## 4. Integración y riesgos

**Plan de integración:** 
1. Revisa y audita el Orquestador central.
2. Orden de merge: primero se integra y mergea la rama `feature/respuestas-api-backend` sobre `main`, ejecutando los tests de validación y consultas HTTP para verificar que el contrato responda HTTP 201 y 400 según corresponda (Gate 1).
3. Segundo, se mergea `feature/respuestas-ui-frontend` sobre `main` (Gate 2).
4. Prueba de humo final end-to-end: en navegador real se crea un comentario, se publica una respuesta y se verifica que aparezca anidada, ordenada y sin recargar la página.
5. Limpieza final: remoción de los directorios worktree con `git worktree remove` y `git worktree prune`.

**Riesgos y decisiones implícitas:** 
- Discrepancia en la estructura de errores devuelta por la API: se mitiga fijando previamente en el contrato que todo fallo responderá `{ "error": "mensaje descriptivo" }` con status HTTP >= 400.
- Interpretación divergente de caracteres vacíos: se acordó que ambos frentes apliquen `trim()` estricto, siendo el backend la barrera autoritativa final innegociable.

## 5. Cierre — síntesis final

Lo que más costó fue escribir los contratos y los límites de detención ("Detenerse si...") de cada worker con suficiente precisión. Decidir la independencia técnica entre frontend y backend es relativamente intuitivo una vez que se separan los archivos (`api/` vs `js/`), pero fijar de antemano el payload JSON exacto, los códigos de estado HTTP y los límites explícitos para que ningún agente se extralimite ni asuma supuestos no pactados requiere un esfuerzo de arquitectura previo riguroso. Un contrato ambiguo arruina el paralelismo antes de empezar; un contrato blindado permite que dos worktrees avancen a máxima velocidad sin pisarse jamás.

---

Generado el 18/11/2026, 09:15:00  
> El plan es un documento de diseño: no reemplaza la ejecución real de los worktrees.
