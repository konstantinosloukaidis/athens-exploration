package com.athensgame.platform.entities;

import java.util.UUID;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

@Entity
@Table(name = "game_modes", schema = "athens")
public class Mode {

    @Id
    private UUID id;

    @Column(name = "name", nullable = false, unique = true, length = 20)
    private String name;

    protected Mode() {
    }

    public UUID id() {
        return id;
    }

    public String name() {
        return name;
    }
}
