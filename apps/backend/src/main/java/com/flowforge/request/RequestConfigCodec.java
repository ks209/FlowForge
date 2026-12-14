package com.flowforge.request;

import com.flowforge.common.security.SecretCipher;
import java.util.List;
import org.springframework.stereotype.Component;
import tools.jackson.databind.json.JsonMapper;

/** Converts the flexible part of a request to and from its stored JSON, encrypting credentials. */
@Component
class RequestConfigCodec {

    private record StoredConfig(
            List<KeyValue> params, List<KeyValue> headers, RequestAuth auth, RequestBodySpec body) {}

    private final JsonMapper json;
    private final SecretCipher cipher;

    RequestConfigCodec(JsonMapper json, SecretCipher cipher) {
        this.json = json;
        this.cipher = cipher;
    }

    String write(RequestDefinition definition) {
        return json.writeValueAsString(new StoredConfig(definition.params(), definition.headers(),
                definition.auth().mapCredentials(cipher::encrypt), definition.body()));
    }

    RequestDefinition read(ApiRequest request) {
        StoredConfig stored = json.readValue(request.getConfig(), StoredConfig.class);
        return new RequestDefinition(request.getMethod(), request.getUrl(), stored.params(), stored.headers(),
                stored.auth().mapCredentials(cipher::decryptOrNull), stored.body());
    }
}
