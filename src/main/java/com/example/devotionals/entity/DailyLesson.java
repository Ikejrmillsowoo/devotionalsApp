package com.example.devotionals.entity;

import jakarta.persistence.*;
import lombok.*;
import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.type.SqlTypes;
import java.time.LocalDate;
import java.time.OffsetDateTime;
import java.util.UUID;

@Entity
@Table(name = "daily_lessons",
        uniqueConstraints = @UniqueConstraint(columnNames = {"user_id","lesson_date"}))
@Getter @Setter @NoArgsConstructor
public class DailyLesson {

    @Id
    private UUID id;

    @Column(name = "user_id", nullable = false)
    private UUID userId;

    @Column(name = "lesson_date", nullable = false)
    private LocalDate lessonDate;

    @Column(nullable = false)
    private String theme;

    @Column(name = "primary_reference", nullable = false)
    private String primaryReference;

    @Column(nullable = false, columnDefinition = "text")
    private String summary;

    // These fields hold pre-serialized JSON text stored in native jsonb columns.
    // @JdbcTypeCode(SqlTypes.JSON) is required so Hibernate binds them as jsonb instead of
    // varchar, which Postgres won't implicitly cast on insert/update.
    @JdbcTypeCode(SqlTypes.JSON)
    @Column(columnDefinition = "jsonb", nullable = false)
    private String bullets = "[]";

    @JdbcTypeCode(SqlTypes.JSON)
    @Column(name = "reflection_questions", columnDefinition = "jsonb", nullable = false)
    private String reflectionQuestions = "[]";

    @Column(columnDefinition = "text")
    private String prayer;

    @Column(name = "action_step", columnDefinition = "text")
    private String actionStep;

    @JdbcTypeCode(SqlTypes.JSON)
    @Column(name = "supporting_references", columnDefinition = "jsonb", nullable = false)
    private String supportingReferences = "[]";

    @Column(name = "created_at", nullable = false)
    private OffsetDateTime createdAt = OffsetDateTime.now();
}