package com.athensgame.platform.auth;

import java.io.Serializable;
import java.util.List;
import java.util.Locale;
import java.util.Optional;
import java.util.UUID;

import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.core.GrantedAuthority;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.security.core.userdetails.UserDetailsService;
import org.springframework.security.core.userdetails.UsernameNotFoundException;
import org.springframework.stereotype.Repository;

@Repository
public class AccountRepository implements UserDetailsService {

    private final JdbcTemplate jdbc;

    public AccountRepository(JdbcTemplate jdbc) {
        this.jdbc = jdbc;
    }

    @Override
    public AccountUserDetails loadUserByUsername(String email) {
        if (email == null || email.isBlank() || email.length() > 320) {
            throw new UsernameNotFoundException("Invalid email or password");
        }
        return findAccount(email)
                .orElseThrow(() -> new UsernameNotFoundException("Invalid email or password"));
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

    private Optional<AccountUserDetails> findAccount(String email) {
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

    public record Identity(UUID id, String email) {
    }

    public record AccountSummary(UUID id, String email, String role) {
    }

    public record AccountUserDetails(UUID id, String email, String passwordHash, List<String> roles)
            implements UserDetails, Serializable {

        private static final long serialVersionUID = 1L;

        public AccountUserDetails {
            roles = List.copyOf(roles);
        }

        @Override
        public List<GrantedAuthority> getAuthorities() {
            return roles.stream()
                    .map(role -> new SimpleGrantedAuthority("ROLE_" + role))
                    .map(GrantedAuthority.class::cast)
                    .toList();
        }

        @Override
        public String getPassword() {
            return passwordHash;
        }

        @Override
        public String getUsername() {
            return email;
        }

        @Override
        public String toString() {
            return "AccountUserDetails[id=" + id + ", email=" + email + ", passwordHash=<redacted>]";
        }
    }
}
