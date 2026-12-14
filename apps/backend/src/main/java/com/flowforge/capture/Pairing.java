package com.flowforge.capture;

import java.nio.charset.StandardCharsets;
import java.security.GeneralSecurityException;
import java.security.KeyStore;
import java.security.MessageDigest;
import java.util.HexFormat;
import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;
import javax.net.ssl.KeyManagerFactory;
import javax.net.ssl.SSLContext;

/**
 * What apps need to connect: a secret that they have in common with every FlowForge that may see their calls, and a
 * certificate of this FlowForge alone.
 */
record Pairing(String token, KeyStore keystore) {

    SSLContext sslContext() throws GeneralSecurityException {
        KeyManagerFactory keys = KeyManagerFactory.getInstance(KeyManagerFactory.getDefaultAlgorithm());
        keys.init(keystore, token.toCharArray());
        SSLContext context = SSLContext.getInstance("TLS");
        context.init(keys.getKeyManagers(), null, null);
        return context;
    }

    String fingerprint() throws GeneralSecurityException {
        byte[] certificate = keystore.getCertificate(PairingService.ALIAS).getEncoded();
        return HexFormat.of().formatHex(MessageDigest.getInstance("SHA-256").digest(certificate));
    }

    /** Something only the holder of the secret can compute from the text. The secret itself is never sent. */
    String prove(String text) {
        try {
            Mac mac = Mac.getInstance("HmacSHA256");
            mac.init(new SecretKeySpec(token.getBytes(StandardCharsets.US_ASCII), "HmacSHA256"));
            return HexFormat.of().formatHex(mac.doFinal(text.getBytes(StandardCharsets.US_ASCII)));
        } catch (GeneralSecurityException e) {
            throw new IllegalStateException("HMAC is not available", e);
        }
    }

    /** Names the pairing without giving it away. */
    String id() {
        return prove("find");
    }

    /** Keeps the token out of logs. */
    @Override
    public String toString() {
        return "Pairing";
    }
}
