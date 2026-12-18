package com.reqo.inspector;

import com.android.volley.AuthFailureError;
import com.android.volley.Header;
import com.android.volley.Request;
import com.android.volley.toolbox.BaseHttpStack;
import com.android.volley.toolbox.HttpResponse;
import java.io.FilterInputStream;
import java.io.IOException;
import java.io.InputStream;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.concurrent.TimeUnit;
import java.util.concurrent.atomic.AtomicBoolean;
import okhttp3.Headers;
import okhttp3.MediaType;

/** Copies each call while it passes through another Volley stack, as {@link CaptureInterceptor} does for OkHttp. */
final class VolleyCapture extends BaseHttpStack {

    private final BaseHttpStack stack;
    private final Connection connection;

    VolleyCapture(BaseHttpStack stack, Connection connection) {
        this.stack = stack;
        this.connection = connection;
    }

    @Override
    public HttpResponse executeRequest(Request<?> request, Map<String, String> additionalHeaders)
            throws IOException, AuthFailureError {
        // As HurlStack sends them: the request's own headers win, and a body brings its content type.
        Map<String, String> sentHeaders = new LinkedHashMap<>(additionalHeaders);
        sentHeaders.putAll(request.getHeaders());
        byte[] body = request.getBody();
        CapturedBody sent = null;
        if (body != null) {
            if (!hasHeader(sentHeaders, "Content-Type")) {
                sentHeaders.put("Content-Type", request.getBodyContentType());
            }
            Headers headers = headers(sentHeaders);
            sent = new CapturedBody(mediaType(headers), headers);
            sent.add(body, 0, body.length);
        }
        String method = method(request.getMethod(), body != null);
        String url = request.getUrl();
        Headers requestHeaders = headers(sentHeaders);

        long startedAt = System.currentTimeMillis();
        long start = System.nanoTime();
        HttpResponse response;
        try {
            response = stack.executeRequest(request, additionalHeaders);
        } catch (IOException | AuthFailureError | RuntimeException e) {
            connection.send(new CapturedCall(method, url, requestHeaders, sent, startedAt, 0, null, null, null,
                    describe(e), since(start)));
            throw e;
        }

        Headers responseHeaders = headers(response.getHeaders());
        InputStream content = response.getContent();
        if (content == null) {
            connection.send(new CapturedCall(method, url, requestHeaders, sent, startedAt, response.getStatusCode(), null,
                    responseHeaders, null, null, since(start)));
            return response;
        }
        CapturedBody received = new CapturedBody(mediaType(responseHeaders), responseHeaders);
        AtomicBoolean done = new AtomicBoolean();
        CapturedBody requestBody = sent;
        Finish finish = error -> {
            if (done.compareAndSet(false, true)) {
                connection.send(new CapturedCall(method, url, requestHeaders, requestBody, startedAt,
                        response.getStatusCode(), null, responseHeaders, received,
                        error == null ? null : describe(error), since(start)));
            }
        };
        return new HttpResponse(response.getStatusCode(), response.getHeaders(), response.getContentLength(),
                new CopyingStream(content, received, finish));
    }

    private static String method(int method, boolean hasBody) {
        switch (method) {
            case Request.Method.GET: return "GET";
            case Request.Method.POST: return "POST";
            case Request.Method.PUT: return "PUT";
            case Request.Method.DELETE: return "DELETE";
            case Request.Method.HEAD: return "HEAD";
            case Request.Method.OPTIONS: return "OPTIONS";
            case Request.Method.TRACE: return "TRACE";
            case Request.Method.PATCH: return "PATCH";
            default: return hasBody ? "POST" : "GET"; // DEPRECATED_GET_OR_POST
        }
    }

    private static MediaType mediaType(Headers headers) {
        String type = headers.get("Content-Type");
        return type == null ? null : MediaType.parse(type);
    }

    private static boolean hasHeader(Map<String, String> headers, String name) {
        for (String key : headers.keySet()) {
            if (name.equalsIgnoreCase(key)) {
                return true;
            }
        }
        return false;
    }

    private static Headers headers(Map<String, String> headers) {
        Headers.Builder builder = new Headers.Builder();
        for (Map.Entry<String, String> header : headers.entrySet()) {
            add(builder, header.getKey(), header.getValue());
        }
        return builder.build();
    }

    private static Headers headers(List<Header> headers) {
        Headers.Builder builder = new Headers.Builder();
        if (headers != null) {
            for (Header header : headers) {
                add(builder, header.getName(), header.getValue());
            }
        }
        return builder.build();
    }

    /** Skips what OkHttp would not accept as a header, which only the record misses. */
    private static void add(Headers.Builder builder, String name, String value) {
        if (name == null || value == null) {
            return;
        }
        try {
            builder.addUnsafeNonAscii(name, value);
        } catch (IllegalArgumentException e) {
            // Not a valid header name.
        }
    }

    private static long since(long start) {
        return TimeUnit.NANOSECONDS.toMillis(System.nanoTime() - start);
    }

    private static String describe(Exception e) {
        return e.getMessage() == null ? e.getClass().getSimpleName() : e.getClass().getSimpleName() + ": " + e.getMessage();
    }

    /** Called when the app has read or closed the body, or with the reason why reading failed. */
    private interface Finish {
        void run(IOException error);
    }

    /** Copies the body as Volley reads it, never ahead of it. */
    private static final class CopyingStream extends FilterInputStream {

        private final CapturedBody copy;
        private final Finish finish;

        CopyingStream(InputStream content, CapturedBody copy, Finish finish) {
            super(content);
            this.copy = copy;
            this.finish = finish;
        }

        @Override
        public int read() throws IOException {
            byte[] one = new byte[1];
            int count = read(one, 0, 1);
            return count < 0 ? -1 : one[0] & 0xff;
        }

        @Override
        public int read(byte[] buffer, int offset, int length) throws IOException {
            int count;
            try {
                count = super.read(buffer, offset, length);
            } catch (IOException e) {
                finish.run(e);
                throw e;
            }
            if (count < 0) {
                finish.run(null);
            } else {
                copy.add(buffer, offset, count);
            }
            return count;
        }

        /** Reads what is skipped, so that the copy stays whole. */
        @Override
        public long skip(long count) throws IOException {
            byte[] scratch = new byte[(int) Math.max(0, Math.min(count, 8192))];
            long skipped = 0;
            while (skipped < count) {
                int read = read(scratch, 0, (int) Math.min(scratch.length, count - skipped));
                if (read < 0) {
                    break;
                }
                skipped += read;
            }
            return skipped;
        }

        @Override
        public boolean markSupported() {
            return false;
        }

        @Override
        public void close() throws IOException {
            finish.run(null);
            super.close();
        }
    }
}
