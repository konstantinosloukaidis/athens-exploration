package com.athensgame.platform.configurations;

import java.io.IOException;

import com.athensgame.platform.models.AccountUserDetails;
import com.athensgame.platform.services.AccountService;
import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.security.authentication.AnonymousAuthenticationToken;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContext;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.core.userdetails.UsernameNotFoundException;
import org.springframework.security.web.authentication.WebAuthenticationDetailsSource;
import org.springframework.web.filter.OncePerRequestFilter;

/**
 * Test-only filter that populates the {@link SecurityContext} without form login
 * when test authentication bypass is explicitly enabled.
 */
public class TestAuthBypassFilter extends OncePerRequestFilter {

    private final AccountService accounts;
    private final TestAuthBypassProperties properties;

    public TestAuthBypassFilter(AccountService accounts, TestAuthBypassProperties properties) {
        this.accounts = accounts;
        this.properties = properties;
    }

    @Override
    protected void doFilterInternal(
            HttpServletRequest request, HttpServletResponse response, FilterChain filterChain)
            throws ServletException, IOException {
        Authentication current = SecurityContextHolder.getContext().getAuthentication();
        if (current == null || !current.isAuthenticated() || current instanceof AnonymousAuthenticationToken) {
            String email = resolveEmail(request);
            if (email != null) {
                try {
                    AccountUserDetails user = accounts.loadUserByUsername(email);
                    var authentication = UsernamePasswordAuthenticationToken.authenticated(
                            user, null, user.getAuthorities());
                    authentication.setDetails(new WebAuthenticationDetailsSource().buildDetails(request));
                    SecurityContext context = SecurityContextHolder.createEmptyContext();
                    context.setAuthentication(authentication);
                    SecurityContextHolder.setContext(context);
                }
                catch (UsernameNotFoundException ignored) {
                    // Leave request unauthenticated so standard 401 handling applies.
                }
            }
        }
        filterChain.doFilter(request, response);
    }

    private String resolveEmail(HttpServletRequest request) {
        String headerEmail = request.getHeader(properties.headerName());
        if (headerEmail != null && !headerEmail.isBlank()) {
            return headerEmail.trim();
        }
        String defaultEmail = properties.defaultEmail();
        return defaultEmail != null && !defaultEmail.isBlank() ? defaultEmail.trim() : null;
    }
}
