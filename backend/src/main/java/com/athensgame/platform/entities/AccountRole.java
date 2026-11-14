package com.athensgame.platform.entities;

import java.util.UUID;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

@Entity
@Table(name = "account_roles", schema = "athens")
public class AccountRole {

    @Id
    @Column(name = "account_id", nullable = false)
    private UUID accountId;

    @Column(name = "role", nullable = false, length = 16)
    private String role;

    protected AccountRole() {
    }

    public String role() {
        return role;
    }
}
