package com.athensgame.platform.entities;


import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.SequenceGenerator;
import jakarta.persistence.Table;

@Entity
@Table(name = "prepared_locations", schema = "athens")
public class PreparedLocation extends AuditedEntity {

    @Id
    @GeneratedValue(strategy = GenerationType.SEQUENCE, generator = "prepared_locations_id_gen")
    @SequenceGenerator(
            name = "prepared_locations_id_gen", sequenceName = "prepared_locations_id_seq",
            schema = "athens", allocationSize = 1)
    private Long id;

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

    @Column(name = "clue", nullable = false)
    private String clue;

    @Column(name = "site_validated", nullable = false)
    private boolean siteValidated;

    protected PreparedLocation() {
    }

    public PreparedLocation(
            PreparedThread thread, int position, double latitude, double longitude,
            int arrivalRadiusMeters, String clue, boolean siteValidated) {
        this.game = thread.game();
        this.thread = thread;
        this.position = position;
        this.latitude = latitude;
        this.longitude = longitude;
        this.arrivalRadiusMeters = arrivalRadiusMeters;
        this.clue = clue;
        this.siteValidated = siteValidated;
    }

    public Long id() {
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

    public String clue() {
        return clue;
    }

    public boolean siteValidated() {
        return siteValidated;
    }

    public boolean isComplete() {
        return position > 0 && Double.isFinite(latitude) && latitude >= -90 && latitude <= 90
                && Double.isFinite(longitude) && longitude >= -180 && longitude <= 180
                && arrivalRadiusMeters > 0 && PreparedGame.text(clue);
    }
}
