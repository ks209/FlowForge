package com.flowforge.project;

import java.time.Instant;

public record ProjectResponse(String id, String name, String description, Instant createdAt, Instant updatedAt) {

    static ProjectResponse from(Project project) {
        return new ProjectResponse(project.getId(), project.getName(), project.getDescription(),
                project.getCreatedAt(), project.getUpdatedAt());
    }
}
