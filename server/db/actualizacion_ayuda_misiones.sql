-- Guarda el tiempo de apertura y los fallos por estudiante y versión de misión.
USE queryquest_app;

CREATE TABLE IF NOT EXISTS ayuda_misiones (
  id_usuario INT UNSIGNED NOT NULL,
  id_version INT UNSIGNED NOT NULL,
  iniciada_en DATETIME(6) NULL DEFAULT NULL,
  fallos INT UNSIGNED NOT NULL DEFAULT 0,
  PRIMARY KEY (id_usuario, id_version),
  CONSTRAINT fk_ayuda_usuario FOREIGN KEY (id_usuario)
    REFERENCES usuarios(id_usuario) ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT fk_ayuda_version FOREIGN KEY (id_version)
    REFERENCES versiones_mision(id_version) ON DELETE RESTRICT ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
