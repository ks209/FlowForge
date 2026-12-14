package com.flowforge.request.send;

/** A request that could not be built or got no response, with a message for the user. */
class SendException extends RuntimeException {

    private final String code;

    SendException(String code, String message) {
        super(message);
        this.code = code;
    }

    String code() {
        return code;
    }
}
