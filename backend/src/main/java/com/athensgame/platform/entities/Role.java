package com.athensgame.platform.entities;


import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.SequenceGenerator;
import jakarta.persistence.Table;

@Entity
@Table(name = "roles", schema = "athens")
public class Role extends AuditedEntity {

    @Id
    @GeneratedValue(strategy = GenerationType.SEQUENCE, generator = "roles_id_gen")
    @SequenceGenerator(
            name = "roles_id_gen", sequenceName = "roles_id_seq",
            schema = "athens", allocationSize = 1)
    private Long id;

    @Column(name = "name", nullable = false, unique = true, length = 20)
    private String name;

    protected Role() {
    }

    public Long id() {
        return id;
    }

    public String name() {
        return name;
    }
}
