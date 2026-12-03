# Registro de configuración y despliegue — App de Comentarios

## 1. Herramienta y modo de trabajo

- Herramienta: OpenCode (harness de orquestación IA con modelo Gemini 3.7 Flash)
- Modo para planificar: Plan Mode
- Modo para ejecutar: Build / Agent Mode
- En qué momento cambiaste de modo y por qué: Cambié de Plan Mode a Build Mode recién después de revisar y corregir el plan propuesto por el agente (cuando eliminamos la lógica prematura, corregimos el modelo de base de datos a dos tablas y descartamos endpoints de borrado/edición fuera de alcance). No se ejecutó ninguna acción en el disco hasta tener la arquitectura de archivos acordada.


## 2. AGENTS.md destilado

### Reglas
- Validá la longitud (entre 3 y 500 caracteres, contados después de descartar los espacios sobrantes) y el texto no vacío en el servidor: el frontend puede avisar antes, pero nunca es la única barrera. (origen: RN-001, RN-002 / D-02)
- Guardá el texto crudo y neutralizá al mostrar: no escapés ni horneés el texto al guardarlo, para que un intento de incrustar código se vea como texto y no se ejecute. (origen: RN-010 / D-06)
- La fecha la asigna el sistema en el momento de aceptar la publicación; el lector nunca la informa. (origen: RN-003 / D-05)
- Ningún componente de negocio habla con la base de datos directamente: todo acceso pasa por la capa de acceso a datos, y la conexión se resuelve en un único lugar. (origen: RN-010 / design.md §3)
- Un solo nivel de respuestas: las respuestas cuelgan de un comentario y no se puede responder a una respuesta. (origen: RN-004 / D-04)
- No persistas campos de orden: el orden se deriva en cada lectura. (origen: RN-007 / D-03)
- El orden es comentarios del más reciente al más antiguo y respuestas de la más antigua a la más reciente; si dos publicaciones comparten fecha, el desempate es por identificador descendente en comentarios y ascendente en respuestas. (origen: RN-007 / D-03)

### Regla que acota alcance

- En `api/`, usá consultas parametrizadas para todo acceso a datos; nunca concatenes texto recibido del lector en una consulta. (origen: RN-010 / D-06)

### Lo que le pediste al agente que NO haga

- No agregues funcionalidad que no tenga un requisito en `requirements.md`; si algo no está en la spec, no lo implementes: preguntame primero. (origen: RN-005, RN-009 / requirements.md §6)
- No propongas artículos, cuentas de usuario, autenticación, moderación, ni edición o borrado por parte del autor: el autor es una etiqueta declarada por el lector y no existe el concepto de "comentario propio". (origen: RN-005, RN-009 / D-01, D-05)


## 3. Prompt de Plan Mode

Este es el encargo textual que le pasé al agente en Plan Mode para inducirlo a leer la spec antes de tocar nada:

Entrá en Plan Mode. Leé detenidamente specs/001-publicar-comentarios/requirements.md y specs/001-publicar-comentarios/design.md.
Objetivo principal: proponer el andamiaje inicial (estructura de módulos, carpetas y archivos) que ya está definida en design.md.
Por ahora no implementes comportamiento ni lógica: estructura de carpetas y archivos ahora, lógica después.
El esquema de base de datos lleva solo el DDL sin datos; los endpoints de la API, vacíos con sus contratos.
Respetá las reglas de AGENTS.md de la raíz y citá la regla que aplicás en cada paso. Si algo del diseño te parece ambiguo, preguntame antes de decidir.


## 4. Revisión del plan

### Corrección 1
- Pedí cambiar: Remover el código de validación y de inserción que el agente había propuesto escribir de inmediato en la API.
- Motivo: La consigna de la Semana 5 prohíbe explícitamente implementar lógica de negocio en el andamiaje. La lógica se implementa y testea en la Semana 6.
- Resultado: El agente reformuló el plan dejando únicamente las stubs con sus contratos y tipos documentados, sin sentencias SQL ejecutables ni lógica interna.

### Corrección 2
- Pedí cambiar: Rechazar la propuesta de crear una única tabla con clave padre auto-referenciada y sustituirla por dos tablas independientes.
- Motivo: La decisión D-04 y la regla RN-004 exigen estrictamente un solo nivel de respuestas y eliminación en cascada. Con una auto-referencia, el límite de anidamiento queda a merced de la aplicación y puede permitir respuestas infinitas accidentales; con dos tablas separadas, la restricción queda blindada por el propio esquema de la base de datos.
- Resultado: El agente actualizó el plan del DDL para crear las dos tablas separadas con clave foránea vinculada y eliminación en cascada.

### Corrección 3
- Pedí cambiar: Eliminar el stub de borrado que el agente incluyó en la API para completar el CRUD.
- Motivo: Viola el límite de alcance fijado en AGENTS.md y en requirements.md (RN-005, RN-009). La V1 no contempla usuarios ni borrado o edición por parte del autor.
- Resultado: El agente removió cualquier referencia al método DELETE o borrado, limitando los contratos de la API únicamente a GET y POST.


## 5. Ejecución del andamiaje

- `AGENTS.md`: Reglas del proyecto en la raíz con trazabilidad a requirements y design.
- `specs/001-publicar-comentarios/requirements.md`: Requerimientos funcionales y criterios de aceptación canónicos.
- `specs/001-publicar-comentarios/design.md`: Decisiones técnicas de arquitectura (ADR D-01 a D-07) y matriz de trazabilidad.
- `sql/schema.sql`: DDL con tablas de comentarios y respuestas, tipos de datos fijados, claves foráneas e índices para ordenamiento.
- `config.php`: Centralización de credenciales y conexión de base de datos en un único punto.
- `api/comments.php`: Enrutador REST con stubs de endpoints (GET y POST) sin lógica de ejecución activa.
- `index.html`: Estructura semántica con formulario de comentario y contenedor de conversación.
- `css/style.css`: Variables de diseño base y layout de presentación.
- `js/app.js`: Punto de entrada frontend con stubs para inicialización del DOM.
- Desvíos: sin desvíos. La estructura generada coincide de manera exacta con el plan acordado tras las 3 correcciones, sin código de lógica prematuro.


## 6. Contraste con el sprint de la Semana 1

- Problema que pasó en la Semana 1: Al pedirle al agente en lenguaje natural libre "agregá respuestas", improvisó una columna de padre en una sola tabla y permitió que los usuarios respondieran a respuestas sucesivamente, rompiendo la arquitectura esperada. Además, inventó validaciones distintas en frontend y backend.
- Regla que lo habría evitado: La regla de arquitectura "Un solo nivel de respuestas: las respuestas cuelgan de un comentario y no se puede responder a una respuesta (origen: RN-004 / D-04)" y la regla de validación autoritativa en el servidor (origen: RN-001, RN-002 / D-02).
- Evidencia de que hoy funciona: Al presentarle el encargo hoy, el agente leyó `AGENTS.md` y, cuando intentó desviarse hacia una tabla auto-referenciada o meter lógica extra, bastó citarle las reglas y el `design.md` para que corrigiera de inmediato el esquema DDL y respetara las dos tablas separadas sin discutir ni insistir.


## 7. Conclusión

- Tener las reglas fijadas en `AGENTS.md` con trazabilidad a la spec transforma al agente de un generador caótico de código a un colaborador disciplinado.
- Plan Mode es un filtro indispensable: es mucho más rápido y seguro corregir decisiones de diseño y alcance a nivel de esquema en un plan que tener que refactorizar código ya escrito.
- En la próxima tarea, mantendré este mismo flujo: primero validar que el requerimiento exista en la spec, exigir el plan en Plan Mode y recién autorizar la implementación de la lógica en Build Mode.
