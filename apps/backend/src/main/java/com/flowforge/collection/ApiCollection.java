package com.flowforge.collection;

import com.flowforge.storage.BaseEntity;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Table;
import java.time.Instant;

@Entity
@Table(name = "api_collections")
class ApiCollection extends BaseEntity {

    @Column(name = "project_id", nullable = false, updatable = false, length = 36)
    private String projectId;

    @Column(nullable = false, length = 120)
    private String name;

    protected ApiCollection() {}

    ApiCollection(String projectId, String name, Instant now) {
        super(now);
        this.projectId = projectId;
        this.name = name;
    }

    void rename(String name, Instant now) {
        this.name = name;
        touch(now);
    }

    String getProjectId() {
        return projectId;
    }

    String getName() {
        return name;
    }
}
