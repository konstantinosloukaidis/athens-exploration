package com.athensgame.platform.entities;

import java.time.LocalDateTime;
import java.util.List;

import com.fasterxml.jackson.annotation.JsonIgnore;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.OneToMany;
import jakarta.persistence.OneToOne;
import jakarta.persistence.SequenceGenerator;
import jakarta.persistence.Table;

@Entity
@Table(name = "accounts", schema = "athens")
public class Account extends AuditedEntity {

    @Id
    @GeneratedValue(strategy = GenerationType.SEQUENCE, generator = "accounts_id_gen")
    @SequenceGenerator(
            name = "accounts_id_gen", sequenceName = "accounts_id_seq",
            schema = "athens", allocationSize = 1)
    private Long id;

    @Column(name = "email", nullable = false, length = 320)
    private String email;

    @JsonIgnore
    @Column(name = "password_hash", nullable = false, length = 60)
    private String passwordHash;

    @OneToOne(mappedBy = "account", fetch = FetchType.LAZY)
    private AccountDetails details;

    @OneToMany(fetch = FetchType.LAZY)
    @JoinColumn(name = "account_id", referencedColumnName = "id", insertable = false, updatable = false)
    private List<AccountRole> roles;

    protected Account() {
    }

    public Long id() {
        return id;
    }

    public String email() {
        return email;
    }

    public String passwordHash() {
        return passwordHash;
    }

    public List<AccountRole> roles() {
        return roles;
    }

    public String username() {
        return details == null ? null : details.username();
    }

    public LocalDateTime createdAt() {
        return createdDate();
    }

    @Override
    public String toString() {
        return "Account[id=" + id + ", email=" + email + ", passwordHash=<redacted>]";
    }
}
