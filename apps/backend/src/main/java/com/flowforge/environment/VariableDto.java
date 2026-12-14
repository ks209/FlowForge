package com.flowforge.environment;

import com.flowforge.common.variables.VariableInterpolator;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

/** @param value null in a response when a stored secret can no longer be decrypted */
public record VariableDto(
        @NotNull(message = "Enter a variable name.")
        @Size(max = 120, message = "Use 120 characters or fewer.")
        @Pattern(regexp = VariableInterpolator.NAME_PATTERN,
                message = "Start names with a letter, then use letters, digits, dots, dashes or underscores.")
        String name,
        String value,
        boolean secret) {}
