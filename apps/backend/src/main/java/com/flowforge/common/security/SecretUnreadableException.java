package com.flowforge.common.security;

public class SecretUnreadableException extends RuntimeException {

    public SecretUnreadableException(Throwable cause) {
        super("A stored secret could not be decrypted.", cause);
    }
}
