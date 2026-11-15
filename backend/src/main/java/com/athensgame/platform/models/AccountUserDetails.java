package com.athensgame.platform.models;

import java.io.Serializable;
import java.util.List;

import org.springframework.security.core.GrantedAuthority;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.userdetails.UserDetails;

// Serialized in HTTP sessions; package/class changes require a session migration.
public record AccountUserDetails(Long id, String email, String passwordHash, List<String> roles, String username)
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
        return username;
    }

    @Override
    public String toString() {
        return "AccountUserDetails[id=" + id + ", email=" + email + ", passwordHash=<redacted>]";
    }
}
