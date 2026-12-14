package com.flowforge.environment;

import com.flowforge.storage.BaseEntity;
import jakarta.persistence.CollectionTable;
import jakarta.persistence.Column;
import jakarta.persistence.ElementCollection;
import jakarta.persistence.Entity;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.OrderColumn;
import jakarta.persistence.Table;
import java.time.Instant;
import java.util.ArrayList;
import java.util.List;

@Entity
@Table(name = "environments")
class Environment extends BaseEntity {

    @Column(name = "project_id", nullable = false, updatable = false, length = 36)
    private String projectId;

    @Column(nullable = false, length = 120)
    private String name;

    @ElementCollection
    @CollectionTable(name = "environment_variables", joinColumns = @JoinColumn(name = "environment_id"))
    @OrderColumn(name = "position")
    private List<EnvironmentVariable> variables = new ArrayList<>();

    protected Environment() {}

    Environment(String projectId, String name, List<EnvironmentVariable> variables, Instant now) {
        super(now);
        this.projectId = projectId;
        this.name = name;
        this.variables.addAll(variables);
    }

    void update(String name, List<EnvironmentVariable> variables, Instant now) {
        this.name = name;
        this.variables.clear();
        this.variables.addAll(variables);
        touch(now);
    }

    String getProjectId() {
        return projectId;
    }

    String getName() {
        return name;
    }

    List<EnvironmentVariable> getVariables() {
        return variables;
    }
}
