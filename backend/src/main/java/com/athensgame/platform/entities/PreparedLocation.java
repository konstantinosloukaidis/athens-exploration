package com.athensgame.platform.entities;

import java.util.UUID;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;

@Entity
@Table(name = "prepared_locations", schema = "athens")
public class PreparedLocation {

    @Id
    private UUID id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "game_id", nullable = false)
    private PreparedGame game;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "thread_id", nullable = false)
    private PreparedThread thread;

    @Column(name = "position", nullable = false)
    private int position;

    @Column(name = "latitude", nullable = false)
    private double latitude;

    @Column(name = "longitude", nullable = false)
    private double longitude;

    @Column(name = "arrival_radius_meters", nullable = false)
    private int arrivalRadiusMeters;

    @Column(name = "clue_en", nullable = false)
    private String clueEn;

    @Column(name = "clue_el", nullable = false)
    private String clueEl;

    @Column(name = "site_validated", nullable = false)
    private boolean siteValidated;

    protected PreparedLocation() {
    }

    public PreparedLocation(
            UUID id, PreparedThread thread, int position, double latitude, double longitude,
            int arrivalRadiusMeters, String clueEn, String clueEl, boolean siteValidated) {
        this.id = id;
        this.game = thread.game();
        this.thread = thread;
        this.position = position;
        this.latitude = latitude;
        this.longitude = longitude;
        this.arrivalRadiusMeters = arrivalRadiusMeters;
        this.clueEn = clueEn;
        this.clueEl = clueEl;
        this.siteValidated = siteValidated;
    }

    public UUID id() {
        return id;
    }

    public PreparedGame game() {
        return game;
    }

    public PreparedThread thread() {
        return thread;
    }

    public int position() {
        return position;
    }

    public double latitude() {
        return latitude;
    }

    public double longitude() {
        return longitude;
    }

    public int arrivalRadiusMeters() {
        return arrivalRadiusMeters;
    }

    public String clueEn() {
        return clueEn;
    }

    public String clueEl() {
        return clueEl;
    }

    public boolean siteValidated() {
        return siteValidated;
    }

    public boolean isComplete() {
        return position > 0 && Double.isFinite(latitude) && latitude >= -90 && latitude <= 90
                && Double.isFinite(longitude) && longitude >= -180 && longitude <= 180
                && arrivalRadiusMeters > 0 && PreparedGame.text(clueEn) && PreparedGame.text(clueEl);
    }
}
