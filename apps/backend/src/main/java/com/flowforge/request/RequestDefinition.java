package com.flowforge.request;

import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import java.util.List;

/** Everything needed to send a request, with variables not yet replaced. */
public record RequestDefinition(
        @NotNull(message = "Choose a method.") RequestMethod method,
        @Size(max = 8000, message = "Use 8000 characters or fewer.") String url,
        List<KeyValue> params,
        List<KeyValue> headers,
        RequestAuth auth,
        RequestBodySpec body) {

    public RequestDefinition {
        url = url == null ? "" : url.strip();
        params = params == null ? List.of() : List.copyOf(params);
        headers = headers == null ? List.of() : List.copyOf(headers);
        auth = auth == null ? RequestAuth.NONE : auth;
        body = body == null ? RequestBodySpec.NONE : body;
    }
}
