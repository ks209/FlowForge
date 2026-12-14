package com.flowforge.workflow;

import jakarta.validation.constraints.NotNull;

/** The target runs after the source. After a condition, {@code branch} says for which outcome. */
public record EdgeDto(@NotNull String source, @NotNull String target, Branch branch) {

    public enum Branch { TRUE, FALSE }
}
