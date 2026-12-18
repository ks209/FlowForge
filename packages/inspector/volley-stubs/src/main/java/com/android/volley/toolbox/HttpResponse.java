package com.android.volley.toolbox;

import com.android.volley.Header;
import java.io.InputStream;
import java.util.Collections;
import java.util.List;

public final class HttpResponse {

    private final int statusCode;
    private final List<Header> headers;
    private final int contentLength;
    private final InputStream content;

    public HttpResponse(int statusCode, List<Header> headers) {
        this(statusCode, headers, -1, null);
    }

    public HttpResponse(int statusCode, List<Header> headers, int contentLength, InputStream content) {
        this.statusCode = statusCode;
        this.headers = headers;
        this.contentLength = contentLength;
        this.content = content;
    }

    public final int getStatusCode() {
        return statusCode;
    }

    public final List<Header> getHeaders() {
        return Collections.unmodifiableList(headers);
    }

    public final int getContentLength() {
        return contentLength;
    }

    public final InputStream getContent() {
        return content;
    }
}
