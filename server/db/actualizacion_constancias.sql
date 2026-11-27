-- Agrega el registro de finalización en instalaciones nuevas o existentes.
USE queryquest_app;

CREATE TABLE IF NOT EXISTS constancias (
  id_usuario INT UNSIGNED NOT NULL,
  emitida_en DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id_usuario),
  CONSTRAINT fk_constancia_usuario FOREIGN KEY (id_usuario)
    REFERENCES usuarios(id_usuario) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
