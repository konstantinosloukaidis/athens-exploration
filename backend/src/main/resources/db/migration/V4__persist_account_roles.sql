CREATE TABLE athens.account_roles (
    account_id UUID PRIMARY KEY REFERENCES athens.accounts (id) ON DELETE CASCADE,
    role VARCHAR(16) NOT NULL CHECK (role IN ('USER', 'ADMIN'))
);
