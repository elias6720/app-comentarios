<?php
/**
 * api/comments.php — Endpoints de la API de Comentarios y Respuestas
 * Semana 6: Implementación del Bucle del Agente
 * Respetando: RN-001, RN-002, RN-003, RN-004, RN-007, RN-010 / D-02, D-03, D-04, D-06
 */

declare(strict_types=1);

require_once __DIR__ . '/../config.php';

header('Content-Type: application/json; charset=UTF-8');

/**
 * Consulta la conversación completa con sus respuestas asociadas
 * Orden: comentarios desc por fecha/id, respuestas asc por fecha/id (RN-007 / D-03)
 */
function handleGetComments(): void
{
    try {
        $pdo = getDbConnection();

        // 1. Obtener comentarios principales ordenados descendente
        $stmtComments = $pdo->query(
            'SELECT id, author, content, created_at 
             FROM comments 
             ORDER BY created_at DESC, id DESC'
        );
        $comments = $stmtComments->fetchAll();

        // 2. Obtener respuestas ordenadas ascendente
        $stmtReplies = $pdo->query(
            'SELECT id, comment_id, author, content, created_at 
             FROM replies 
             ORDER BY comment_id ASC, created_at ASC, id ASC'
        );
        $allReplies = $stmtReplies->fetchAll();

        // Agrupar respuestas por comment_id
        $repliesByComment = [];
        foreach ($allReplies as $reply) {
            $cId = (int)$reply['comment_id'];
            if (!isset($repliesByComment[$cId])) {
                $repliesByComment[$cId] = [];
            }
            $repliesByComment[$cId][] = $reply;
        }

        // Anidar respuestas en sus comentarios padres
        foreach ($comments as &$c) {
            $cId = (int)$c['id'];
            $c['replies'] = $repliesByComment[$cId] ?? [];
        }
        unset($c);

        echo json_encode(['data' => $comments], JSON_UNESCAPED_UNICODE);
    } catch (Throwable $e) {
        http_response_code(500);
        echo json_encode(['error' => 'Error al consultar la conversación'], JSON_UNESCAPED_UNICODE);
    }
}

/**
 * Publica un nuevo comentario principal o una respuesta
 */
function handleCreateComment(): void
{
    $rawInput = file_get_contents('php://input');
    $data = json_decode($rawInput, true);

    if (!is_array($data)) {
        http_response_code(400);
        echo json_encode(['error' => 'Cuerpo de solicitud inválido'], JSON_UNESCAPED_UNICODE);
        return;
    }

    $author = trim((string)($data['author'] ?? ''));
    $content = trim((string)($data['content'] ?? ''));
    $commentId = isset($data['comment_id']) && $data['comment_id'] !== null ? (int)$data['comment_id'] : null;

    // Validación autoritativa en el servidor (RN-001, RN-002, RN-003 / D-02, D-05)
    if ($author === '' || mb_strlen($author) > 100) {
        http_response_code(400);
        echo json_encode(['error' => 'El autor es obligatorio y no debe superar 100 caracteres'], JSON_UNESCAPED_UNICODE);
        return;
    }

    $contentLen = mb_strlen($content);
    if ($contentLen < 3 || $contentLen > 500) {
        http_response_code(400);
        echo json_encode(['error' => 'El contenido debe tener entre 3 y 500 caracteres'], JSON_UNESCAPED_UNICODE);
        return;
    }

    try {
        $pdo = getDbConnection();

        if ($commentId !== null) {
            // Es una respuesta a un comentario (RN-004 / D-04)
            // Verificar primero si el comentario padre existe en la tabla comments
            $stmtCheck = $pdo->prepare('SELECT id FROM comments WHERE id = :id');
            $stmtCheck->execute(['id' => $commentId]);
            if (!$stmtCheck->fetch()) {
                http_response_code(404);
                echo json_encode(['error' => 'El comentario al que intentas responder no existe o es una respuesta (un solo nivel permitido)'], JSON_UNESCAPED_UNICODE);
                return;
            }

            // Persistir respuesta usando consulta parametrizada (RN-010 / D-06)
            $stmtInsert = $pdo->prepare(
                'INSERT INTO replies (comment_id, author, content, created_at) 
                 VALUES (:comment_id, :author, :content, NOW())'
            );
            $stmtInsert->execute([
                'comment_id' => $commentId,
                'author'     => $author,
                'content'    => $content,
            ]);
            $insertedId = (int)$pdo->lastInsertId();

            http_response_code(201);
            echo json_encode([
                'message' => 'Respuesta publicada exitosamente',
                'id'      => $insertedId,
                'type'    => 'reply'
            ], JSON_UNESCAPED_UNICODE);
        } else {
            // Es un comentario principal (RN-001..RN-003)
            $stmtInsert = $pdo->prepare(
                'INSERT INTO comments (author, content, created_at) 
                 VALUES (:author, :content, NOW())'
            );
            $stmtInsert->execute([
                'author'  => $author,
                'content' => $content,
            ]);
            $insertedId = (int)$pdo->lastInsertId();

            http_response_code(201);
            echo json_encode([
                'message' => 'Comentario publicado exitosamente',
                'id'      => $insertedId,
                'type'    => 'comment'
            ], JSON_UNESCAPED_UNICODE);
        }
    } catch (Throwable $e) {
        http_response_code(500);
        echo json_encode(['error' => 'Error al persistir la publicación'], JSON_UNESCAPED_UNICODE);
    }
}

// Router HTTP
$method = $_SERVER['REQUEST_METHOD'] ?? 'GET';

switch ($method) {
    case 'GET':
        handleGetComments();
        break;
    case 'POST':
        handleCreateComment();
        break;
    default:
        http_response_code(405);
        echo json_encode(['error' => 'Método no permitido'], JSON_UNESCAPED_UNICODE);
        break;
}
