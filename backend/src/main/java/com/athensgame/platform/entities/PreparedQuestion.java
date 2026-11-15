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
@Table(name = "prepared_questions", schema = "athens")
public class PreparedQuestion extends AuditedEntity {

    @Id
    @GeneratedValue(strategy = GenerationType.SEQUENCE, generator = "prepared_questions_id_gen")
    @SequenceGenerator(
            name = "prepared_questions_id_gen", sequenceName = "prepared_questions_id_seq",
            schema = "athens", allocationSize = 1)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "game_id", nullable = false)
    private PreparedGame game;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "location_id")
    private PreparedLocation location;

    @Column(name = "position", nullable = false)
    private int position;

    @Column(name = "prompt", nullable = false)
    private String prompt;

    @Column(name = "answer", nullable = false)
    private String answer;

    @Column(name = "explanation", nullable = false)
    private String explanation;

    @Column(name = "provenance", nullable = false)
    private String provenance;

    @OneToMany(mappedBy = "question", cascade = CascadeType.ALL, orphanRemoval = true)
    @OrderBy("position ASC")
    private List<PreparedAnswerOption> answerOptions = new ArrayList<>();

    protected PreparedQuestion() {
    }

    public PreparedQuestion(
            PreparedGame game, PreparedLocation location, int position,
            String prompt, String answer, String explanation, String provenance) {
        this.game = game;
        this.location = location;
        this.position = position;
        this.prompt = prompt;
        this.answer = answer;
        this.explanation = explanation;
        this.provenance = provenance;
    }

    public void addAnswerOption(PreparedAnswerOption option) {
        answerOptions.add(option);
    }

    public Long id() {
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

    public String prompt() {
        return prompt;
    }

    public String answer() {
        return answer;
    }

    public String explanation() {
        return explanation;
    }

    public String provenance() {
        return provenance;
    }

    public List<PreparedAnswerOption> answerOptions() {
        return answerOptions;
    }

    public boolean isComplete() {
        if (position < 1 || !PreparedGame.text(prompt)
                || !PreparedGame.text(answer)
                || !PreparedGame.text(explanation)
                || !PreparedGame.text(provenance)
                || answerOptions.size() < 2) {
            return false;
        }
        List<PreparedAnswerOption> correct = answerOptions.stream()
                .filter(PreparedAnswerOption::correct).toList();
        return correct.size() == 1
                && correct.getFirst().isComplete()
                && answer.equals(correct.getFirst().text())
                && answerOptions.stream().allMatch(PreparedAnswerOption::isComplete);
    }
}
