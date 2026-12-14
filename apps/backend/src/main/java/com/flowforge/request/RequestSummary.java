package com.flowforge.request;

/** What the collection tree shows, read without loading request configurations. */
public record RequestSummary(String id, String collectionId, String name, RequestMethod method) {}
