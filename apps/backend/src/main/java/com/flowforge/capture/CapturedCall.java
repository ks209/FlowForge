package com.flowforge.capture;

import com.flowforge.request.send.SendResult;
import java.util.List;

/**
 * A call as an app reported it.
 *
 * @param id       counts up from 1 since the backend started
 * @param response null if the call failed before there was one
 * @param error    why the call failed, or null
 */
record CapturedCall(long id, String app, String method, String url, long startedAt, long durationMs,
        List<SendResult.Header> requestHeaders, Body requestBody, SendResult.Response response, String error) {

    /** @param text null if the body is not text */
    record Body(String contentType, String text, long sizeBytes, boolean truncated) {}

    /** One line of the list. */
    record Summary(long id, String app, String method, String url, long startedAt, long durationMs, Integer status,
            boolean failed) {}

    /** What an app sends. Everything in it comes from outside, so nothing is taken for granted. */
    record Message(String method, String url, long startedAt, long durationMs, List<SendResult.Header> requestHeaders,
            Body requestBody, Integer status, String reason, List<SendResult.Header> responseHeaders,
            Body responseBody, String error) {

        CapturedCall toCall(long id, String app) {
            Body body = responseBody == null ? new Body(null, "", 0, false) : responseBody;
            SendResult.Response response = status == null ? null : new SendResult.Response(status, orEmpty(reason),
                    headers(responseHeaders), body.contentType(), body.text(), body.truncated(), body.sizeBytes(), durationMs);
            return new CapturedCall(id, app, orEmpty(method), orEmpty(url), startedAt, durationMs,
                    headers(requestHeaders), requestBody, response, error);
        }

        private static List<SendResult.Header> headers(List<SendResult.Header> headers) {
            return headers == null ? List.of() : headers.stream()
                    .filter(header -> header != null && header.name() != null)
                    .map(header -> new SendResult.Header(header.name(), orEmpty(header.value())))
                    .toList();
        }

        private static String orEmpty(String text) {
            return text == null ? "" : text;
        }
    }

    Summary summary() {
        return new Summary(id, app, method, url, startedAt, durationMs, response == null ? null : response.status(),
                error != null);
    }

    /** Roughly how much memory it takes. */
    int size() {
        int size = 1000 + url.length();
        if (requestBody != null && requestBody.text() != null) {
            size += requestBody.text().length();
        }
        if (response != null && response.body() != null) {
            size += response.body().length();
        }
        return size;
    }
}
