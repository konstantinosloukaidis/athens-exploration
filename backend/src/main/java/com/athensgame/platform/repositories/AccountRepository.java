package com.athensgame.platform.repositories;

import java.util.List;
import java.util.Locale;
import java.util.Optional;
import java.util.UUID;

import com.athensgame.platform.models.AccountSummary;
import com.athensgame.platform.models.AccountUserDetails;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Repository;

@Repository
public class AccountRepository {

    private final JdbcTemplate jdbc;

    public AccountRepository(JdbcTemplate jdbc) {
        this.jdbc = jdbc;
    }

    public void insertIfAbsent(String email, String passwordHash) {
        jdbc.update("""
                INSERT INTO athens.accounts (id, email, password_hash)
                VALUES (?, ?, ?)
                ON CONFLICT (email) DO NOTHING
                """, UUID.randomUUID(), normalizeEmail(email), passwordHash);
    }

    public void insertRoleIfAbsent(String email, String role) {
        jdbc.update("""
                INSERT INTO athens.account_roles (account_id, role)
                SELECT id, ? FROM athens.accounts WHERE email = ?
                ON CONFLICT (account_id) DO NOTHING
                """, role, normalizeEmail(email));
    }

    public Optional<AccountUserDetails> findByEmail(String email) {
        List<AccountUserDetails> accounts = jdbc.query(
                "SELECT id, email, password_hash FROM athens.accounts WHERE email = ?",
                (row, index) -> new AccountUserDetails(
                        row.getObject("id", UUID.class),
                        row.getString("email"),
                        row.getString("password_hash"),
                        List.of()),
                normalizeEmail(email));
        return accounts.stream().findFirst().map(account -> new AccountUserDetails(
                account.id(),
                account.email(),
                account.passwordHash(),
                jdbc.queryForList(
                        "SELECT role FROM athens.account_roles WHERE account_id = ?",
                        String.class,
                        account.id())));
    }

    public List<AccountSummary> findAllSummaries() {
        return jdbc.query("""
                SELECT accounts.id, accounts.email, account_roles.role
                FROM athens.accounts accounts
                LEFT JOIN athens.account_roles account_roles ON account_roles.account_id = accounts.id
                ORDER BY accounts.email
                """, (row, index) -> new AccountSummary(
                row.getObject("id", UUID.class),
                row.getString("email"),
                row.getString("role")));
    }

    private static String normalizeEmail(String email) {
        return email.trim().toLowerCase(Locale.ROOT);
    }
}
