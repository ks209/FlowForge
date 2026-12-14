package com.flowforge.project;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

/** Text is trimmed before validation, so the limits apply to what is stored. */
public record CreateProjectRequest(
        @NotBlank(message = "Enter a project name.")
        @Size(max = 120, message = "Use 120 characters or fewer.")
        String name,
        @Size(max = 2000, message = "Use 2000 characters or fewer.")
        String description) {

    public CreateProjectRequest {
        name = name == null ? null : name.strip();
        description = description == null ? "" : description.strip();
    }
}
