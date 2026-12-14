package com.flowforge.request;

/** One row of a parameter, header or form table. */
public record KeyValue(String name, String value, boolean enabled) {

    public KeyValue {
        name = name == null ? "" : name;
        value = value == null ? "" : value;
    }

    /** Whether the row takes part in the request. Rows without a name are unfinished. */
    public boolean active() {
        return enabled && !name.isBlank();
    }
}
