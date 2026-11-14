package com.athensgame.platform.services;

import java.util.List;

import com.athensgame.platform.models.AccountSummary;
import com.athensgame.platform.models.AccountUserDetails;
import org.springframework.security.core.userdetails.UserDetailsService;

public interface AccountService extends UserDetailsService {

    @Override
    AccountUserDetails loadUserByUsername(String email);

    List<AccountSummary> findAllSummaries();

    void initializeDemoAccounts(String userPassword, String adminPassword);
}
