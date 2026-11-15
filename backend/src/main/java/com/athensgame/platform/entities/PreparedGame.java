package com.athensgame.platform.entities;

import java.util.ArrayList;
import java.util.List;
import java.util.Set;
import java.util.stream.Collectors;

import com.athensgame.platform.models.enums.GameMode;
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
@Table(name = "prepared_games", schema = "athens")
public class PreparedGame extends AuditedEntity {

    @Id
    @GeneratedValue(strategy = GenerationType.SEQUENCE, generator = "prepared_games_id_gen")
    @SequenceGenerator(
            name = "prepared_games_id_gen", sequenceName = "prepared_games_id_seq",
            schema = "athens", allocationSize = 1)
    private Long id;

    @Column(name = "version", nullable = false)
    private int version;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "mode_id", nullable = false)
    private Mode mode;

    @Column(name = "title", nullable = false, length = 200)
    private String title;

    @Column(name = "description", nullable = false)
    private String description;

    @Column(name = "available", nullable = false)
    private boolean available;

    @Column(name = "demo", nullable = false)
    private boolean demo;

    @Column(name = "premium", nullable = false)
    private boolean premium;

    @OneToMany(mappedBy = "game", cascade = CascadeType.ALL, orphanRemoval = true)
    @OrderBy("position ASC")
    private List<PreparedThread> threads = new ArrayList<>();

    @OneToMany(mappedBy = "game", cascade = CascadeType.ALL, orphanRemoval = true)
    @OrderBy("position ASC")
    private List<PreparedQuestion> questions = new ArrayList<>();

    protected PreparedGame() {
    }

    public PreparedGame(
            int version, Mode mode, String title,
            String description, boolean available, boolean demo) {
        this.version = version;
        this.mode = mode;
        this.title = title;
        this.description = description;
        this.available = available;
        this.demo = demo;
    }

    public void addThread(PreparedThread thread) {
        threads.add(thread);
    }

    public void addQuestion(PreparedQuestion question) {
        questions.add(question);
    }

    public Long id() {
        return id;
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

    public String title() {
        return title;
    }

    public String description() {
        return description;
    }

    public boolean available() {
        return available;
    }

    public boolean demo() {
        return demo;
    }

    public boolean premium() {
        return premium;
    }

    public List<PreparedThread> threads() {
        return threads;
    }

    public List<PreparedQuestion> questions() {
        return questions;
    }

    public boolean isComplete() {
        if (id == null || version < 1 || mode == null
                || !text(title) || !text(description)) {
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
        Set<Long> locationIds = locations.stream().map(PreparedLocation::id).collect(Collectors.toSet());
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

    private boolean validCityQuestion(PreparedQuestion question, Set<Long> locationIds) {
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
