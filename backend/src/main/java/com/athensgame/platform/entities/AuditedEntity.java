package com.athensgame.platform.entities;

import java.time.LocalDateTime;

import jakarta.persistence.Column;
import jakarta.persistence.MappedSuperclass;

@MappedSuperclass
public abstract class AuditedEntity {

    @Column(name = "active", nullable = false)
    private boolean active = true;

    @Column(name = "created_date", nullable = false, insertable = false, updatable = false)
    private LocalDateTime createdDate;

    @Column(name = "created_by", nullable = false, length = 50, insertable = false, updatable = false)
    private String createdBy;

    @Column(name = "last_modified_date")
    private LocalDateTime lastModifiedDate;

    @Column(name = "last_modified_by", length = 50)
    private String lastModifiedBy;

    public boolean active() {
        return active;
    }

    protected void active(boolean active) {
        this.active = active;
    }

    protected LocalDateTime createdDate() {
        return createdDate;
    }
}
