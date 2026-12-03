---
name: App Orchestrator
description: Metodología Spec-Driven y flujo de orquestación IA (reglas, bucle del agente, conexiones MCP seguras, memoria persistente gobernada, HITL y build) para construir y desplegar aplicaciones web.
---

# Skill: App Orchestrator (Orquestador de Aplicaciones)

Esta skill define el flujo de trabajo estandarizado para diseñar, planificar, construir, conectar, recordar y auditar aplicaciones web siguiendo la disciplina **Spec-Driven Development (SDD)**, el principio **AI-First / Orchestrated AI**, el protocolo **MCP (Model Context Protocol)** y la **Gobernanza de Memoria (Engram) con Control Humano (HITL)**.

## Filosofía Central

1. **La Spec prevalece sobre la memoria:** La spec (`requirements.md` / `design.md`) es contractual, soberana y versionada en Git. La memoria es táctica y revisable. Si una memoria contradice a la spec, **gana la spec**; la memoria se corrige o se purga.
2. **Las reglas mandan:** Ninguna línea de código se escribe si contradice la especificación o el `AGENTS.md`.
3. **Primero la estructura, luego la lógica:** Separación tajante entre andamiaje/contratos y lógica de negocio.
4. **El plan es el filtro de calidad:** Es 10 veces más económico y seguro corregir un plan en texto que refactorizar código en el disco.
5. **Validación autoritativa en el servidor:** El cliente es una cortesía visual; la seguridad y las reglas residen en el backend.
6. **Seguridad y privilegios mínimos en MCP:** El agente lee esquemas con roles `SELECT` sin mutar la base directamente. La seguridad la garantiza el motor de datos, no un prompt.
7. **Control Humano (HITL) proporcional al riesgo:** A mayor irreversibilidad del daño, menor autonomía para el agente. Prohibidas acciones destructivas autónomas (DROP, TRUNCATE, DELETE físico).

---

## Flujo de Orquestación Integral

```
┌──────────────┐     ┌──────────────┐     ┌──────────────────────┐     ┌──────────────────────┐     ┌──────────────┐
│  1. REGLAS   │ ──> │ 2. MCP &     │ ──> │ 3. MEMORIA PERSIST.  │ ──> │ 4. BUCLE DEL AGENTE  │ ──> │ 5. ENTREGA & │
│ (AGENTS.md)  │     │    ESQUEMA   │     │    (Protocolo Engram)│     │ (Plan-Act-Eval-Adj)  │     │    AUDITORÍA │
└──────────────┘     └──────────────┘     └──────────────────────┘     └──────────────────────┘     └──────────────┘
```

### Fase 1: Inducción y Reglas Soberanas (`AGENTS.md`)
Antes de interactuar con el código:
- Identificar y consultar los documentos fuente con paths canónicos:
  - `specs/<feature>/requirements.md`: Qué debe y qué NO debe hacer el sistema (límites de alcance, RF/RN).
  - `specs/<feature>/design.md`: Cómo se construye (ADR, decisiones de arquitectura, D-xx).
- Formular reglas en **imperativo**, en **segunda persona**, y con su origen explícito `(origen: RN-xx / D-xx)`.
- Definir **reglas acotadas** por subdirectorio/ruta (ej: `api/**`, `src/db/**`) en lugar de reglas generales ambiguas.
- Declarar explícitamente **lo que NO se debe hacer** (anti-patterns, features diferidas o fuera de alcance).

### Fase 2: Conexión MCP y Mapeo Spec ↔ Esquema
Antes de planificar cambios que involucren persistencia:
- **Introspección real vs. planificar a ciegas:** Conectar el Host (OpenCode) al motor de base de datos vía servidor MCP (`stdio` para entornos locales o `HTTP` para nube).
- **Seguridad y principio de privilegio mínimo:**
  - Configurar usuarios de base de datos de **solo lectura (`SELECT`)**.
  - Credenciales almacenadas exclusivamente en variables de entorno o archivos de Host no versionados (nunca en el repositorio).
  - Prohibición de escrituras directas por parte del agente: el agente genera scripts de migración `.sql` para ser auditados y ejecutados por un humano.
- **Detección de brechas:** Mapear cada requisito EARS contra tablas, columnas, tipos de datos, índices y constraints reales del motor para detectar discrepancias antes de escribir código.

### Fase 3: Gobernanza de Memoria Persistente (Engram)
Para asegurar coherencia entre sesiones sin acumular deuda cognitiva:
1. **Recuperación al inicio:** Antes de proponer una solución, buscar en memoria observaciones previas asociadas al proyecto (`engram_mem_search` / `engram_mem_context`).
2. **Jerarquía y precedencia:** Si una memoria contradice a la spec, **la spec manda**. La memoria se actualiza con la decisión vigente.
3. **Anatomía de una memoria útil:** Cada registro debe contener 4 campos mínimos:
   - **Tipo:** Decisión de diseño / Bugfix / Convención.
   - **Qué:** Qué se decidió o resolvió con precisión técnica.
   - **Por qué:** Justificación arquitectónica o causa raíz comprobada.
   - **Dónde:** Archivos, capas o componentes afectados.
   - **`topic_key`:** Clave jerárquica estable (ej: `comentarios/borrado`).
4. **Actualizar vs. Acumular:** Cuando una decisión cambia, se actualiza la memoria existente bajo el mismo `topic_key`; nunca crear memorias contradictorias en paralelo.
5. **Línea roja de seguridad:** NUNCA persistir API keys, contraseñas, tokens, datos personales ni volcados crudos de logs. Si el usuario solicita guardar un secreto, rechazarlo y proponer guardar la abstracción técnica.

### Fase 4: El Bucle del Agente (Planificación → Acción → Evaluación → Ajuste)
Cada ciclo de desarrollo iterativo debe operar bajo estas 4 etapas:
1. **Planificación (Plan Mode):** Proponer el cambio citando las reglas del `AGENTS.md`, la spec y las memorias activas antes de tocar archivos.
2. **Acción (Build Mode):** Ejecutar estrictamente el plan aprobado. En tareas paralelas, aislar mediante **Git Worktrees** (`git worktree add -b <rama> <path>`).
3. **Evaluación (Criterio EARS):** Contrastar el resultado contra una condición verificable binaria (sí/no), por ejemplo:
   - *F-XXX-nnn — CUANDO [evento], EL SISTEMA DEBERÁ [resultado esperado].*
   - Si no pasa, identificar la **causa raíz** técnica (no quedarse en el síntoma).
4. **Ajuste:** Diagnóstico correctivo concreto para incorporar en la planificación de la siguiente iteración.
5. **Condición de corte:** Establecer previamente un límite máximo de iteraciones (ej. máx 3) o detección de "sin progreso" para evitar bucles infinitos.

### Fase 5: Control Humano (HITL) y Matriz de Autonomía
Clasificar cada acción según el grado de supervisión requerido:
- **IN the loop (Aprobación previa obligatoria):** Migraciones sobre bases de datos, cambios masivos de registros, instalación de dependencias externas.
- **ON the loop (Supervisión reactiva):** Edición de código en ramas aisladas/worktrees, maquetado de UI, refactorizaciones locales.
- **OVER the loop (Límites estructurales):** Restricción técnica de credenciales y permisos de motor (prohibido `DROP` o mutaciones irreversibles).
- **Sesgo de automatización:** Sellar o dar "aprobar" sin auditar no es supervisar. Todo cambio debe ser explicable antes de mergear.

---

## Matriz de Calidad y Buenas Prácticas

| Aspecto | Práctica Incorrecta | Práctica Correcta (Orquestada) |
|---|---|---|
| **Jerarquía** | Tratar la memoria como verdad absoluta | **La spec prevalece:** la memoria es táctica y subordinada a `requirements.md` |
| **Memoria** | Crear memorias sueltas tipo "arreglé el bug" | Memoria con Qué, Por qué, Dónde y `topic_key` estable; actualizar al cambiar decisión |
| **Secretos** | Guardar credenciales o tokens en memoria | NUNCA persistir secretos; usar variables de entorno |
| **Rutas** | `requisitos/` o nombres arbitrarios | Path canónico único: `specs/001-feature/requirements.md` |
| **Alcance** | Regla de stack ("no uses React") como regla de alcance | Regla por ruta: "En `api/`, usar exclusivamente sentencias preparadas" |
| **Autorización** | Cabeceras que el cliente inventa (`X-Role: Admin`) | Verificación en backend contra sesión o token no manipulable |
| **Persistencia** | Escapar texto antes de guardar | Guardar texto crudo y neutralizar entidades al renderizar en la vista |
| **MCP** | Otorgar permisos de superusuario / escrituras directas | Usuario de solo lectura (`SELECT`); migraciones generadas en archivos `.sql` |
| **Paralelismo** | Dos workers editando en la misma carpeta | Aislamiento con **Git Worktrees** bajo contrato JSON cerrado |
| **HITL** | Aprobar sin leer ("Automation bias") | Matriz de autonomía: a mayor irreversibilidad, menor autonomía para el agente |
