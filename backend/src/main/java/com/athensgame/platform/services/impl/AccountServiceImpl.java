package com.athensgame.platform.services.impl;

import java.nio.charset.StandardCharsets;
import java.util.List;

import com.athensgame.platform.models.AccountSummary;
import com.athensgame.platform.models.AccountUserDetails;
import com.athensgame.platform.repositories.AccountRepository;
import com.athensgame.platform.services.AccountService;
import org.springframework.security.core.userdetails.UsernameNotFoundException;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;

@Service
public class AccountServiceImpl implements AccountService {

    private static final int BCRYPT_MAX_UTF8_BYTES = 72;

    private final AccountRepository accounts;
    private final PasswordEncoder passwordEncoder;

    public AccountServiceImpl(AccountRepository accounts, PasswordEncoder passwordEncoder) {
        this.accounts = accounts;
        this.passwordEncoder = passwordEncoder;
    }

    @Override
    public AccountUserDetails loadUserByUsername(String email) {
        if (email == null || email.isBlank() || email.length() > 320) {
            throw new UsernameNotFoundException("Invalid email or password");
        }
        return accounts.findByEmail(email)
                .orElseThrow(() -> new UsernameNotFoundException("Invalid email or password"));
    }

    @Override
    public List<AccountSummary> findAllSummaries() {
        return accounts.findAllSummaries();
    }

    @Override
    public void initializeDemoAccounts(String userPassword, String adminPassword) {
        validatePassword("DEMO_USER_PASSWORD", userPassword);
        validatePassword("DEMO_ADMIN_PASSWORD", adminPassword);
        accounts.insertIfAbsent("user@athens.test", passwordEncoder.encode(userPassword));
        accounts.insertIfAbsent("admin@athens.test", passwordEncoder.encode(adminPassword));
        accounts.insertRoleIfAbsent("user@athens.test", "USER");
        accounts.insertRoleIfAbsent("admin@athens.test", "ADMIN");
    }

    private static void validatePassword(String name, String password) {
        if (password == null || password.isBlank()) {
            throw new IllegalArgumentException(name + " must be set for the demo profile");
        }
        if (password.getBytes(StandardCharsets.UTF_8).length > BCRYPT_MAX_UTF8_BYTES) {
            throw new IllegalArgumentException(name + " exceeds bcrypt's 72-byte UTF-8 limit");
        }
    }
}
