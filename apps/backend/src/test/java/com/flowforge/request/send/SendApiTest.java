package com.flowforge.request.send;

import static org.assertj.core.api.Assertions.assertThat;
import static org.hamcrest.Matchers.containsString;
import static org.springframework.http.HttpMethod.POST;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.flowforge.support.ApiTest;
import com.sun.net.httpserver.Headers;
import com.sun.net.httpserver.HttpServer;
import java.io.IOException;
import java.net.InetAddress;
import java.net.InetSocketAddress;
import java.net.ServerSocket;
import java.nio.charset.StandardCharsets;
import java.util.Base64;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.ValueSource;
import org.springframework.test.web.servlet.ResultActions;

/** Sends real HTTP requests to a local server that records what it receives. */
class SendApiTest extends ApiTest {

    private record Received(String method, String uri, Headers headers, String body) {}

    private final ExecutorService executor = Executors.newCachedThreadPool();
    private HttpServer server;
    private String base;
    private volatile Received received;

    @BeforeEach
    void startServer() throws IOException {
        server = HttpServer.create(new InetSocketAddress(InetAddress.getLoopbackAddress(), 0), 0);
        server.setExecutor(executor);
        base = "http://127.0.0.1:" + server.getAddress().getPort();
        respond("/echo", 201, "application/json", "{\"id\":12345678901234567890}".getBytes(StandardCharsets.UTF_8));
        server.start();
    }

    @AfterEach
    void stopServer() {
        server.stop(0);
        executor.shutdownNow();
    }

    @ParameterizedTest
    @ValueSource(strings = {"GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"})
    void sendsEveryMethodAndDescribesTheResponse(String method) throws Exception {
        send("null", "{\"method\":\"" + method + "\",\"url\":\"" + base + "/echo\"}")
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.error").isEmpty())
                .andExpect(jsonPath("$.response.status").value(201))
                .andExpect(jsonPath("$.response.reason").value("Created"))
                .andExpect(jsonPath("$.response.contentType").value("application/json"))
                .andExpect(jsonPath("$.response.body").value("{\"id\":12345678901234567890}"))
                .andExpect(jsonPath("$.response.sizeBytes").value(27))
                .andExpect(jsonPath("$.response.durationMs").isNumber());
        assertThat(received.method()).isEqualTo(method);
    }

    @Test
    void showsAResponseToHeadWithoutABody() throws Exception {
        send("null", "{\"method\":\"HEAD\",\"url\":\"" + base + "/echo\"}")
                .andExpect(jsonPath("$.response.status").value(201))
                .andExpect(jsonPath("$.response.body").value(""));
        assertThat(received.method()).isEqualTo("HEAD");
    }

    @Test
    void replacesVariablesEverywhereAndSkipsDisabledRows() throws Exception {
        String environment = createdId("/api/projects/" + newProject() + "/environments", """
                {"name":"Local","variables":[
                  {"name":"baseUrl","value":"%s","secret":false},
                  {"name":"token","value":"tok/en","secret":true},
                  {"name":"orderId","value":"42","secret":false}]}""".formatted(base));

        send('"' + environment + '"', """
                {"method":"POST","url":"{{baseUrl}}/echo",
                 "params":[{"name":"id","value":"{{orderId}}","enabled":true},{"name":"off","value":"{{nope}}","enabled":false}],
                 "headers":[{"name":"X-Order","value":"{{orderId}}","enabled":true},{"name":"","value":"x","enabled":true}],
                 "auth":{"type":"BEARER","token":"{{token}}"},
                 "body":{"type":"JSON","text":"{\\"order\\": {{orderId}}}"}}""")
                .andExpect(jsonPath("$.url").value(base + "/echo?id=42"))
                .andExpect(jsonPath("$.response.status").value(201));

        assertThat(received.uri()).isEqualTo("/echo?id=42");
        assertThat(received.headers().getFirst("X-Order")).isEqualTo("42");
        assertThat(received.headers().getFirst("Authorization")).isEqualTo("Bearer tok/en");
        assertThat(received.headers().getFirst("Content-Type")).isEqualTo("application/json");
        assertThat(received.body()).isEqualTo("{\"order\": 42}");
    }

    @Test
    void namesEveryUnknownVariableWithoutSending() throws Exception {
        send("null", "{\"method\":\"GET\",\"url\":\"{{baseUrl}}/a\",\"headers\":[{\"name\":\"A\",\"value\":\"{{token}}\",\"enabled\":true}]}")
                .andExpect(jsonPath("$.response").isEmpty())
                .andExpect(jsonPath("$.error.code").value("UNKNOWN_VARIABLES"))
                .andExpect(jsonPath("$.error.message", containsString("baseUrl, token")));
    }

    @Test
    void appliesBasicAndApiKeyAuthentication() throws Exception {
        String url = "\"method\":\"GET\",\"url\":\"" + base + "/echo\"";

        send("null", "{" + url + ",\"headers\":[{\"name\":\"authorization\",\"value\":\"typed\",\"enabled\":true}],"
                + "\"auth\":{\"type\":\"BASIC\",\"username\":\"u\",\"password\":\"p:w\"}}");
        assertThat(received.headers().get("Authorization"))
                .containsExactly("Basic " + Base64.getEncoder().encodeToString("u:p:w".getBytes()));

        send("null", "{" + url + ",\"auth\":{\"type\":\"API_KEY\",\"keyName\":\"X-Key\",\"keyValue\":\"k\"}}");
        assertThat(received.headers().getFirst("X-Key")).isEqualTo("k");

        send("null", "{" + url + ",\"auth\":{\"type\":\"API_KEY\",\"keyName\":\"key\",\"keyValue\":\"a b\",\"keyIn\":\"QUERY\"}}");
        assertThat(received.uri()).isEqualTo("/echo?key=a%20b");
    }

    @Test
    void sendsForms() throws Exception {
        String fields = "\"fields\":[{\"name\":\"a\",\"value\":\"1 & 2\",\"enabled\":true},{\"name\":\"b\",\"value\":\"é\",\"enabled\":true}]";

        send("null", "{\"method\":\"POST\",\"url\":\"" + base + "/echo\",\"body\":{\"type\":\"FORM_URLENCODED\"," + fields + "}}");
        assertThat(received.headers().getFirst("Content-Type")).isEqualTo("application/x-www-form-urlencoded");
        assertThat(received.body()).isEqualTo("a=1%20%26%202&b=%C3%A9");

        send("null", "{\"method\":\"POST\",\"url\":\"" + base + "/echo\",\"body\":{\"type\":\"MULTIPART\"," + fields + "}}");
        String contentType = received.headers().getFirst("Content-Type");
        assertThat(contentType).startsWith("multipart/form-data; boundary=");
        String boundary = contentType.substring(contentType.indexOf('=') + 1);
        assertThat(received.body()).isEqualTo("--" + boundary + "\r\nContent-Disposition: form-data; name=\"a\"\r\n\r\n1 & 2\r\n--"
                + boundary + "\r\nContent-Disposition: form-data; name=\"b\"\r\n\r\né\r\n--" + boundary + "--\r\n");
    }

    @Test
    void showsRedirectsInsteadOfFollowingThem() throws Exception {
        server.createContext("/moved", exchange -> {
            exchange.getResponseHeaders().set("Location", base + "/echo");
            exchange.sendResponseHeaders(302, -1);
            exchange.close();
        });

        send("null", get("/moved")).andExpect(jsonPath("$.response.status").value(302));
        assertThat(received).isNull();
    }

    @Test
    void marksBinaryBodiesAndDecodesDeclaredCharsets() throws Exception {
        respond("/image", 200, "image/png", new byte[] {(byte) 0x89, 'P', 'N', 'G', 0, 1});
        respond("/latin", 200, "text/plain; charset=ISO-8859-1", "é".getBytes(StandardCharsets.ISO_8859_1));

        send("null", get("/image"))
                .andExpect(jsonPath("$.response.body").isEmpty())
                .andExpect(jsonPath("$.response.sizeBytes").value(6));
        send("null", get("/latin")).andExpect(jsonPath("$.response.body").value("é"));
    }

    @Test
    void cutsOffHugeResponses() throws Exception {
        respond("/huge", 200, "text/plain", "a".repeat(HttpSender.MAX_BODY_BYTES + 1000).getBytes());

        send("null", get("/huge"))
                .andExpect(jsonPath("$.response.truncated").value(true))
                .andExpect(jsonPath("$.response.sizeBytes").value(HttpSender.MAX_BODY_BYTES));
    }

    @Test
    void timesOutEvenWhenTheBodyStalls() throws Exception {
        server.createContext("/stall", exchange -> {
            exchange.sendResponseHeaders(200, 100);
            exchange.getResponseBody().write('x');
            exchange.getResponseBody().flush();
            try {
                Thread.sleep(20_000);
            } catch (InterruptedException e) {
                Thread.currentThread().interrupt();
            }
        });

        send("null", get("/stall"))
                .andExpect(jsonPath("$.error.code").value("TIMEOUT"))
                .andExpect(jsonPath("$.error.message", containsString("2 seconds")));
    }

    @Test
    void explainsConnectionFailures() throws Exception {
        int closedPort;
        try (ServerSocket socket = new ServerSocket(0)) {
            closedPort = socket.getLocalPort();
        }
        send("null", "{\"method\":\"GET\",\"url\":\"http://127.0.0.1:" + closedPort + "\"}")
                .andExpect(jsonPath("$.error.code").value("CONNECTION_REFUSED"))
                .andExpect(jsonPath("$.error.message", containsString(":" + closedPort)));
        send("null", "{\"method\":\"GET\",\"url\":\"http://no-such-host.invalid\"}")
                .andExpect(jsonPath("$.error.code").value("HOST_NOT_FOUND"));
    }

    @Test
    void explainsHeadersThatCannotBeSent() throws Exception {
        send("null", "{\"method\":\"GET\",\"url\":\"" + base + "/echo\",\"headers\":[{\"name\":\"Host\",\"value\":\"x\",\"enabled\":true}]}")
                .andExpect(jsonPath("$.error.code").value("INVALID_HEADER"));
        send("null", "{\"method\":\"GET\",\"url\":\"" + base + "/echo\",\"headers\":[{\"name\":\"X\",\"value\":\"a\\r\\nInjected: 1\",\"enabled\":true}]}")
                .andExpect(jsonPath("$.error.code").value("INVALID_HEADER"));
        assertThat(received).isNull();
    }

    private ResultActions send(String environmentId, String definition) throws Exception {
        return call(POST, "/api/requests/send",
                "{\"environmentId\":" + environmentId + ",\"definition\":" + definition + "}");
    }

    private String get(String path) {
        return "{\"method\":\"GET\",\"url\":\"" + base + path + "\"}";
    }

    private void respond(String path, int status, String contentType, byte[] body) {
        server.createContext(path, exchange -> {
            received = new Received(exchange.getRequestMethod(), exchange.getRequestURI().toString(),
                    exchange.getRequestHeaders(),
                    new String(exchange.getRequestBody().readAllBytes(), StandardCharsets.UTF_8));
            exchange.getResponseHeaders().set("Content-Type", contentType);
            exchange.sendResponseHeaders(status, body.length);
            try (var out = exchange.getResponseBody()) {
                out.write(body);
            }
        });
    }
}
