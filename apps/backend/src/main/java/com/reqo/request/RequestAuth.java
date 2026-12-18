package com.reqo.request;

import java.util.function.UnaryOperator;

/**
 * Holds the fields of every authentication type, so switching type keeps what was typed for the others.
 * {@code token}, {@code password} and {@code keyValue} are credentials. One is null in a response when the
 * stored value can no longer be decrypted.
 */
public record RequestAuth(
        Type type, String token, String username, String password, String keyName, String keyValue, KeyIn keyIn) {

    public enum Type { NONE, BEARER, BASIC, API_KEY }

    public enum KeyIn { HEADER, QUERY }

    public static final RequestAuth NONE = new RequestAuth(Type.NONE, "", "", "", "", "", KeyIn.HEADER);

    public RequestAuth {
        type = type == null ? Type.NONE : type;
        username = username == null ? "" : username;
        keyName = keyName == null ? "" : keyName;
        keyIn = keyIn == null ? KeyIn.HEADER : keyIn;
    }

    public RequestAuth mapCredentials(UnaryOperator<String> operation) {
        return new RequestAuth(type, apply(operation, token), username, apply(operation, password),
                keyName, apply(operation, keyValue), keyIn);
    }

    private static String apply(UnaryOperator<String> operation, String credential) {
        return operation.apply(credential == null ? "" : credential);
    }
}
