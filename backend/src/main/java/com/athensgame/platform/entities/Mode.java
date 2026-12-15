package com.athensgame.platform.entities;


import com.athensgame.platform.models.enums.GameMode;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.SequenceGenerator;
import jakarta.persistence.Table;

@Entity
@Table(name = "game_modes", schema = "athens")
public class Mode extends AuditedEntity {

    @Id
    @GeneratedValue(strategy = GenerationType.SEQUENCE, generator = "game_modes_id_gen")
    @SequenceGenerator(
            name = "game_modes_id_gen", sequenceName = "game_modes_id_seq",
            schema = "athens", allocationSize = 1)
    private Long id;

    @Column(name = "name", nullable = false, unique = true, length = 20)
    private String name;

    protected Mode() {
    }

    public Long id() {
        return id;
    }

    public String name() {
        return name;
    }

    public GameMode gameMode() {
        return GameMode.valueOf(name);
    }
}
