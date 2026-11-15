package com.athensgame.platform.entities;

import java.util.ArrayList;
import java.util.List;

import jakarta.persistence.CascadeType;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.OneToMany;
import jakarta.persistence.OrderBy;
import jakarta.persistence.SequenceGenerator;
import jakarta.persistence.Table;

@Entity
@Table(name = "prepared_threads", schema = "athens")
public class PreparedThread extends AuditedEntity {

    @Id
    @GeneratedValue(strategy = GenerationType.SEQUENCE, generator = "prepared_threads_id_gen")
    @SequenceGenerator(
            name = "prepared_threads_id_gen", sequenceName = "prepared_threads_id_seq",
            schema = "athens", allocationSize = 1)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "game_id", nullable = false)
    private PreparedGame game;

    @Column(name = "position", nullable = false)
    private int position;

    @OneToMany(mappedBy = "thread", cascade = CascadeType.ALL, orphanRemoval = true)
    @OrderBy("position ASC")
    private List<PreparedLocation> locations = new ArrayList<>();

    protected PreparedThread() {
    }

    public PreparedThread(PreparedGame game, int position) {
        this.game = game;
        this.position = position;
    }

    public void addLocation(PreparedLocation location) {
        locations.add(location);
    }

    public Long id() {
        return id;
    }

    public PreparedGame game() {
        return game;
    }

    public int position() {
        return position;
    }

    public List<PreparedLocation> locations() {
        return locations;
    }
}
