package com.athensgame.platform.controllers;

import com.athensgame.platform.models.AccountIdentity;
import com.athensgame.platform.models.AccountUserDetails;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.web.csrf.CsrfToken;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestAttribute;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/auth")
public class AuthController {

    @GetMapping("/csrf")
    CsrfResponse csrf(@RequestAttribute("_csrf") CsrfToken token) {
        return new CsrfResponse(token.getToken(), token.getHeaderName(), token.getParameterName());
    }

    @GetMapping("/me")
    AccountIdentity me(@AuthenticationPrincipal AccountUserDetails account) {
        return new AccountIdentity(account.id(), account.email(), account.username());
    }

    record CsrfResponse(String token, String headerName, String parameterName) {
    }
}
