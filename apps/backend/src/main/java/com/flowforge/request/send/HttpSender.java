package com.flowforge.request.send;

import com.flowforge.request.send.SendResult.Header;
import java.io.IOException;
import java.net.ConnectException;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.net.http.HttpTimeoutException;
import java.nio.channels.UnresolvedAddressException;
import java.time.Duration;
import java.util.List;
import java.util.concurrent.CompletableFuture;
import java.util.concurrent.ExecutionException;
import java.util.concurrent.TimeUnit;
import java.util.concurrent.TimeoutException;
import javax.net.ssl.SSLException;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Component;

/** Sends a built request and waits for the whole response, within a time and a size limit. */
@Component
class HttpSender {

    static final int MAX_BODY_BYTES = 5 * 1024 * 1024;

    private final HttpClient client;
    private final Duration timeout;

    HttpSender(HttpClient client, SendProperties properties) {
        this.client = client;
        this.timeout = properties.timeout();
    }

    SendResult.Response send(HttpRequest request) {
        long started = System.nanoTime();
        CompletableFuture<HttpResponse<CappedBody>> pending =
                client.sendAsync(request, info -> CappedBody.subscriber(MAX_BODY_BYTES));
        try {
            HttpResponse<CappedBody> response = pending.get(timeout.toMillis(), TimeUnit.MILLISECONDS);
            return toResponse(response, (System.nanoTime() - started) / 1_000_000);
        } catch (TimeoutException e) {
            pending.cancel(true);
            throw timedOut();
        } catch (InterruptedException e) {
            pending.cancel(true);
            Thread.currentThread().interrupt();
            throw new SendException("CANCELLED", "The request was cancelled.");
        } catch (ExecutionException e) {
            throw explain(e.getCause(), request);
        }
    }

    private static SendResult.Response toResponse(HttpResponse<CappedBody> response, long durationMs) {
        List<Header> headers = response.headers().map().entrySet().stream()
                .flatMap(entry -> entry.getValue().stream().map(value -> new Header(entry.getKey(), value)))
                .toList();
        String contentType = response.headers().firstValue("Content-Type").orElse(null);
        HttpStatus known = HttpStatus.resolve(response.statusCode());
        CappedBody body = response.body();
        return new SendResult.Response(response.statusCode(), known == null ? "" : known.getReasonPhrase(), headers,
                contentType, BodyDecoder.decode(body, contentType), body.truncated(), body.bytes().length, durationMs);
    }

    private SendException explain(Throwable cause, HttpRequest request) {
        String host = request.uri().getAuthority();
        if (cause instanceof HttpTimeoutException) {
            return timedOut();
        }
        if (hasCause(cause, UnresolvedAddressException.class)) {
            return new SendException("HOST_NOT_FOUND", "The host " + request.uri().getHost() + " could not be found.");
        }
        if (cause instanceof ConnectException) {
            return new SendException("CONNECTION_REFUSED",
                    "Could not connect to " + host + ". Check that the server is running and the port is right.");
        }
        if (cause instanceof SSLException) {
            return new SendException("TLS_ERROR", "A secure connection failed: " + cause.getMessage());
        }
        if (cause instanceof IOException) {
            return new SendException("NETWORK_ERROR", "The connection to " + host + " failed: " + cause.getMessage());
        }
        throw new IllegalStateException("Unexpected failure while sending a request", cause);
    }

    private SendException timedOut() {
        return new SendException("TIMEOUT", "No complete response arrived within " + timeout.toSeconds() + " seconds.");
    }

    private static boolean hasCause(Throwable error, Class<? extends Throwable> type) {
        for (Throwable current = error; current != null; current = current.getCause()) {
            if (type.isInstance(current)) {
                return true;
            }
        }
        return false;
    }
}
