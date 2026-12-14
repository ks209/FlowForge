package com.flowforge.workflow;

import jakarta.persistence.Column;
import jakarta.persistence.Embeddable;

/** @param config JSON of a {@link NodeConfig} */
@Embeddable
record WorkflowNode(
        @Column(name = "node_id", nullable = false, length = 36) String nodeId,
        @Column(nullable = false, length = 30) String type,
        @Column(nullable = false, length = 120) String name,
        @Column(nullable = false) int x,
        @Column(nullable = false) int y,
        @Column(nullable = false, columnDefinition = "TEXT") String config) {}
