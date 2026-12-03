# Skills Registry — Semana 8

**Actividad:** Conocimiento modular · Agent Skills  
**Estudiante:** ELIAS AGUSTIN GONZALEZ  
**Fecha:** 2026-11-02

## 1. Auditoría del AGENTS.md

Al auditar el `AGENTS.md` de la Semana 5, se observa que la regla:
> *"En `api/`, usá consultas parametrizadas para todo acceso a datos; nunca concatenes texto recibido del lector en una consulta. (origen: RN-010 / D-06)"*

junto con el principio de neutralización y validación estricta de entradas, en realidad sobrecarga el contexto permanente con procedimientos operativos de seguridad. `AGENTS.md` debe contener las restricciones inmutables y universales de la conversación, mientras que una **auditoría de seguridad y sanitización de código (prevención de SQLi y XSS)** es una capacidad procedimental especializada que solo debe activarse cuando se escribe o modifica código que interactúa con la base de datos o el DOM. Mover este procedimiento paso a paso a un Skill desacopla la capacidad del contexto basal.

## 2. Skills Registry

| Skill | ¿Cuándo se activa? |
|---|---|
| `auditoria-seguridad-sqli-xss` | Al escribir o modificar endpoints de backend en `api/` o funciones de renderizado en el cliente, para auditar y remediar vulnerabilidades de SQLi y XSS. |
| `mapeo-esquema-db` | Al planificar migraciones DDL o alterar tablas, para inspeccionar el esquema real vía MCP y detectar brechas contra la spec sin mutaciones no autorizadas. |
| `moderacion-comentarios` | Al evaluar la publicación de comentarios o respuestas cuando se implementen filtros de contenido ofensivo o spam antes de persistir. |

## 3. SKILL.md completo

```yaml
---
name: auditoria-seguridad-sqli-xss
description: Audita y remedia vulnerabilidades de seguridad en el backend y frontend de la App de Comentarios, asegurando consultas parametrizadas PDO estrictas (anti-SQLi) y neutralización en el renderizado (anti-XSS). Usar al implementar, refactorizar o revisar endpoints en api/ o manipulación del DOM en js/.
---
```

# Instrucciones

1. **Auditoría de Inyecciones SQL (Backend):**
   - Inspeccionar cada archivo en `api/` y verificar que la conexión PDO tenga deshabilitada la emulación de sentencias preparadas (`PDO::ATTR_EMULATE_PREPARES => false`).
   - Comprobar que ninguna variable proveniente de `$data`, `$_POST`, `$_GET` o `file_get_contents('php://input')` se concatene o interpole directamente en una cadena SQL.
   - Exigir sentencias preparadas con placeholders obligatorios (`:param` o `?`) tanto para `SELECT` como para `INSERT`, `UPDATE` o `DELETE`.

2. **Auditoría de Integridad y Persistencia (Modelo de Datos):**
   - Verificar que el texto recibido se guarde en la base de datos de manera cruda y fidedigna (respetando RN-010 y D-06).
   - Prohibir funciones destructivas de escape previo a la persistencia (como `htmlspecialchars()` al hacer el `INSERT`), para preservar los datos literales del usuario.

3. **Auditoría de Cross-Site Scripting (Frontend / Presentación):**
   - Inspeccionar `js/app.js` y componentes de vista para detectar inserciones inseguras tipo `innerHTML = comment.content`.
   - Reemplazar por inserción mediante `textContent` o utilizar una función de neutralización estricta (`escapeHTML`) previa a la interpolación en plantillas de cadenas.
   - Comprobar que en las tarjetas de respuestas no se inyecte markup HTML no sanitizado ni se expongan botones que violen el nivel único de anidamiento (RN-004).

4. **Entrega de Resultados:**
   - Producir un reporte que indique: archivo auditado, línea analizada, vulnerabilidad detectada (o confirmación de cumplimiento) y el diff o refactor correctivo correspondiente.

**No debería activarse cuando:** No debe activarse durante tareas puras de maquetado CSS/layout visual, redacción o edición de documentación en `specs/`, ni en consultas generales sobre el diseño conceptual del proyecto que no impliquen escribir o auditar código de acceso a datos o manipulación del DOM.

## 4. Cierre — síntesis final

Decidir qué va en `AGENTS.md` y qué va en un Skill tiene un límite conceptual claro: `AGENTS.md` define las restricciones inmutables del sistema (qué está permitido, qué está prohibido y qué reglas de negocio gobiernan todo el proyecto), mientras que un Skill encapsula un procedimiento técnico especializado paso a paso. Lo más difícil en la práctica fue **redactar la descripción (`description`) del Skill con máxima precisión**. Dado que el agente solo lee esa etiqueta para decidir si invoca la herramienta, una descripción muy vaga provoca activaciones innecesarias que consumen contexto, mientras que una descripción hiperespecífica hace que el agente no la descubra cuando realmente se la necesita. Delimitar los verbos de acción y los archivos objetivo (`api/`, `js/`) fue el punto clave para lograr un disparo certero.
