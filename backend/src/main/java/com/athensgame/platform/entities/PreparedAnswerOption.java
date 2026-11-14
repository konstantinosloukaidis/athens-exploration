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
@Table(name = "prepared_answer_options", schema = "athens")
public class PreparedAnswerOption {

    @Id
    private UUID id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "question_id", nullable = false)
    private PreparedQuestion question;

    @Column(name = "position", nullable = false)
    private int position;

    @Column(name = "text", nullable = false)
    private String text;

    @Column(name = "correct", nullable = false)
    private boolean correct;

    protected PreparedAnswerOption() {
    }

    public PreparedAnswerOption(
            UUID id, PreparedQuestion question, int position, String text, boolean correct) {
        this.id = id;
        this.question = question;
        this.position = position;
        this.text = text;
        this.correct = correct;
    }

    public UUID id() {
        return id;
    }

    public PreparedQuestion question() {
        return question;
    }

    public int position() {
        return position;
    }

    public String text() {
        return text;
    }

    public boolean correct() {
        return correct;
    }

    public boolean isComplete() {
        return position > 0 && PreparedGame.text(text);
    }
}
