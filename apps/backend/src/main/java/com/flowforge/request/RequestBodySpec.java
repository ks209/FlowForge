package com.flowforge.request;

import java.util.List;

/** Holds both the text and the form fields, so switching type keeps what was typed for the other. */
public record RequestBodySpec(Type type, String text, List<KeyValue> fields) {

    public enum Type { NONE, JSON, TEXT, FORM_URLENCODED, MULTIPART }

    public static final RequestBodySpec NONE = new RequestBodySpec(Type.NONE, "", List.of());

    public RequestBodySpec {
        type = type == null ? Type.NONE : type;
        text = text == null ? "" : text;
        fields = fields == null ? List.of() : List.copyOf(fields);
    }
}
