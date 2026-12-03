/**
 * js/app.js — Lógica de cliente para la App de Comentarios
 * Semana 6: Bucle del Agente — Carga dinámica y publicación de respuestas (RN-004, RN-007, RN-008, RN-010)
 */

document.addEventListener('DOMContentLoaded', () => {
    const commentForm = document.getElementById('commentForm');
    const commentsContainer = document.getElementById('commentsContainer');

    // Función auxiliar para neutralizar HTML al renderizar (RN-010 / D-06)
    function escapeHTML(str) {
        const div = document.createElement('div');
        div.textContent = str;
        return div.innerHTML;
    }

    // Cargar conversación completa ordenada desde el servidor (D-07)
    async function loadConversation() {
        try {
            const res = await fetch('api/comments.php');
            if (!res.ok) throw new Error('Error al obtener la conversación');
            const data = await res.json();
            renderComments(data.data || []);
        } catch (err) {
            console.error(err);
            commentsContainer.innerHTML = '<p style="color: var(--error-color);">No se pudo cargar la conversación.</p>';
        }
    }

    // Renderizar comentarios y sus respuestas anidadas (un solo nivel)
    function renderComments(comments) {
        commentsContainer.innerHTML = '';

        if (comments.length === 0) {
            commentsContainer.innerHTML = '<p style="color: var(--text-muted);">No hay comentarios aún. ¡Sé el primero en comentar!</p>';
            return;
        }

        comments.forEach(comment => {
            const card = document.createElement('article');
            card.className = 'comment-card';
            card.dataset.id = comment.id;

            // Formatear respuestas
            let repliesHTML = '';
            if (comment.replies && comment.replies.length > 0) {
                repliesHTML = `
                    <div class="replies-container">
                        ${comment.replies.map(reply => `
                            <div class="reply-card">
                                <div class="comment-header">
                                    <span class="comment-author">${escapeHTML(reply.author)}</span>
                                    <span class="comment-date">${escapeHTML(reply.created_at)}</span>
                                </div>
                                <div class="comment-body">${escapeHTML(reply.content)}</div>
                                <!-- Importante: En las respuestas NO se renderiza botón responder (RN-004) -->
                            </div>
                        `).join('')}
                    </div>
                `;
            }

            card.innerHTML = `
                <div class="comment-header">
                    <span class="comment-author">${escapeHTML(comment.author)}</span>
                    <span class="comment-date">${escapeHTML(comment.created_at)}</span>
                </div>
                <div class="comment-body">${escapeHTML(comment.content)}</div>
                <div class="comment-actions">
                    <button type="button" class="btn-secondary btn-reply" data-comment-id="${comment.id}">Responder</button>
                </div>
                <div class="reply-form-slot" id="replySlot-${comment.id}"></div>
                ${repliesHTML}
            `;

            commentsContainer.appendChild(card);
        });

        // Vincular eventos a botones de responder
        document.querySelectorAll('.btn-reply').forEach(btn => {
            btn.addEventListener('click', () => {
                const commentId = btn.dataset.commentId;
                toggleReplyForm(commentId);
            });
        });
    }

    // Abrir o cerrar formulario de respuesta debajo del comentario padre
    function toggleReplyForm(commentId) {
        const slot = document.getElementById(`replySlot-${commentId}`);
        if (!slot) return;

        if (slot.innerHTML !== '') {
            slot.innerHTML = '';
            return;
        }

        slot.innerHTML = `
            <div class="reply-form-wrapper">
                <form class="reply-form" data-comment-id="${commentId}">
                    <div class="form-group">
                        <label>Autor de la respuesta</label>
                        <input type="text" name="author" maxlength="100" required placeholder="Tu nombre">
                    </div>
                    <div class="form-group">
                        <label>Respuesta (3 a 500 caracteres)</label>
                        <textarea name="content" maxlength="500" rows="3" required placeholder="Escribe tu respuesta..."></textarea>
                    </div>
                    <button type="submit">Publicar respuesta</button>
                    <button type="button" class="btn-secondary btn-cancel-reply" style="margin-left: 0.5rem;">Cancelar</button>
                </form>
            </div>
        `;

        slot.querySelector('.btn-cancel-reply').addEventListener('click', () => {
            slot.innerHTML = '';
        });

        const form = slot.querySelector('.reply-form');
        form.addEventListener('submit', async (e) => {
            e.preventDefault();
            const author = form.author.value.trim();
            const content = form.content.value.trim();

            if (content.length < 3 || content.length > 500) {
                alert('La respuesta debe tener entre 3 y 500 caracteres.');
                return;
            }

            try {
                const res = await fetch('api/comments.php', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({
                        comment_id: commentId,
                        author: author,
                        content: content
                    })
                });

                if (!res.ok) {
                    const errData = await res.json();
                    alert(errData.error || 'Error al publicar la respuesta');
                    return;
                }

                // Publicación sin recarga de página: refrescar conversación completa (D-07 / RN-008)
                await loadConversation();
            } catch (err) {
                console.error(err);
                alert('Ocurrió un error de conexión');
            }
        });
    }

    // Publicación de comentario principal
    commentForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        const author = commentForm.author.value.trim();
        const content = commentForm.content.value.trim();

        if (content.length < 3 || content.length > 500) {
            alert('El comentario debe tener entre 3 y 500 caracteres.');
            return;
        }

        try {
            const res = await fetch('api/comments.php', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ author, content })
            });

            if (!res.ok) {
                const errData = await res.json();
                alert(errData.error || 'Error al publicar el comentario');
                return;
            }

            commentForm.reset();
            // Refrescar conversación completa (D-07 / RN-008)
            await loadConversation();
        } catch (err) {
            console.error(err);
            alert('Error de conexión al publicar el comentario');
        }
    });

    // Carga inicial
    loadConversation();
});
