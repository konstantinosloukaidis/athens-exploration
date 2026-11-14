package com.athensgame.platform.entities;

import java.util.ArrayList;
import java.util.List;
import java.util.Set;
import java.util.UUID;
import java.util.stream.Collectors;

import com.athensgame.platform.models.enums.GameMode;
import jakarta.persistence.CascadeType;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.OneToMany;
import jakarta.persistence.OrderBy;
import jakarta.persistence.PostLoad;
import jakarta.persistence.PostPersist;
import jakarta.persistence.Table;
import jakarta.persistence.Transient;
import org.springframework.data.domain.Persistable;

@Entity
@Table(name = "prepared_games", schema = "athens")
public class PreparedGame implements Persistable<UUID> {

    @Id
    private UUID id;

    @Transient
    private boolean newEntity = true;

    @Column(name = "version", nullable = false)
    private int version;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "mode_id", nullable = false)
    private Mode mode;

    @Column(name = "title_en", nullable = false, length = 200)
    private String titleEn;

    @Column(name = "title_el", nullable = false, length = 200)
    private String titleEl;

    @Column(name = "description_en", nullable = false)
    private String descriptionEn;

    @Column(name = "description_el", nullable = false)
    private String descriptionEl;

    @Column(name = "available", nullable = false)
    private boolean available;

    @Column(name = "demo", nullable = false)
    private boolean demo;

    @OneToMany(mappedBy = "game", cascade = CascadeType.ALL, orphanRemoval = true)
    @OrderBy("position ASC")
    private List<PreparedThread> threads = new ArrayList<>();

    @OneToMany(mappedBy = "game", cascade = CascadeType.ALL, orphanRemoval = true)
    @OrderBy("position ASC")
    private List<PreparedQuestion> questions = new ArrayList<>();

    protected PreparedGame() {
    }

    public PreparedGame(
            UUID id, int version, Mode mode, String titleEn, String titleEl,
            String descriptionEn, String descriptionEl, boolean available, boolean demo) {
        this.id = id;
        this.version = version;
        this.mode = mode;
        this.titleEn = titleEn;
        this.titleEl = titleEl;
        this.descriptionEn = descriptionEn;
        this.descriptionEl = descriptionEl;
        this.available = available;
        this.demo = demo;
    }

    public void addThread(PreparedThread thread) {
        threads.add(thread);
    }

    public void addQuestion(PreparedQuestion question) {
        questions.add(question);
    }

    public UUID id() {
        return id;
    }

    @Override
    public UUID getId() {
        return id;
    }

    @Override
    public boolean isNew() {
        return newEntity;
    }

    @PostLoad
    @PostPersist
    private void markNotNew() {
        newEntity = false;
    }

    public int version() {
        return version;
    }

    public GameMode mode() {
        return GameMode.valueOf(mode.name());
    }

    public Mode modeReference() {
        return mode;
    }

    public String titleEn() {
        return titleEn;
    }

    public String titleEl() {
        return titleEl;
    }

    public String descriptionEn() {
        return descriptionEn;
    }

    public String descriptionEl() {
        return descriptionEl;
    }

    public boolean available() {
        return available;
    }

    public boolean demo() {
        return demo;
    }

    public List<PreparedThread> threads() {
        return threads;
    }

    public List<PreparedQuestion> questions() {
        return questions;
    }

    public boolean isComplete() {
        if (id == null || version < 1 || mode == null
                || !text(titleEn) || !text(titleEl)
                || !text(descriptionEn) || !text(descriptionEl)) {
            return false;
        }
        if (questions.isEmpty() || questions.stream().anyMatch(question -> !question.isComplete())) {
            return false;
        }
        if (mode().equals(GameMode.MUSEUM)) {
            return threads.isEmpty() && questions.size() == 5
                    && questions.stream().allMatch(question -> question.location() == null);
        }
        List<PreparedLocation> locations = threads.stream()
                .flatMap(thread -> thread.locations().stream())
                .toList();
        Set<UUID> locationIds = locations.stream().map(PreparedLocation::id).collect(Collectors.toSet());
        return mode().equals(GameMode.CITY)
                && threads.size() == 2
                && threads.get(0).position() == 1
                && threads.get(1).position() == 2
                && threads.get(0).locations().size() == 2
                && threads.get(1).locations().size() == 1
                && locations.stream().allMatch(location -> location.isComplete() && (demo || location.siteValidated()))
                && questions.stream().allMatch(question -> validCityQuestion(question, locationIds))
                && locations.stream().allMatch(location -> questions.stream().anyMatch(question ->
                        question.location() != null && location.id().equals(question.location().id())));
    }

    private boolean validCityQuestion(PreparedQuestion question, Set<UUID> locationIds) {
        PreparedLocation location = question.location();
        return question.game() != null && id.equals(question.game().id())
                && location != null && location.isComplete()
                && location.game() != null && id.equals(location.game().id())
                && location.thread() != null && location.thread().game() != null
                && id.equals(location.thread().game().id())
                && locationIds.contains(location.id());
    }

    static boolean text(String value) {
        return value != null && !value.isBlank();
    }
}
