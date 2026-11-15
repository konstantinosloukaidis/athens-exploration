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
@Table(name = "prepared_answer_options", schema = "athens")
public class PreparedAnswerOption extends AuditedEntity {

    @Id
    @GeneratedValue(strategy = GenerationType.SEQUENCE, generator = "prepared_answer_options_id_gen")
    @SequenceGenerator(
            name = "prepared_answer_options_id_gen", sequenceName = "prepared_answer_options_id_seq",
            schema = "athens", allocationSize = 1)
    private Long id;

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
            PreparedQuestion question, int position, String text, boolean correct) {
        this.question = question;
        this.position = position;
        this.text = text;
        this.correct = correct;
    }

    public Long id() {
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
