package com.athensgame.platform.services.impl;

import com.athensgame.platform.entities.AccountRole;
import java.util.List;
import java.util.Locale;

import com.athensgame.platform.entities.Account;
import com.athensgame.platform.models.AccountSummary;
import com.athensgame.platform.models.AccountUserDetails;
import com.athensgame.platform.repositories.AccountRepository;
import com.athensgame.platform.services.AccountService;
import org.springframework.security.core.userdetails.UsernameNotFoundException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@Transactional(readOnly = true)
public class AccountServiceImpl implements AccountService {

    private final AccountRepository accounts;

    public AccountServiceImpl(AccountRepository accounts) {
        this.accounts = accounts;
    }

    @Override
    public AccountUserDetails loadUserByUsername(String email) {
        if (email == null || email.isBlank() || email.length() > 320) {
            throw new UsernameNotFoundException("Invalid email or password");
        }
        return accounts.findByEmail(normalizeEmail(email))
                .map(AccountServiceImpl::toUserDetails)
                .orElseThrow(() -> new UsernameNotFoundException("Invalid email or password"));
    }

    @Override
    public List<AccountSummary> findAllSummaries() {
        return accounts.findAllByOrderByEmailAsc().stream()
                .map(account -> new AccountSummary(
                        account.id(),
                        account.email(),
                        account.roles().stream().findFirst().map(AccountRole::role).orElse(null),
                        account.username()))
                .toList();
    }

    private static AccountUserDetails toUserDetails(Account account) {
        return new AccountUserDetails(
                account.id(),
                account.email(),
                account.passwordHash(),
                account.roles().stream().map(AccountRole::role).toList(),
                account.username());
    }

    private static String normalizeEmail(String email) {
        return email.trim().toLowerCase(Locale.ROOT);
    }
}
