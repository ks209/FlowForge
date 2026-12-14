package com.flowforge.inspector;

import okhttp3.Headers;
import okhttp3.Request;
import okhttp3.Response;

/** One finished call, with a response or an error. */
final class CapturedCall {

    private final Request request;
    private final CapturedBody requestBody;
    private final long startedAt;
    private final Response response;
    private final CapturedBody responseBody;
    private final String error;
    private final long durationMs;

    CapturedCall(Request request, CapturedBody requestBody, long startedAt, Response response,
            CapturedBody responseBody, String error, long durationMs) {
        this.request = request;
        this.requestBody = requestBody;
        this.startedAt = startedAt;
        this.response = response;
        this.responseBody = responseBody;
        this.error = error;
        this.durationMs = durationMs;
    }

    String toJson() {
        Json json = new Json();
        json.beginObject();
        json.field("method", request.method());
        json.field("url", request.url().toString());
        json.field("startedAt", startedAt);
        json.field("durationMs", durationMs);
        headers(json, "requestHeaders", request.headers());
        body(json, "requestBody", requestBody);
        if (response != null) {
            json.field("status", response.code());
            json.field("reason", response.message());
            headers(json, "responseHeaders", response.headers());
            body(json, "responseBody", responseBody);
        }
        json.field("error", error);
        json.endObject();
        return json.toString();
    }

    private static void headers(Json json, String name, Headers headers) {
        json.name(name);
        json.beginArray();
        for (int i = 0; i < headers.size(); i++) {
            json.beginObject();
            json.field("name", headers.name(i));
            json.field("value", headers.value(i));
            json.endObject();
        }
        json.endArray();
    }

    private static void body(Json json, String name, CapturedBody body) {
        if (body != null) {
            json.name(name);
            body.writeTo(json);
        }
    }
}
