package com.reqo.execution;

import com.reqo.storage.BaseEntity;
import com.reqo.storage.InstantMillisConverter;
import jakarta.persistence.Column;
import jakarta.persistence.Convert;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.Table;
import java.time.Instant;

/** A run of a workflow. Its creation time is when it started. */
@Entity
@Table(name = "workflow_runs")
class WorkflowRun extends BaseEntity {

    @Column(name = "workflow_id", nullable = false, updatable = false, length = 36)
    private String workflowId;

    @Column(name = "project_id", nullable = false, updatable = false, length = 36)
    private String projectId;

    @Column(name = "workflow_name", nullable = false, updatable = false, length = 120)
    private String workflowName;

    @Column(name = "environment_id", updatable = false, length = 36)
    private String environmentId;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 12)
    private RunStatus status;

    @Column
    private String message;

    /** JSON: the steps and the variables, as {@link StoredRun}. */
    @Column(nullable = false)
    private String steps;

    @Column(name = "steps_total", nullable = false)
    private int stepsTotal;

    @Column(name = "steps_passed", nullable = false)
    private int stepsPassed;

    @Column(name = "steps_failed", nullable = false)
    private int stepsFailed;

    @Convert(converter = InstantMillisConverter.class)
    @Column(name = "finished_at")
    private Instant finishedAt;

    protected WorkflowRun() {}

    WorkflowRun(String workflowId, String projectId, String workflowName, String environmentId, int stepsTotal,
            Instant now) {
        super(now);
        this.workflowId = workflowId;
        this.projectId = projectId;
        this.workflowName = workflowName;
        this.environmentId = environmentId;
        this.status = RunStatus.RUNNING;
        this.steps = "{}";
        this.stepsTotal = stepsTotal;
    }

    void finish(RunStatus status, String message, String steps, int passed, int failed, Instant now) {
        this.status = status;
        this.message = message;
        this.steps = steps;
        this.stepsPassed = passed;
        this.stepsFailed = failed;
        this.finishedAt = now;
        touch(now);
    }

    String getWorkflowId() {
        return workflowId;
    }

    String getProjectId() {
        return projectId;
    }

    String getWorkflowName() {
        return workflowName;
    }

    String getEnvironmentId() {
        return environmentId;
    }

    RunStatus getStatus() {
        return status;
    }

    String getMessage() {
        return message;
    }

    String getSteps() {
        return steps;
    }

    Instant getFinishedAt() {
        return finishedAt;
    }
}
