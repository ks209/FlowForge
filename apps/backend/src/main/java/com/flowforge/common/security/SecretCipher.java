package com.flowforge.common.security;

import com.flowforge.common.FlowForgeProperties;
import java.nio.ByteBuffer;
import java.nio.charset.StandardCharsets;
import java.security.GeneralSecurityException;
import java.security.SecureRandom;
import java.util.Base64;
import javax.crypto.Cipher;
import javax.crypto.spec.GCMParameterSpec;
import javax.crypto.spec.SecretKeySpec;
import org.springframework.stereotype.Component;

/** Encrypts stored credentials with AES-256-GCM. The desktop app keeps the key in the OS credential store. */
@Component
public class SecretCipher {

    private static final String PREFIX = "v1:";
    private static final int IV_BYTES = 12;
    private static final int TAG_BITS = 128;

    private final SecretKeySpec key;
    private final SecureRandom random = new SecureRandom();

    public SecretCipher(FlowForgeProperties properties) {
        byte[] bytes = Base64.getDecoder().decode(properties.encryptionKey());
        if (bytes.length != 32) {
            throw new IllegalArgumentException("flowforge.encryption-key must be 32 bytes in Base64");
        }
        this.key = new SecretKeySpec(bytes, "AES");
    }

    /** Empty text is stored as it is, since there is nothing to protect. */
    public String encrypt(String plain) {
        if (plain.isEmpty()) {
            return plain;
        }
        byte[] iv = new byte[IV_BYTES];
        random.nextBytes(iv);
        try {
            byte[] encrypted = cipher(Cipher.ENCRYPT_MODE, iv).doFinal(plain.getBytes(StandardCharsets.UTF_8));
            byte[] joined = ByteBuffer.allocate(iv.length + encrypted.length).put(iv).put(encrypted).array();
            return PREFIX + Base64.getEncoder().encodeToString(joined);
        } catch (GeneralSecurityException e) {
            throw new IllegalStateException("AES-GCM is not available", e);
        }
    }

    /** @throws SecretUnreadableException if the value was encrypted with another key, or is damaged */
    public String decrypt(String stored) {
        if (stored.isEmpty()) {
            return stored;
        }
        try {
            if (!stored.startsWith(PREFIX)) {
                throw new IllegalArgumentException("unknown format");
            }
            byte[] joined = Base64.getDecoder().decode(stored.substring(PREFIX.length()));
            byte[] iv = new byte[IV_BYTES];
            ByteBuffer.wrap(joined).get(iv);
            Cipher cipher = cipher(Cipher.DECRYPT_MODE, iv);
            return new String(cipher.doFinal(joined, IV_BYTES, joined.length - IV_BYTES), StandardCharsets.UTF_8);
        } catch (GeneralSecurityException | RuntimeException e) {
            throw new SecretUnreadableException(e);
        }
    }

    /** Like {@link #decrypt}, but gives null for an unreadable value so the rest can still be shown. */
    public String decryptOrNull(String stored) {
        try {
            return decrypt(stored);
        } catch (SecretUnreadableException e) {
            return null;
        }
    }

    private Cipher cipher(int mode, byte[] iv) throws GeneralSecurityException {
        Cipher cipher = Cipher.getInstance("AES/GCM/NoPadding");
        cipher.init(mode, key, new GCMParameterSpec(TAG_BITS, iv));
        return cipher;
    }
}
