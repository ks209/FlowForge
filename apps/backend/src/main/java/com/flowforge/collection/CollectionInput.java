package com.flowforge.collection;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record CollectionInput(
        @NotBlank(message = "Enter a collection name.")
        @Size(max = 120, message = "Use 120 characters or fewer.")
        String name) {

    public CollectionInput {
        name = name == null ? null : name.strip();
    }
}
