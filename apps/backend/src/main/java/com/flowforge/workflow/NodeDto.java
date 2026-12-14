package com.flowforge.workflow;

import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

/** A step and its place on the canvas. An empty name means that it is shown by its kind. */
public record NodeDto(
        @NotNull @Pattern(regexp = "[A-Za-z0-9-]{1,36}", message = "The step id is not valid.") String id,
        @Size(max = 120, message = "Use 120 characters or fewer.") String name,
        int x,
        int y,
        @NotNull NodeConfig config) {

    public NodeDto {
        name = name == null ? "" : name.strip();
    }
}
