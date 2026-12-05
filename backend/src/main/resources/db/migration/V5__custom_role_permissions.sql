-- Les rôles personnalisés héritent des permissions d'un ou plusieurs rôles système
-- et peuvent être attribués aux utilisateurs.
CREATE TABLE IF NOT EXISTS custom_role_permissions (
    custom_role_id BIGINT NOT NULL REFERENCES custom_roles(id) ON DELETE CASCADE,
    role_name VARCHAR(50) NOT NULL,
    PRIMARY KEY (custom_role_id, role_name)
);

CREATE TABLE IF NOT EXISTS user_custom_roles (
    user_id BIGINT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    custom_role_id BIGINT NOT NULL REFERENCES custom_roles(id) ON DELETE CASCADE,
    PRIMARY KEY (user_id, custom_role_id)
);
