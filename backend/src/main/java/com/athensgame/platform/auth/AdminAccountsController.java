package com.athensgame.platform.auth;

import java.util.List;

import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/admin/accounts")
public class AdminAccountsController {

    private final AccountRepository accounts;

    public AdminAccountsController(AccountRepository accounts) {
        this.accounts = accounts;
    }

    @GetMapping
    List<AccountRepository.AccountSummary> list() {
        return accounts.findAllSummaries();
    }
}
