# design.md — App de Comentarios

**Versión:** 1.0  
**Estado:** Final para revisión  
**Actividad:** Semana 4 — Diseño técnico (trazado contra requirements.md)  
**Requisito de origen:** `specs/001-publicar-comentarios/requirements.md`

> **Regla de oro:** este documento describe decisiones técnicas y su porqué. **No contiene código**, nombres exactos de funciones, sintaxis de lenguaje ni configuración de despliegue. Eso empieza en la Semana 5.

---

## 1. Arquitectura general

Sistema cliente-servidor simple. Una interfaz consume una API que valida y persiste comentarios en una base de datos. No se utiliza framework todavía; la separación se hace por responsabilidad funcional. El sistema sobrevive un cambio de lenguaje de programación sin perder validez.

---

## 2. Decisiones técnicas (ADR)

### D-01 — Validación de campos: frontend y backend

- **Contexto:** Las reglas RN-001, RN-002 y RN-003 exigen nombre (máximo **100** caracteres) y contenido (máximo **500** caracteres) obligatorios. El caso borde que define el diseño es el límite exacto: un contenido de **500** caracteres debe aceptarse y uno de **501** debe rechazarse con el mensaje de límite, y un campo compuesto solo por espacios debe tratarse como vacío (RN-001). Los criterios F-COM-001 · CA-2 y CA-3, y F-RES-001 · CA-2 y CA-3 exigen ese rechazo y la notificación al usuario.
- **Decisión:** Validar en ambos lados — frontend para retroalimentación inmediata al usuario, backend para garantizar la integridad de los datos.
- **Alternativas consideradas:**
  - *Solo validar en el frontend:* es lo más barato de implementar (evita el ida y vuelta al servidor), pero no protege nada: un `curl` o un error de JavaScript persisten datos inválidos y el defecto recién se descubre en la base de datos.
  - *Solo validar en el backend:* garantiza la integridad, pero cada error obliga a esperar una respuesta del servidor y genera peticiones fallidas: peor experiencia para el visitante y más carga sin motivo.
  - *Duplicar el límite con valores distintos en cada capa:* se descartó porque obliga a mantener dos reglas en sincronía; cuando una capa cambia y la otra no, el sistema acepta en una lo que rechaza en la otra.
- **Justificación:** La validación en el frontend mejora la UX (respuesta inmediata con el límite de **500**); la del backend es la última línea de defensa y la única autoritativa. El límite se define una sola vez (**500**) y se replica idéntico en ambas capas, porque el requirements.md ancla exige que "no se publica" (CA-2 y CA-3) independientemente del cliente.
- **Requisito relacionado:** F-COM-001 · CA-2, CA-3; F-RES-001 · CA-2, CA-3; RN-001, RN-002, RN-003

<!-- corregido por: puesta en común Semana 4 — Se precisó que la validación debe hacerse en ambos lados (frontend y backend), no solo en uno. El frontend mejora la experiencia; el backend garantiza la integridad. -->

<!-- corregido por: devolución Semana 4 — el límite de contenido se alineó al ancla consolidada (500 caracteres), se corrigió la ruta del requisito de origen y se eliminó el término en inglés. Se agregó el caso borde 500/501 y el costo explícito de cada alternativa descartada. -->

---

### D-02 — Orden del listado: cálculo en cada consulta

- **Contexto:** La regla de negocio RN-006 establece que los comentarios se muestran del más reciente al más antiguo. El criterio F-COM-002 · CA-2 exige que el orden se mantenga al consultar la lista.
- **Decisión:** Calcular el orden cronológico inverso en cada consulta a la base de datos, utilizando la fecha de creación registrada.
- **Alternativas consideradas:**
  - *Precalcular el orden al insertar:* mantener un campo de "posición" o "orden" actualizado. Esto añade complejidad de escritura y riesgo de inconsistencia si falla la actualización.
  - *Cachear el listado completo:* almacenar la lista ordenada en memoria y actualizarla solo cuando hay cambios. Esto mejora el rendimiento pero introduce el problema de invalidar el caché correctamente.
- **Justificación:** El volumen de comentarios en la V1 es bajo (aplicación educativa), por lo que el costo de ordenar en cada consulta es despreciable. Calcular el orden en cada consulta es la opción más simple y menos propensa a errores de inconsistencia.
- **Requisito relacionado:** F-COM-002 · CA-2; RN-006

---

### D-03 — Estructura de respuestas: tabla separada con clave foránea

- **Contexto:** Las reglas de negocio RN-004 y RN-005 establecen que las respuestas solo pueden tener un nivel de profundidad (no se responde a una respuesta) y que toda respuesta debe asociarse a un comentario existente. El criterio F-RES-001 · CA-5 exige que no se permita responder a una respuesta.
- **Decisión:** Utilizar una tabla separada para respuestas, con una clave foránea que referencia al comentario padre. La estructura de datos refleja directamente la regla de negocio de un solo nivel.
- **Alternativas consideradas:**
  - *Misma tabla auto-referenciada:* una sola tabla con un campo "padre_id" que puede apuntar a otro comentario o a una respuesta. Esto permite anidamiento infinito, lo cual viola RN-004.
  - *JSON anidado en el comentario:* almacenar las respuestas como un array JSON dentro del comentario. Esto dificulta la consulta individual de respuestas y la validación de integridad.
- **Justificación:** Una tabla separada con clave foránea al comentario padre hace que la estructura de datos imponga la regla de negocio: una respuesta siempre apunta a un comentario, nunca a otra respuesta. Esto simplifica las consultas y garantiza la integridad referencial.
- **Requisito relacionado:** F-RES-001 · CA-5; RN-004, RN-005

<!-- corregido por: puesta en común Semana 4 — Se explicitó que las respuestas usan tabla separada con clave foránea al comentario padre, no auto-referencia. Esto garantiza la regla de un solo nivel de profundidad. -->

---

## 3. Estructura de módulos

- **Módulo de comentarios** — recibe, valida y persiste:
  - Captura el nombre y contenido del visitante.
  - Aplica las reglas RN-001, RN-002 y RN-003 (campos obligatorios, longitudes).
  - Registra la fecha de creación automáticamente (RN-007).
  - Devuelve el comentario creado o un mensaje de error.

- **Módulo de respuestas** — recibe, valida y persiste:
  - Captura el nombre, contenido y comentario padre.
  - Aplica las reglas RN-001, RN-002 y RN-003.
  - Verifica que el comentario padre exista (RN-005).
  - Rechaza respuestas a respuestas (RN-004).
  - Registra la fecha de creación automáticamente (RN-007).

- **Módulo de listado** — consulta y ordena:
  - Recupera comentarios ordenados del más reciente al más antiguo (RN-006).
  - Asocia las respuestas a su comentario padre.
  - Maneja el estado de lista vacía y los errores de consulta.

---

## 4. Fuera de alcance técnico

- **Cachear el listado de comentarios** — se descartó porque añade complejidad de invalidación del caché y el volumen de datos en la V1 es bajo, por lo que el beneficio de rendimiento no justifica el costo.
- **Autenticación de usuarios** — se descartó porque el requirements.md define al autor como un nombre libre (texto), no como un usuario registrado. Construir un sistema de login sería agregar una funcionalidad que no está en los requisitos.
- **Sanitización avanzada contra XSS** — se descartó para la V1 porque el contenido se muestra como texto plano, no como HTML. Si en el futuro se permite HTML en los comentarios, se deberá revisar esta decisión.

---

## 5. Dudas técnicas pendientes

- **¿Qué pasa si dos comentarios se envían al mismo tiempo desde el mismo usuario?** El requirements.md no especifica si se debe permitir o rechazar envíos duplicados simultáneos. Se necesita definir si se aplica un mecanismo de "debounce" en el frontend o si se permite que ambos comentarios se guarden.
- **¿Cómo manejar la zona horaria en las fechas de creación?** El requirements.md menciona "fecha y hora" pero no especifica si se debe usar la zona horaria del servidor, del cliente o una referencia UTC. Esto afecta el orden del listado (RN-006) y la visualización de las fechas.
- **¿Qué estructura de respuesta JSON debe devolver el backend?** El requirements.md no define el formato de respuesta del servidor. Se necesita decidir si se devuelve un objeto con estado, mensaje y datos, o simplemente los datos directamente.

---

## Checklist SDD

- [x] Cada decisión técnica tiene un ID único (D-01, D-02, D-03).
- [x] Cada decisión técnica está en formato ADR con contexto, decisión, alternativas, justificación y requisito relacionado.
- [x] Cada decisión técnica tiene trazabilidad explícita a un ID del requirements.md (ej. "D-01 → F-COM-001 · CA-2").
- [x] La arquitectura general describe cómo se organizan las piezas sin nombrar tecnología específica.
- [x] La estructura de módulos distingue los módulos que reciben y validan, persisten, y consultan y ordenan.
- [x] La sección de fuera de alcance técnico tiene al menos 2 ítems con su motivo de descarte.
- [x] La sección de dudas técnicas pendientes tiene al menos 1 ítem real y específico.
- [x] Se incluyen al menos 2 notas de correctivos incorporados de la puesta en común.
- [x] El documento describe decisiones técnicas y su porqué, sin código ni sintaxis de implementación (regla de oro).
