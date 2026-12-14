package com.flowforge.support;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.request;

import com.flowforge.common.security.StartupTokenFilter;
import com.jayway.jsonpath.JsonPath;
import java.nio.file.Path;
import org.junit.jupiter.api.io.CleanupMode;
import org.junit.jupiter.api.io.TempDir;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.http.HttpMethod;
import org.springframework.http.MediaType;
import org.springframework.test.annotation.DirtiesContext;
import org.springframework.test.context.DynamicPropertyRegistry;
import org.springframework.test.context.DynamicPropertySource;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.ResultActions;

/** Runs the whole application against its own database file, with authenticated calls. */
// Logging starts before @DynamicPropertySource applies, so it cannot use the data directory here.
@SpringBootTest(properties = {"logging.file.name=target/api-test.log", "flowforge.send.timeout=2s"})
@AutoConfigureMockMvc
@DirtiesContext
public abstract class ApiTest {

    public static final String TOKEN = "test-token-test-token-test-token-00";
    public static final String ENCRYPTION_KEY = "AAECAwQFBgcICQoLDA0ODxAREhMUFRYXGBkaGxwdHh8=";

    // The context outlives the class, so Windows still holds the database file open here.
    @TempDir(cleanup = CleanupMode.NEVER)
    static Path dataDir;

    @Autowired
    protected MockMvc mvc;

    @DynamicPropertySource
    static void properties(DynamicPropertyRegistry registry) {
        registry.add("flowforge.data-dir", dataDir::toString);
        registry.add("flowforge.auth-token", () -> TOKEN);
        registry.add("flowforge.encryption-key", () -> ENCRYPTION_KEY);
    }

    protected ResultActions call(HttpMethod method, String path) throws Exception {
        return mvc.perform(request(method, path).header(StartupTokenFilter.HEADER, TOKEN));
    }

    protected ResultActions call(HttpMethod method, String path, String json) throws Exception {
        return mvc.perform(request(method, path).header(StartupTokenFilter.HEADER, TOKEN)
                .contentType(MediaType.APPLICATION_JSON).content(json));
    }

    /** Creates something and gives its id. */
    protected String createdId(String path, String json) throws Exception {
        String body = call(HttpMethod.POST, path, json).andReturn().getResponse().getContentAsString();
        return JsonPath.read(body, "$.id");
    }

    protected String newProject() throws Exception {
        return createdId("/api/projects", "{\"name\":\"Test project\"}");
    }
}
