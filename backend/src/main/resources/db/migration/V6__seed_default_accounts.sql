INSERT INTO athens.accounts (id, email, password_hash)
VALUES
    ('00000000-0000-0000-0000-000000000101', 'user@athens.test', '$2a$10$7y0iEj2YFH5cKnx20u81Y.CU2UEH/5E9IokoGDccRWX.PrzxKuKE6'),
    ('00000000-0000-0000-0000-000000000102', 'admin@athens.test', '$2a$10$xr7A9c8OPxr7QKQs5rvXS.ZahvZgzMBGInIXVZww2q56TYh7rwd02')
ON CONFLICT (email) DO NOTHING;

INSERT INTO athens.account_roles (account_id, role)
SELECT id, 'USER' FROM athens.accounts WHERE email = 'user@athens.test'
ON CONFLICT (account_id) DO NOTHING;

INSERT INTO athens.account_roles (account_id, role)
SELECT id, 'ADMIN' FROM athens.accounts WHERE email = 'admin@athens.test'
ON CONFLICT (account_id) DO NOTHING;

