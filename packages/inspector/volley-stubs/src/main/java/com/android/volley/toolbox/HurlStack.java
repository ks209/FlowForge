package com.android.volley.toolbox;

import com.android.volley.Request;
import java.io.IOException;
import java.util.Map;

/** Volley's own stack, over HttpURLConnection. Not needed in tests. */
public class HurlStack extends BaseHttpStack {

    @Override
    public HttpResponse executeRequest(Request<?> request, Map<String, String> additionalHeaders) throws IOException {
        throw new UnsupportedOperationException("Only a stand-in for Volley's HurlStack");
    }
}
