package com.flowforge.collection;

public record CollectionResponse(String id, String projectId, String name) {

    static CollectionResponse from(ApiCollection collection) {
        return new CollectionResponse(collection.getId(), collection.getProjectId(), collection.getName());
    }
}
