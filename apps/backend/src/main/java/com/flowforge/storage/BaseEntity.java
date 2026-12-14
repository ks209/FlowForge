package com.flowforge.storage;

import jakarta.persistence.Column;
import jakarta.persistence.Convert;
import jakarta.persistence.Id;
import jakarta.persistence.MappedSuperclass;
import jakarta.persistence.PostLoad;
import jakarta.persistence.PostPersist;
import jakarta.persistence.Transient;
import java.time.Instant;
import java.util.UUID;
import org.springframework.data.domain.Persistable;

/** An entity with an application-assigned UUID and creation and update times. */
@MappedSuperclass
public abstract class BaseEntity implements Persistable<String> {

    @Id
    @Column(length = 36)
    private String id;

    @Convert(converter = InstantMillisConverter.class)
    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt;

    @Convert(converter = InstantMillisConverter.class)
    @Column(name = "updated_at", nullable = false)
    private Instant updatedAt;

    // The id is assigned here, not by the database, so Spring Data needs telling that this is an insert.
    @Transient
    private boolean persisted;

    protected BaseEntity() {}

    protected BaseEntity(Instant now) {
        this.id = UUID.randomUUID().toString();
        this.createdAt = now;
        this.updatedAt = now;
    }

    @PostLoad
    @PostPersist
    void markPersisted() {
        this.persisted = true;
    }

    protected void touch(Instant now) {
        this.updatedAt = now;
    }

    @Override
    public String getId() {
        return id;
    }

    @Override
    public boolean isNew() {
        return !persisted;
    }

    public Instant getCreatedAt() {
        return createdAt;
    }

    public Instant getUpdatedAt() {
        return updatedAt;
    }
}
