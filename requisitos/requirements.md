# requirements.md — App de Comentarios

**Versión:** 1.0  
**Estado:** Final para revisión  
**Actividad:** Semana 3 — Especificación de requerimientos

---

## 1. Contexto y objetivos

App web para publicar comentarios de lectores sobre artículos. Busca replicar, a escala mínima y educativa, el caso de uso real de comentarios en una publicación digital.

**Objetivos principales:**
- Permitir la publicación de comentarios con nombre y contenido.
- Mostrar los comentarios publicados de forma ordenada (más reciente a más antiguo).
- Permitir respuestas directas y mostrar a qué comentario pertenecen.

Este documento define el comportamiento funcional esperado y los criterios de aceptación para su verificación. No incluye detalles técnicos ni decisiones de implementación (reservados para la Semana 4).

---

## 2. Glosario

| Término | Definición |
|---|---|
| **Visitante** | Persona que usa la aplicación sin iniciar sesión. |
| **Comentario** | Mensaje publicado por un visitante como hilo principal. |
| **Respuesta** | Mensaje asociado directamente a un comentario principal. |
| **Respuesta anidada** | Respuesta asociada a otra respuesta previa; no está permitida en la V1. |
| **V1** | Alcance de la primera versión especificada en este documento. |

---

## 3. Entidades del dominio

### Comentario
Mensaje publicado directamente por un visitante.
- **Atributos:**
  - `id`: identificador único del comentario.
  - `autor`: nombre visible del autor (máximo 100 caracteres). No representa un usuario del sistema.
  - `contenido`: texto del comentario (1 a 500 caracteres).
  - `fechaCreacion`: fecha y hora en la que fue publicado.
- **Relaciones:**
  - Puede tener cero o múltiples respuestas asociadas.

### Respuesta
Mensaje publicado por un visitante en relación directa con un comentario existente.
- **Atributos:**
  - `id`: identificador único de la respuesta.
  - `comentarioPadre`: identificador del comentario al que responde.
  - `autor`: nombre visible del autor (máximo 100 caracteres).
  - `contenido`: texto de la respuesta (1 a 500 caracteres).
  - `fechaCreacion`: fecha y hora en la que fue publicada.
- **Relaciones:**
  - Pertenece estrictamente a un único comentario principal existente. No admite respuestas propias.

---

## 4. Reglas de negocio

- **RN-001 — Campos obligatorios:** El nombre del autor y el contenido son obligatorios; no pueden estar vacíos ni contener únicamente espacios en blanco.
- **RN-002 — Longitud del nombre:** El nombre del autor admite un máximo de 100 caracteres.
- **RN-003 — Longitud del contenido:** El contenido de comentarios y respuestas admite un máximo de 500 caracteres.
- **RN-004 — Un solo nivel de respuesta:** Las respuestas solo admiten un nivel de profundidad; solo se puede responder a un comentario principal, nunca a otra respuesta.
- **RN-005 — Asociación válida:** Toda respuesta debe asociarse obligatoriamente a un comentario principal existente.
- **RN-006 — Orden de visualización:** Los comentarios se ordenan cronológicamente del más reciente al más antiguo.
- **RN-007 — Registro de fecha y hora:** Todo comentario y respuesta registra automáticamente su fecha y hora al momento de crearse.

<!-- CORRECTIVO 1 (incorporado de la puesta en común): Se explicitó en RN-001 que un campo compuesto exclusivamente por espacios en blanco no es válido y se considera vacío. -->
<!-- CORRECTIVO 2 (incorporado de la puesta en común): Se definió formalmente en RN-004 que las respuestas son estrictamente de 1 nivel de profundidad, impidiendo respuestas anidadas. -->

---

## 5. Features

### F-COM-001 — Crear comentario

**Historia de usuario:** Como visitante, quiero publicar un comentario con mi nombre, para compartir mi opinión o mensaje en la aplicación.

**Criterios de aceptación:**
1. **Publicación exitosa**
   - **Dado** que completé un nombre (hasta 100 caracteres) y un contenido válido (hasta 500 caracteres),
   - **Cuando** envío el formulario de comentario,
   - **Entonces** el comentario se publica, aparece en la lista de comentarios y se limpian los campos del formulario.

2. **Campo obligatorio vacío**
   - **Dado** que el nombre o el contenido está vacío o contiene únicamente espacios,
   - **Cuando** intento enviar el formulario,
   - **Entonces** el comentario no se publica y se informa qué campo obligatorio falta completar.

3. **Longitud excedida**
   - **Dado** que el nombre supera los 100 caracteres o el contenido supera los 500 caracteres,
   - **Cuando** intento enviar el formulario,
   - **Entonces** el comentario no se publica y se informa el límite máximo permitido.

4. **Confirmación visual**
   - **Dado** que el comentario se guardó satisfactoriamente,
   - **Cuando** finaliza el envío,
   - **Entonces** se muestra un mensaje de confirmación al usuario.

**Fuera del alcance de esta feature:** editar, eliminar o moderar comentarios; asociar el comentario a un usuario registrado o requerir inicio de sesión.

---

### F-COM-002 — Listar comentarios

**Historia de usuario:** Como visitante, quiero consultar los comentarios publicados, para conocer los mensajes compartidos en la publicación.

**Criterios de aceptación:**
1. **Lista con comentarios existentes**
   - **Dado** que existen comentarios previamente publicados,
   - **Cuando** abro o actualizo la página,
   - **Entonces** veo cada comentario mostrando su nombre de autor, contenido y fecha de publicación.

2. **Orden cronológico inverso**
   - **Dado** que existen comentarios publicados en distintas fechas,
   - **Cuando** consulto la lista,
   - **Entonces** se ordenan y muestran desde el más reciente hasta el más antiguo.

3. **Estado de lista vacía**
   - **Dado** que no existen comentarios publicados aún,
   - **Cuando** consulto la página,
   - **Entonces** se muestra un mensaje claro indicando que todavía no hay comentarios y el contador indica cero.

4. **Visualización de respuestas asociadas**
   - **Dado** que un comentario posee una o más respuestas registradas,
   - **Cuando** consulto la lista,
   - **Entonces** las respuestas aparecen indentadas o vinculadas debajo del comentario al que pertenecen.

5. **Manejo de error al consultar**
   - **Dado** que ocurre un problema al obtener los datos,
   - **Cuando** se intenta cargar la lista,
   - **Entonces** se muestra un mensaje informando que no fue posible cargar los comentarios en este momento.

**Fuera del alcance de esta feature:** paginación compleja, filtros de búsqueda, selector manual de criterio de ordenamiento, reacciones o likes.

---

### F-RES-001 — Responder a un comentario

**Historia de usuario:** Como visitante, quiero responder a un comentario específico, para continuar el diálogo sobre ese mensaje.

**Criterios de aceptación:**
1. **Respuesta exitosa**
   - **Dado** que seleccioné un comentario existente y completé un nombre y contenido válidos,
   - **Cuando** envío la respuesta,
   - **Entonces** la respuesta se publica y aparece vinculada debajo del comentario seleccionado.

2. **Campo obligatorio vacío**
   - **Dado** que el nombre o el contenido de la respuesta está vacío o compuesto solo por espacios,
   - **Cuando** intento enviar la respuesta,
   - **Entonces** la respuesta no se publica y se informa qué campo debe completarse.

3. **Longitud excedida**
   - **Dado** que el nombre supera los 100 caracteres o el contenido supera los 500 caracteres,
   - **Cuando** intento enviar la respuesta,
   - **Entonces** la respuesta no se publica y se notifica el límite excedido.

4. **Comentario padre inexistente**
   - **Dado** que el comentario al cual se intenta responder no existe o fue retirado,
   - **Cuando** se envía la respuesta,
   - **Entonces** la respuesta no se publica y se informa que no fue posible asociarla al comentario de origen.

5. **Imposibilidad de respuesta anidada**
   - **Dado** que visualizo una respuesta existente,
   - **Cuando** busco interactuar con ella,
   - **Entonces** no existe opción ni se permite responder directamente a una respuesta (máximo 1 nivel).

**Fuera del alcance de esta feature:** responder a respuestas (anidamiento multinivel), adjuntar archivos, editar o eliminar respuestas, notificar al autor original.

---

## 6. Alcance del proyecto

### DENTRO de la V1
- Creación de comentarios principales con autor y contenido.
- Listado de comentarios ordenados del más reciente al más antiguo.
- Visualización de autor, contenido y fecha de publicación.
- Creación de respuestas directas asociadas a un comentario principal (1 nivel).
- Visualización de respuestas agrupadas bajo su comentario padre.
- Validación de campos obligatorios y límites de caracteres en el envío.

### FUERA de la V1
- **Autenticación y usuarios:** No hay registro, perfiles ni sesiones (el autor es un nombre libre).
- **Edición y eliminación:** Los comentarios y respuestas son inmutables una vez enviados.
- **Moderación:** No se incluye panel de moderador ni aprobación previa de mensajes.
- **Interacciones sociales:** No hay sistema de likes, votos, compartir ni reacciones.
- **Respuestas anidadas:** No se permite armar hilos de más de un nivel de profundidad.
- **Notificaciones:** No se envían correos ni avisos cuando alguien responde a un comentario.

---

## 7. Pendientes para Semana 4

Preguntas de diseño técnico, persistencia y arquitectura que se abordarán en el `architect.md`:
- ¿Cómo se modelará en la base de datos la relación entre comentario y respuesta (clave foránea, tabla separada o auto-referenciada)?
- ¿Cómo se representará y formateará la fecha/hora según la zona horaria del servidor y del cliente?
- ¿Qué código de estado HTTP o estructura JSON devolverá el backend frente a errores de validación o fallas de base de datos?
- ¿Cómo se sanitizarán las entradas de texto en el backend para prevenir inyecciones de código (XSS/SQL)?

---

## Checklist SDD

- [x] Cada feature tiene un ID único e historia de usuario completa (Como / quiero / para).
- [x] Cada feature contiene al menos tres criterios de aceptación verificables en formato Dado / Cuando / Entonces.
- [x] Se contemplan casos habituales (camino feliz), errores/límites (máximos y vacíos) y estado vacío.
- [x] Las entidades, atributos y relaciones están descritos en términos del negocio.
- [x] Las reglas de negocio son explícitas, numeradas (RN-001 a RN-007) y consistentes con las features.
- [x] El alcance DENTRO y FUERA de la V1 está claramente delimitado y justificado.
- [x] Cada feature indica explícitamente qué queda fuera de su alcance.
- [x] Se incluyen notas de correctivos incorporados a partir de la puesta en común.
- [x] El documento describe **qué** debe hacer el sistema, sin código ni tablas SQL (regla de oro).
