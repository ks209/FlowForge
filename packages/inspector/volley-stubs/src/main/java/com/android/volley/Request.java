package com.android.volley;

import java.util.Collections;
import java.util.Map;

/** Stands in for Volley's request. Only the methods that the library calls, and a constructor for tests. */
public abstract class Request<T> {

    public interface Method {
        int DEPRECATED_GET_OR_POST = -1;
        int GET = 0;
        int POST = 1;
        int PUT = 2;
        int DELETE = 3;
        int HEAD = 4;
        int OPTIONS = 5;
        int TRACE = 6;
        int PATCH = 7;
    }

    private final int method;
    private final String url;

    protected Request(int method, String url) {
        this.method = method;
        this.url = url;
    }

    public int getMethod() {
        return method;
    }

    public String getUrl() {
        return url;
    }

    public Map<String, String> getHeaders() throws AuthFailureError {
        return Collections.emptyMap();
    }

    public String getBodyContentType() {
        return "application/x-www-form-urlencoded; charset=UTF-8";
    }

    public byte[] getBody() throws AuthFailureError {
        return null;
    }
}
