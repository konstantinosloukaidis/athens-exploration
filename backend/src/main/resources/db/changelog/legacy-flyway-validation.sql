DO $$
DECLARE
    expected_versions TEXT[] := ARRAY['1', '2', '3', '4', '5', '6'];
    expected_scripts TEXT[] := ARRAY[
        'V1__initialize_platform_schema.sql',
        'V2__create_accounts.sql',
        'V3__create_http_sessions.sql',
        'V4__persist_account_roles.sql',
        'V5__expire_sessions_after_package_refactor.sql',
        'V6__seed_default_accounts.sql'
    ];
    expected_checksums INTEGER[] := ARRAY[
        1823839875,
        -521835573,
        -879268232,
        -217571651,
        -867269507,
        1590479552
    ];
    history_row RECORD;
    history_index INTEGER := 0;
    previous_rank INTEGER := 0;
BEGIN
    IF to_regclass('public.flyway_schema_history') IS NULL THEN
        RETURN;
    END IF;

    FOR history_row IN
        SELECT installed_rank, version, type, script, checksum, success
        FROM public.flyway_schema_history
        ORDER BY installed_rank
    LOOP
        history_index := history_index + 1;
        IF history_index > cardinality(expected_versions)
            OR history_row.installed_rank <= previous_rank
            OR history_row.version IS DISTINCT FROM expected_versions[history_index]
            OR history_row.type IS DISTINCT FROM 'SQL'
            OR history_row.script IS DISTINCT FROM expected_scripts[history_index]
            OR history_row.checksum IS DISTINCT FROM expected_checksums[history_index]
            OR history_row.success IS DISTINCT FROM TRUE THEN
            RAISE EXCEPTION 'Legacy Flyway history validation failed at installed rank %',
                history_row.installed_rank;
        END IF;
        previous_rank := history_row.installed_rank;
    END LOOP;

    IF history_index = 0 THEN
        RAISE EXCEPTION 'Legacy Flyway history validation failed: empty history';
    END IF;
END;
$$;
