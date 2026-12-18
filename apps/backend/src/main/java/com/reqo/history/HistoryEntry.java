package com.reqo.history;

import com.reqo.storage.BaseEntity;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Table;
import java.time.Instant;

/** A request sent from the API client. Its creation time is when it was sent. */
@Entity
@Table(name = "request_history")
class HistoryEntry extends BaseEntity {

    @Column(name = "project_id", updatable = false, length = 36)
    private String projectId;

    @Column(name = "request_id", updatable = false, length = 36)
    private String requestId;

    @Column(name = "environment_id", updatable = false, length = 36)
    private String environmentId;

    @Column(nullable = false, updatable = false, length = 120)
    private String name;

    @Column(nullable = false, updatable = false, length = 10)
    private String method;

    @Column(nullable = false, updatable = false, length = 8000)
    private String url;

    @Column(nullable = false, updatable = false)
    private String definition;

    @Column(updatable = false)
    private Integer status;

    @Column(name = "error_code", updatable = false, length = 40)
    private String errorCode;

    @Column(name = "error_message", updatable = false)
    private String errorMessage;

    @Column(updatable = false)
    private String response;

    @Column(name = "duration_ms", updatable = false)
    private Long durationMs;

    @Column(name = "size_bytes", updatable = false)
    private Long sizeBytes;

    protected HistoryEntry() {}

    HistoryEntry(Sent sent, Instant now) {
        super(now);
        this.projectId = sent.projectId();
        this.requestId = sent.requestId();
        this.environmentId = sent.environmentId();
        this.name = sent.name();
        this.method = sent.method();
        this.url = sent.url();
        this.definition = sent.definition();
        this.status = sent.status();
        this.errorCode = sent.errorCode();
        this.errorMessage = sent.errorMessage();
        this.response = sent.response();
        this.durationMs = sent.durationMs();
        this.sizeBytes = sent.sizeBytes();
    }

    /** The stored form of a request and what came back. JSON fields are already written. */
    record Sent(String projectId, String requestId, String environmentId, String name, String method, String url,
            String definition, Integer status, String errorCode, String errorMessage, String response,
            Long durationMs, Long sizeBytes) {}

    String getProjectId() {
        return projectId;
    }

    String getRequestId() {
        return requestId;
    }

    String getEnvironmentId() {
        return environmentId;
    }

    String getName() {
        return name;
    }

    String getMethod() {
        return method;
    }

    String getUrl() {
        return url;
    }

    String getDefinition() {
        return definition;
    }

    String getErrorCode() {
        return errorCode;
    }

    String getErrorMessage() {
        return errorMessage;
    }

    String getResponse() {
        return response;
    }
}
