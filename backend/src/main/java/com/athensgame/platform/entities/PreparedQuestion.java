package com.athensgame.platform.entities;

import java.util.ArrayList;
import java.util.List;
import java.util.UUID;

import jakarta.persistence.CascadeType;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.OneToMany;
import jakarta.persistence.OrderBy;
import jakarta.persistence.Table;

@Entity
@Table(name = "prepared_questions", schema = "athens")
public class PreparedQuestion {

    @Id
    private UUID id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "game_id", nullable = false)
    private PreparedGame game;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "location_id")
    private PreparedLocation location;

    @Column(name = "position", nullable = false)
    private int position;

    @Column(name = "prompt_en", nullable = false)
    private String promptEn;

    @Column(name = "prompt_el", nullable = false)
    private String promptEl;

    @Column(name = "answer_en", nullable = false)
    private String answerEn;

    @Column(name = "answer_el", nullable = false)
    private String answerEl;

    @Column(name = "explanation_en", nullable = false)
    private String explanationEn;

    @Column(name = "explanation_el", nullable = false)
    private String explanationEl;

    @Column(name = "provenance_en", nullable = false)
    private String provenanceEn;

    @Column(name = "provenance_el", nullable = false)
    private String provenanceEl;

    @OneToMany(mappedBy = "question", cascade = CascadeType.ALL, orphanRemoval = true)
    @OrderBy("position ASC")
    private List<PreparedAnswerOption> answerOptions = new ArrayList<>();

    protected PreparedQuestion() {
    }

    public PreparedQuestion(
            UUID id, PreparedGame game, PreparedLocation location, int position,
            String promptEn, String promptEl, String answerEn, String answerEl,
            String explanationEn, String explanationEl, String provenanceEn, String provenanceEl) {
        this.id = id;
        this.game = game;
        this.location = location;
        this.position = position;
        this.promptEn = promptEn;
        this.promptEl = promptEl;
        this.answerEn = answerEn;
        this.answerEl = answerEl;
        this.explanationEn = explanationEn;
        this.explanationEl = explanationEl;
        this.provenanceEn = provenanceEn;
        this.provenanceEl = provenanceEl;
    }

    public void addAnswerOption(PreparedAnswerOption option) {
        answerOptions.add(option);
    }

    public UUID id() {
        return id;
    }

    public PreparedGame game() {
        return game;
    }

    public PreparedLocation location() {
        return location;
    }

    public int position() {
        return position;
    }

    public String promptEn() {
        return promptEn;
    }

    public String promptEl() {
        return promptEl;
    }

    public String answerEn() {
        return answerEn;
    }

    public String answerEl() {
        return answerEl;
    }

    public String explanationEn() {
        return explanationEn;
    }

    public String explanationEl() {
        return explanationEl;
    }

    public String provenanceEn() {
        return provenanceEn;
    }

    public String provenanceEl() {
        return provenanceEl;
    }

    public List<PreparedAnswerOption> answerOptions() {
        return answerOptions;
    }

    public boolean isComplete() {
        if (position < 1 || !PreparedGame.text(promptEn) || !PreparedGame.text(promptEl)
                || !PreparedGame.text(answerEn) || !PreparedGame.text(answerEl)
                || !PreparedGame.text(explanationEn) || !PreparedGame.text(explanationEl)
                || !PreparedGame.text(provenanceEn) || !PreparedGame.text(provenanceEl)
                || answerOptions.size() < 2) {
            return false;
        }
        List<PreparedAnswerOption> correct = answerOptions.stream()
                .filter(PreparedAnswerOption::correct).toList();
        return correct.size() == 1
                && correct.getFirst().isComplete()
                && answerEn.equals(correct.getFirst().textEn())
                && answerEl.equals(correct.getFirst().textEl())
                && answerOptions.stream().allMatch(PreparedAnswerOption::isComplete);
    }
}
