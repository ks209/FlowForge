package com.flowforge.environment;

import jakarta.persistence.Column;
import jakarta.persistence.Embeddable;

/** @param value the stored value, which is encrypted when {@code secret} is true */
@Embeddable
record EnvironmentVariable(
        @Column(nullable = false, length = 120) String name,
        @Column(name = "value", nullable = false, columnDefinition = "TEXT") String value,
        @Column(nullable = false) boolean secret) {}
