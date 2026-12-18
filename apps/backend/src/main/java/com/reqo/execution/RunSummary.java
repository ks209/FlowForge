package com.reqo.execution;

import java.time.Instant;

/** A run in the list, without its steps. */
public record RunSummary(String id, String workflowId, String workflowName, String environmentId, RunStatus status,
        String message, int stepsTotal, int stepsPassed, int stepsFailed, Instant startedAt, Instant finishedAt) {}
