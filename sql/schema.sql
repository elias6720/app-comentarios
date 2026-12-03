-- schema.sql — DDL canónico de la App de Comentarios
-- Semana 5: Andamiaje de base de datos (sin datos de prueba, sin lógica procedural)
-- Decisiones de referencia: D-03 (orden dinámico), D-04 (dos entidades separadas), D-06 (texto crudo)

CREATE DATABASE IF NOT EXISTS app_comentarios CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE app_comentarios;

-- Tabla de comentarios principales (RN-004, RN-009, D-01)
CREATE TABLE IF NOT EXISTS comments (
    id INT AUTO_INCREMENT PRIMARY KEY,
    author VARCHAR(100) NOT NULL,
    content VARCHAR(500) NOT NULL,
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    INDEX idx_comments_created (created_at DESC, id DESC)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Tabla de respuestas a comentarios (RN-004, RN-006, D-04)
-- La clave foránea restringe las respuestas estrictamente a comentarios existentes (un solo nivel)
CREATE TABLE IF NOT EXISTS replies (
    id INT AUTO_INCREMENT PRIMARY KEY,
    comment_id INT NOT NULL,
    author VARCHAR(100) NOT NULL,
    content VARCHAR(500) NOT NULL,
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    INDEX idx_replies_comment (comment_id, created_at ASC, id ASC),
    CONSTRAINT fk_replies_comment FOREIGN KEY (comment_id) 
        REFERENCES comments (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
