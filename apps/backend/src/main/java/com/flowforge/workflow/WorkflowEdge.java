package com.flowforge.workflow;

import jakarta.persistence.Column;
import jakarta.persistence.Embeddable;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;

@Embeddable
record WorkflowEdge(
        @Column(name = "source_id", nullable = false, length = 36) String sourceId,
        @Column(name = "target_id", nullable = false, length = 36) String targetId,
        @Enumerated(EnumType.STRING) @Column(length = 5, columnDefinition = "VARCHAR(5)") EdgeDto.Branch branch) {}
