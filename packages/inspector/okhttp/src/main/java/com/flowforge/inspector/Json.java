package com.flowforge.inspector;

/** Writes JSON. The library must not bring a JSON library into the app. */
final class Json {

    private final StringBuilder out = new StringBuilder(1024);
    private boolean comma;

    void beginObject() {
        begin('{');
    }

    void endObject() {
        end('}');
    }

    void beginArray() {
        begin('[');
    }

    void endArray() {
        end(']');
    }

    void name(String name) {
        separate();
        string(name);
        out.append(':');
        comma = false;
    }

    void field(String name, String value) {
        name(name);
        if (value == null) {
            out.append("null");
        } else {
            string(value);
        }
        comma = true;
    }

    void field(String name, long value) {
        name(name);
        out.append(value);
        comma = true;
    }

    void field(String name, boolean value) {
        name(name);
        out.append(value);
        comma = true;
    }

    private void begin(char bracket) {
        separate();
        out.append(bracket);
        comma = false;
    }

    private void end(char bracket) {
        out.append(bracket);
        comma = true;
    }

    private void separate() {
        if (comma) {
            out.append(',');
        }
    }

    private void string(String value) {
        out.append('"');
        for (int i = 0; i < value.length(); i++) {
            char c = value.charAt(i);
            if (c == '"' || c == '\\') {
                out.append('\\').append(c);
            } else if (c == '\n') {
                out.append("\\n");
            } else if (c < ' ' || Character.isSurrogate(c)) {
                // Escaping surrogates keeps unpaired ones, which UTF-8 cannot carry.
                out.append("\\u");
                for (int shift = 12; shift >= 0; shift -= 4) {
                    out.append(Character.forDigit((c >> shift) & 15, 16));
                }
            } else {
                out.append(c);
            }
        }
        out.append('"');
    }

    @Override
    public String toString() {
        return out.toString();
    }
}
