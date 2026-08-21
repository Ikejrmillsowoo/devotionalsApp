package com.example.devotionals.entity;

import com.example.devotionals.entity.enums.Channel;
import com.example.devotionals.entity.enums.ReminderStatus;
import jakarta.persistence.*;
import lombok.*;
import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.type.SqlTypes;
import java.time.OffsetDateTime;
import java.util.UUID;

@Entity
@Table(name = "reminders")
@Getter @Setter @NoArgsConstructor
public class Reminder {

    @Id
    private UUID id;

    @Column(name = "user_id", nullable = false)
    private UUID userId;

    @Column(name = "lesson_id", nullable = false)
    private UUID lessonId;

    @Column(name = "scheduled_at", nullable = false)
    private OffsetDateTime scheduledAt;

    // channel/status are native Postgres enum columns (reminder_channel, reminder_status).
    // @JdbcTypeCode(NAMED_ENUM) + the columnDefinition (used only as the PG type name here,
    // since ddl-auto is none) makes Hibernate bind these as the correct PG enum type instead
    // of varchar, which Postgres won't implicitly compare/assign against a custom enum type.
    @Enumerated(EnumType.STRING)
    @JdbcTypeCode(SqlTypes.NAMED_ENUM)
    @Column(nullable = false, columnDefinition = "reminder_channel")
    private Channel channel;

    @Column(nullable = false)
    private String title;

    @Column(nullable = false, columnDefinition = "text")
    private String message;

    @Column(name = "supporting_reference")
    private String supportingReference;

    @Enumerated(EnumType.STRING)
    @JdbcTypeCode(SqlTypes.NAMED_ENUM)
    @Column(nullable = false, columnDefinition = "reminder_status")
    private ReminderStatus status = ReminderStatus.PENDING;

    @Column(name = "sent_at")
    private OffsetDateTime sentAt;

    @Column(name = "error_message", columnDefinition = "text")
    private String errorMessage;
}