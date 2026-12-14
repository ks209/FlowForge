package com.flowforge.environment;

import jakarta.validation.Valid;
import jakarta.validation.constraints.AssertTrue;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import java.util.List;

public record EnvironmentInput(
        @NotBlank(message = "Enter an environment name.")
        @Size(max = 120, message = "Use 120 characters or fewer.")
        String name,
        @Size(max = 500, message = "Use 500 variables or fewer.")
        List<@Valid VariableDto> variables) {

    public EnvironmentInput {
        name = name == null ? null : name.strip();
        variables = variables == null ? List.of() : variables;
    }

    @AssertTrue(message = "Each variable name can be used only once.")
    boolean isVariableNamesUnique() {
        return variables.stream().map(VariableDto::name).distinct().count() == variables.size();
    }
}
