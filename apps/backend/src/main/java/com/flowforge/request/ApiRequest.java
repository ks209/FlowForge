package com.flowforge.request;

import com.flowforge.storage.BaseEntity;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.Table;
import java.time.Instant;

@Entity
@Table(name = "api_requests")
class ApiRequest extends BaseEntity {

    @Column(name = "collection_id", nullable = false, updatable = false, length = 36)
    private String collectionId;

    @Column(nullable = false, length = 120)
    private String name;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 10, columnDefinition = "VARCHAR(10)")
    private RequestMethod method;

    @Column(nullable = false, length = 8000)
    private String url;

    /** JSON written by {@link RequestConfigCodec}. */
    @Column(nullable = false, columnDefinition = "TEXT")
    private String config;

    protected ApiRequest() {}

    ApiRequest(String collectionId, String name, RequestMethod method, String url, String config, Instant now) {
        super(now);
        this.collectionId = collectionId;
        set(name, method, url, config);
    }

    void update(String name, RequestMethod method, String url, String config, Instant now) {
        set(name, method, url, config);
        touch(now);
    }

    private void set(String name, RequestMethod method, String url, String config) {
        this.name = name;
        this.method = method;
        this.url = url;
        this.config = config;
    }

    String getCollectionId() {
        return collectionId;
    }

    String getName() {
        return name;
    }

    RequestMethod getMethod() {
        return method;
    }

    String getUrl() {
        return url;
    }

    String getConfig() {
        return config;
    }
}
