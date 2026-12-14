package com.flowforge.request.send;

import java.util.List;

/**
 * Exactly one of {@code response} and {@code error} is set.
 *
 * @param url the address after replacing variables, or null if the request could not be built
 */
public record SendResult(String url, Response response, Failure error) {

    /**
     * @param body      the decoded text, or null when the body is binary
     * @param truncated whether the body was cut off at the size limit
     */
    public record Response(int status, String reason, List<Header> headers, String contentType, String body,
            boolean truncated, long sizeBytes, long durationMs) {}

    public record Header(String name, String value) {}

    public record Failure(String code, String message) {}

    static SendResult failure(String url, SendException e) {
        return new SendResult(url, null, new Failure(e.code(), e.getMessage()));
    }
}
