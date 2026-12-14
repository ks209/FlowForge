package com.flowforge.request.send;

import com.flowforge.request.KeyValue;
import java.net.URI;
import java.net.URISyntaxException;
import java.net.URLEncoder;
import java.nio.charset.StandardCharsets;
import java.util.List;
import java.util.regex.Pattern;

/** Turns what was typed in the URL field into a valid address, as a browser would. */
final class UrlBuilder {

    private static final Pattern SCHEME = Pattern.compile("^[A-Za-z][A-Za-z0-9+.-]*://");
    private static final String LEGAL = "-._~:/?@!$&'()*+,;=";

    private UrlBuilder() {}

    static URI build(String typed, List<KeyValue> params) {
        String url = typed.strip();
        if (url.isEmpty()) {
            throw invalid("Enter a URL.");
        }
        if (!SCHEME.matcher(url).find()) {
            url = "http://" + url;
        }
        int fragment = url.indexOf('#');
        if (fragment >= 0) {
            url = url.substring(0, fragment);
        }

        int hostStart = url.indexOf("://") + 3;
        int hostEnd = hostStart;
        while (hostEnd < url.length() && "/?".indexOf(url.charAt(hostEnd)) < 0) {
            hostEnd++;
        }
        StringBuilder result = new StringBuilder(url.substring(0, hostEnd)).append(encodeIllegal(url.substring(hostEnd)));
        char separator = result.indexOf("?", hostEnd) < 0 ? '?' : '&';
        for (KeyValue param : params) {
            result.append(separator).append(encode(param.name())).append('=').append(encode(param.value()));
            separator = '&';
        }

        URI uri;
        try {
            uri = new URI(result.toString());
        } catch (URISyntaxException e) {
            throw invalid("The URL is not valid: " + url);
        }
        if (!"http".equalsIgnoreCase(uri.getScheme()) && !"https".equalsIgnoreCase(uri.getScheme())) {
            throw invalid("Only http and https URLs can be used.");
        }
        if (uri.getHost() == null) {
            throw invalid("The URL has no valid host name: " + url);
        }
        return uri;
    }

    static String encode(String text) {
        return URLEncoder.encode(text, StandardCharsets.UTF_8).replace("+", "%20");
    }

    /** Escapes only what a URL cannot contain, so existing escapes and separators keep their meaning. */
    private static String encodeIllegal(String text) {
        StringBuilder result = new StringBuilder();
        text.codePoints().forEach(c -> {
            boolean letterOrDigit = c < 128 && Character.isLetterOrDigit(c);
            if (letterOrDigit || LEGAL.indexOf(c) >= 0) {
                result.appendCodePoint(c);
            } else if (c == '%') {
                result.append('%'); // checked below
            } else {
                result.append(encode(Character.toString(c)));
            }
        });
        return result.toString().replaceAll("%(?![0-9A-Fa-f]{2})", "%25");
    }

    private static SendException invalid(String message) {
        return new SendException("INVALID_URL", message);
    }
}
