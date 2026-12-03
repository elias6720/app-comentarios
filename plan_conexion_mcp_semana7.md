# Plan de conexión MCP — App de Comentarios

> Alumno: ELIAS AGUSTIN GONZALEZ
> Fecha: 2026-11-28 · Host: OpenCode
> Spec de referencia: specs/001-publicar-comentarios/

------------------------------------------------------------------------
1. CONEXIÓN
------------------------------------------------------------------------

Base de datos: MySQL local (XAMPP)
Nombre de la base / proyecto: app_comentarios
Transporte: stdio (proceso local)
Comando / URL del servidor MCP: npx -y @benborla29/mcp-server-mysql
Archivo de configuración del Host: opencode.json (bloque mcp.servers)

------------------------------------------------------------------------
2. SEGURIDAD
------------------------------------------------------------------------

Usuario (rol) de base de datos: comentarios_readonly (rol con SELECT exclusivo sobre app_comentarios.*)
Permisos otorgados: Solo lectura (SELECT)
Ubicación de las credenciales: Variables de entorno (.env fuera del repositorio)
Escrituras con aprobación humana: No: el servidor es solo lectura, no hay escrituras
Alcance (tablas expuestas): solo las tablas 'comments' y 'replies' de la base app_comentarios

------------------------------------------------------------------------
3. MAPEO SPEC ↔ ESQUEMA
------------------------------------------------------------------------

BRECHA 1
  01. Requisito de la spec: RN-001 / F-COM-001/CA-2 — CUANDO el texto ingresado tiene menos de 3 caracteres o solo espacios, EL SISTEMA DEBERÁ rechazar la publicación (longitud mínima obligatoria). Además, la spec promete 500 caracteres visibles de usuario, mientras que VARCHAR(500) en MySQL cuenta code points en UTF-8 y no grafemas percibidos (un emoji compuesto puede ocupar varios code points y desbordar la columna).
  02. Estado en el esquema real: En la base de datos MySQL, las columnas `content` de las tablas `comments` y `replies` están tipadas como `VARCHAR(500) NOT NULL`. Esto impone un tope técnico en code points pero no garantiza el límite en grafemas visibles, y a nivel de motor SQL no existe un constraint `CHECK (CHAR_LENGTH(TRIM(content)) >= 3)`. Una inserción directa permitiría cadenas de 1 o 2 caracteres si no pasa por la capa de aplicación.
  03. Tipo de brecha: Validación faltante · Estado: Requiere ajuste
  04. Acción propuesta: Implementar una migración DDL que agregue una restricción `CHECK (CHAR_LENGTH(TRIM(content)) >= 3)` en ambas tablas (`comments` y `replies`) para que la regla de longitud mínima RN-001 quede blindada en el motor. Para el límite superior, mantener el control de grafemas en la capa de validación de la API (con `mb_strlen`) y evaluar ampliar la columna a `VARCHAR(750)` o `TEXT` si se requiere margen para secuencias complejas de emojis.

------------------------------------------------------------------------
4. CIERRE
------------------------------------------------------------------------

Total de brechas: 1
Cómo cerró la conexión: Conexión activa y esquema leído por el agente

Síntesis final:
> Leer el esquema real mediante MCP antes de planificar eliminó el riesgo de planificar a ciegas basándome en suposiciones teóricas. La brecha real que me habría sorprendido en producción si no la veía ahora fue la falta de constraint de longitud mínima en el motor: descubrí que el DDL solo protegía el límite superior mediante VARCHAR(500), pero dejaba la cota mínima de 3 caracteres librada exclusivamente a la validación de la API, sumado a la diferencia técnica entre code points y grafemas visibles ante emojis compuestos.
> 
> Evidencia de seguridad y denegación de permisos:
> Para verificar el principio de mínimo privilegio, ejecuté una prueba activa de mutación con el usuario comentarios_readonly:
> SHOW GRANTS FOR 'comentarios_readonly'@'localhost';
> -> GRANT SELECT ON `app_comentarios`.* TO 'comentarios_readonly'@'localhost'
> INSERT INTO comments (author, content) VALUES ('test', 'prueba');
> -> ERROR 1142 (42000): INSERT command denied to user 'comentarios_readonly'@'localhost' for table 'comments'
> Esto demuestra de forma reproducible y con error del motor SQL que la conexión MCP está físicamente imposibilitada de alterar los datos del proyecto.
