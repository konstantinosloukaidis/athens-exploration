package com.athensgame.platform.controllers;

import java.util.List;

import com.athensgame.platform.models.AccountSummary;
import com.athensgame.platform.services.AccountService;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/admin/accounts")
public class AdminAccountsController {

    private final AccountService accounts;

    public AdminAccountsController(AccountService accounts) {
        this.accounts = accounts;
    }

    @GetMapping
    List<AccountSummary> list() {
        return accounts.findAllSummaries();
    }
}
