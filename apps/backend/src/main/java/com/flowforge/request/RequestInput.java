package com.flowforge.request;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

public record RequestInput(
        @NotBlank(message = "Enter a request name.")
        @Size(max = 120, message = "Use 120 characters or fewer.")
        String name,
        @NotNull @Valid RequestDefinition definition) {

    public RequestInput {
        name = name == null ? null : name.strip();
    }
}
