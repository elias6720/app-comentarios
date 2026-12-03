---
name: Auditor de Seguridad
description: Auditoría de seguridad del sistema. Identifica vulnerabilidades y debilidades de seguridad en frontend, backend y base de datos, entregando soluciones y remediaciones concretas.
---

# Skill: Auditor de Seguridad

Esta skill guía la auditoría de seguridad del sistema (frontend, backend, base de datos y configuración), identificando debilidades, riesgos potenciales y entregando las recomendaciones y código de remediación específicos.

## Cuándo activar esta skill

- Cuando se solicite auditar o revisar la seguridad de la aplicación o de un componente específico.
- Cuando se requiera un análisis de vulnerabilidades (OWASP Top 10, CWE, etc.).
- Cuando se busquen debilidades en APIs, autenticación, validaciones, inyecciones (SQLi, XSS, CSRF, etc.) o configuraciones del servidor y base de datos.
- Para verificar el cumplimiento de las reglas no negociables de seguridad establecidas en la arquitectura (`AGENTS.md`, `specs/`).

---

## Metodología de Auditoría

1. **Recolección de Información e Inventario**:
   - Inspeccionar los puntos de entrada: endpoints HTTP/APIs (`api/*.php` u otros), controladores y rutas.
   - Revisar archivos de configuración de conexión a la base de datos y entorno (`config.php`, `.env`, etc.).
   - Revisar el frontend (`index.html`, `js/app.js`, etc.) y el manejo del DOM.
   - Revisar esquemas de base de datos (`sql/schema.sql`).

2. **Análisis de Vulnerabilidades y Debilidades Clave**:
   - **Inyección SQL / PDO**:
     - ¿Se utilizan consultas preparadas (`prepare` + `execute`) con parámetros vinculados en todas las consultas?
     - ¿Está deshabilitada la emulación de prepares (`PDO::ATTR_EMULATE_PREPARES => false`)?
     - ¿Hay concatenación o interpolación de variables del usuario en queries?
   - **Cross-Site Scripting (XSS)**:
     - En el frontend: ¿Se insertan datos sin neutralizar usando `innerHTML` en lugar de `textContent` o funciones de escape adecuadas?
     - En el almacenamiento: ¿Se respeta la regla de guardar texto crudo y neutralizar/escapar únicamente al momento de renderizar?
   - **Validación e Integridad de Entrada (Input Validation)**:
     - ¿Se valida la longitud, tipo y contenido en el lado del servidor de forma estricta?
     - ¿Existen límites en campos como `author` o `content` tanto en frontend como en backend?
     - ¿Se manejan tipos estrictos (`declare(strict_types=1);`) y parseo seguro de JSON (`json_decode`)?
   - **Cabeceras HTTP y Exposición de Información**:
     - ¿Faltan cabeceras de seguridad (`Content-Security-Policy`, `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy`)?
     - ¿Se exponen errores detallados (`Throwable $e->getMessage()`) en respuestas JSON o en logs de depuración públicos?
   - **Control de Acceso y Abuso (Rate Limiting & DoS)**:
     - ¿Existen mecanismos de rate limiting o protección contra saturación/spam?
     - ¿Hay límites al tamaño de payload aceptado (`php://input`, `post_max_size`)?
   - **CORS y Verbos HTTP**:
     - ¿Están restringidos los orígenes permitidos?
     - ¿Se rechazan métodos HTTP no autorizados con `405 Method Not Allowed`?
   - **Gestión de Configuración y Secretos**:
     - ¿Se manejan credenciales por defecto sin protección en entornos productivos?
     - ¿Están expuestos archivos sensibles a través de la raíz web?

3. **Estructura del Reporte de Auditoría**:
   Al entregar el análisis, estructurar cada hallazgo de la siguiente manera:
   - **ID / Título del Hallazgo**: Nombre claro y severidad (*Crítica*, *Alta*, *Media*, *Baja*, *Informativa*).
   - **Ubicación**: Archivo(s) y número(s) de línea afectados.
   - **Descripción del Riesgo**: Explicación técnica de la debilidad y el vector de explotación posible.
   - **Solución y Remediación**: Código exacto o configuración corregida, respetando la arquitectura y reglas del proyecto.

---

## Matriz de Evaluación del Proyecto Actual (`app-comentarios`)

Puntos críticos a verificar en cada auditoría sobre este proyecto:
- **RN-001 / RN-002**: Validación autoritativa en el servidor para longitud (3 a 500 caracteres sin espacios) y autor no vacío.
- **RN-010 / D-06**: Uso obligatorio de consultas preparadas sin concatenación; almacenamiento en crudo y neutralización estricta al renderizar (`escapeHTML` en cliente).
- **RN-003 / D-05**: Fecha generada exclusivamente por el sistema (`NOW()`), nunca provista por el cliente.
- **RN-004 / D-04**: Un único nivel de respuestas; validación de existencia del comentario padre y restricción de no anidar respuestas sobre respuestas.
