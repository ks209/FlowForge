package com.flowforge.inspector;

import java.nio.charset.StandardCharsets;
import java.security.GeneralSecurityException;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.List;
import java.util.regex.Matcher;
import java.util.regex.Pattern;
import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;

/**
 * What FlowForge shows as {@code flowforge:1:<port>:<secret>}. The app and every computer that may see its calls have the
 * same one. The secret itself is never sent: both sides only prove that they know it.
 *
 * <p>Addresses of computers can follow, separated by commas. The app connects to them by itself. Earlier codes also had
 * the fingerprint of one computer's certificate, which is ignored.
 */
final class PairingCode {

    private static final Pattern FORMAT =
            Pattern.compile("flowforge:1:(\\d{1,5}):([0-9a-f]{32,})(?::[0-9a-f]{64})?(?::([0-9.,]*))?");

    final int port;

    /** Where the app connects without being asked. "adb reverse" leads to the computer from the first one, over USB. */
    final List<String> hosts = new ArrayList<>();

    private final String secret;

    private PairingCode(int port, String secret, String addresses) {
        this.port = port;
        this.secret = secret;
        hosts.add("127.0.0.1");
        if (addresses != null && !addresses.isEmpty()) {
            hosts.addAll(Arrays.asList(addresses.split(",")));
        }
    }

    /** Gives null if the text is not a pairing code. */
    static PairingCode parse(String text) {
        Matcher matcher = FORMAT.matcher(text == null ? "" : text.trim());
        if (!matcher.matches()) {
            return null;
        }
        int port = Integer.parseInt(matcher.group(1));
        // The ports after it are for finding phones.
        return port > 0 && port + Beacon.PORTS < 65536 ? new PairingCode(port, matcher.group(2), matcher.group(3)) : null;
    }

    /** Names the code without giving it away. */
    String id() {
        return prove("find");
    }

    /** Something only the holder of the code can compute from the text. */
    String prove(String text) {
        try {
            Mac mac = Mac.getInstance("HmacSHA256");
            mac.init(new SecretKeySpec(secret.getBytes(StandardCharsets.US_ASCII), "HmacSHA256"));
            return hex(mac.doFinal(text.getBytes(StandardCharsets.US_ASCII)));
        } catch (GeneralSecurityException e) {
            throw new IllegalStateException("HMAC is not available", e);
        }
    }

    static String hex(byte[] bytes) {
        StringBuilder hex = new StringBuilder(bytes.length * 2);
        for (byte b : bytes) {
            hex.append(Character.forDigit((b >> 4) & 15, 16)).append(Character.forDigit(b & 15, 16));
        }
        return hex.toString();
    }
}
