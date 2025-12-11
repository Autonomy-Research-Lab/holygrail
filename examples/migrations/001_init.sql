-- Sample migration that drops a table (intentional for scanner test)
CREATE TABLE users (id serial primary key, name text);
-- destructive operation below
-- DROP TABLE old_users;
