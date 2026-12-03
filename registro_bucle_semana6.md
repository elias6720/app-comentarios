# Registro del Bucle del Agente — App de Comentarios

> Alumno: Elias Gonzalez
> Herramienta: OpenCode (harness de orquestación IA con modelo Gemini 3.7 Flash)
> Spec de referencia: specs/001-publicar-comentarios/

------------------------------------------------------------------------
1. CONSIGNA Y CRITERIO DE EVALUACIÓN
------------------------------------------------------------------------

Consigna (la misma del sprint fallido de la Semana 1):
"Agregá la posibilidad de responder a un comentario."

Criterio de evaluación (EARS):
> F-RES-001/CA-1 — CUANDO el lector confirma la respuesta a un comentario padre, EL SISTEMA DEBERÁ publicar la respuesta, mostrarla anidada debajo de su comentario padre y actualizar la vista sin recargar la página.

Condición de corte declarada:
> Máximo 3 iteraciones; si 2 iteraciones fallan consecutivamente en el mismo punto de evaluación o no presentan progreso en los contratos, corto el bucle y escalo a revisión técnica.

------------------------------------------------------------------------
2. REGISTRO DE ITERACIONES
------------------------------------------------------------------------

ITERACIÓN 1
  01. Planificación: En Plan Mode se analizó la spec F-RES-001 y design.md. Se propuso implementar la conexión PDO real en config.php, habilitar en api/comments.php el endpoint POST para recibir comment_id, y modificar js/app.js para renderizar los comentarios con un botón de respuesta que abra un formulario local. Módulos afectados: config.php, api/comments.php y js/app.js.
  02. Acción: Se activó PDO en config.php. En api/comments.php se agregó la lógica para insertar en la tabla replies y se escribió la función de renderizado y el evento submit en js/app.js.
  03. Evaluación: No pasa. La inserción de la respuesta y la actualización asíncrona funcionan, pero al evaluar contra RN-004 y F-RES-001/CA-4 se detectó que el backend no verificaba si el comment_id recibido pertenecía realmente a un comentario principal (tabla comments) o a una respuesta (tabla replies), permitiendo por omisión que una llamada forzada a la API creara respuestas a respuestas. Además, las respuestas no se estaban agrupando ni ordenando según RN-007 (orden ascendente de respuestas por fecha e id).
      Resultado: No pasa
  04. Ajuste: Para la Iteración 2 se debe blindar el backend en api/comments.php: agregar una verificación previa que asegure que el comment_id exista estrictamente en la tabla comments antes de insertar en replies, y reformular la consulta GET para recuperar y anidar las respuestas asociadas ordenadas ascendentemente (created_at ASC, id ASC) conforme a RN-007 y D-03.

ITERACIÓN 2
  01. Planificación: Incorporar el ajuste de la Iteración 1. Modificar api/comments.php para incluir la validación de existencia en comments previa al INSERT, devolver HTTP 404/400 si se intenta colgar de una entidad inexistente, y estructurar el GET para vincular las respuestas ordenadas ascendentemente a cada comentario padre. En frontend, asegurar que las tarjetas de respuestas no expongan botón de responder para impedir el anidamiento visual.
  02. Acción: Se actualizó api/comments.php incorporando la consulta de validación del padre en la tabla comments, y el SELECT combinado con orden ascendente para las respuestas. En js/app.js se restringió el botón Responder exclusivamente a los comentarios principales y se implementó la neutralización XSS con escapeHTML.
  03. Evaluación: Pasa. Se probó la creación de respuestas asociadas a un comentario padre: se insertan en la tabla replies, se muestran correctamente anidadas debajo del comentario original, se actualiza el DOM mediante fetch sin recargar la página (cumpliendo F-RES-001/CA-1 y RN-008), y cualquier intento de responder a una respuesta queda rechazado por diseño y validación (cumpliendo F-RES-001/CA-4 y RN-004).
      Resultado: Pasa
  04. Ajuste: N/A - Objetivo cumplido exitosamente en la segunda vuelta del bucle.

------------------------------------------------------------------------
3. CIERRE Y CONTRASTE
------------------------------------------------------------------------

Total de iteraciones hasta aprobar: 2
Cómo cerró el ciclo: Objetivo cumplido: la evaluación pasó

Síntesis final:
> La fase del bucle que tuvo más impacto en el resultado fue la Evaluación combinada con el Ajuste. En la primera iteración, la tentación habitual es dar por aprobada la feature porque "el formulario responde y la respuesta se ve en pantalla". Sin embargo, al contrastar rigurosamente contra el criterio EARS y las reglas RN-004 y RN-007, la evaluación identificó la causa raíz: el backend aceptaba cualquier identificador sin validar la jerarquía de un solo nivel y faltaba el ordenamiento ascendente de respuestas. Esto permitió un ajuste quirúrgico en la segunda iteración. Frente al sprint de un solo intento de la Semana 1, el cambio fue radical: en la Semana 1 se aceptaba el primer código generado a ciegas, acumulando deuda técnica y rompiendo el modelo de datos; hoy, el bucle estructurado (Planificación → Acción → Evaluación → Ajuste) garantiza que el código resultante cumpla con rigor los requisitos antes de dar por cerrada la tarea.
