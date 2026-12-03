---
name: auditoria-seguridad-sqli-xss
description: Audita y remedia vulnerabilidades de seguridad en el backend y frontend de la App de Comentarios, asegurando consultas parametrizadas PDO estrictas (anti-SQLi) y neutralización en el renderizado (anti-XSS). Usar al implementar, refactorizar o revisar endpoints en api/ o manipulación del DOM en js/.
---

# Skill: Auditoría de Seguridad (Anti-SQLi y Anti-XSS)

Este Skill define el procedimiento técnico y las verificaciones de seguridad obligatorias para proteger la App de Comentarios frente a inyecciones SQL y ataques Cross-Site Scripting (XSS).

## Procedimiento Paso a Paso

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

## Condiciones de Activación

- **Activar cuando:** Se agreguen o modifiquen endpoints en `api/`, funciones de consulta a base de datos en `config.php`, o lógica de renderizado del DOM en `js/app.js`.
- **NO debería activarse cuando:** Se realicen tareas puras de maquetado CSS/layout visual, redacción o edición de documentación en `specs/`, ni en consultas generales sobre el diseño conceptual del proyecto que no impliquen escribir o auditar código de acceso a datos o manipulación del DOM.
