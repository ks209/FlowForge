package com.flowforge.request;

import static org.assertj.core.api.Assertions.assertThat;
import static org.hamcrest.Matchers.contains;
import static org.springframework.http.HttpMethod.DELETE;
import static org.springframework.http.HttpMethod.GET;
import static org.springframework.http.HttpMethod.POST;
import static org.springframework.http.HttpMethod.PUT;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.flowforge.support.ApiTest;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.jdbc.core.JdbcTemplate;

class RequestApiTest extends ApiTest {

    @Autowired
    JdbcTemplate jdbc;

    private String project;
    private String collection;

    @BeforeEach
    void setUp() throws Exception {
        project = newProject();
        collection = createdId("/api/projects/" + project + "/collections", "{\"name\":\"Orders\"}");
    }

    @Test
    void savesAndReadsBackTheWholeDefinition() throws Exception {
        String id = createdId("/api/collections/" + collection + "/requests", "{\"name\":\"New\",\"definition\":{\"method\":\"GET\"}}");
        String definition = """
                {"name":"Create order","definition":{"method":"POST","url":"{{baseUrl}}/orders",
                  "params":[{"name":"dry","value":"1","enabled":false}],
                  "headers":[{"name":"X-A","value":"b","enabled":true}],
                  "auth":{"type":"BEARER","token":"tok-secret","password":"old-secret"},
                  "body":{"type":"JSON","text":"{\\"a\\": 1}"}}}""";

        call(PUT, "/api/requests/" + id, definition).andExpect(status().isOk());

        call(GET, "/api/requests/" + id)
                .andExpect(jsonPath("$.name").value("Create order"))
                .andExpect(jsonPath("$.definition.url").value("{{baseUrl}}/orders"))
                .andExpect(jsonPath("$.definition.params[0].enabled").value(false))
                .andExpect(jsonPath("$.definition.headers[0].value").value("b"))
                .andExpect(jsonPath("$.definition.auth.token").value("tok-secret"))
                .andExpect(jsonPath("$.definition.auth.password").value("old-secret"))
                .andExpect(jsonPath("$.definition.body.text").value("{\"a\": 1}"));
        call(GET, "/api/projects/" + project + "/requests")
                .andExpect(jsonPath("$[*].name", contains("Create order")))
                .andExpect(jsonPath("$[0].method").value("POST"))
                .andExpect(jsonPath("$[0].collectionId").value(collection));
        assertThat(jdbc.queryForObject("SELECT config FROM api_requests WHERE id = ?", String.class, id))
                .doesNotContain("tok-secret", "old-secret");
    }

    @Test
    void deletesRequest() throws Exception {
        String id = createdId("/api/collections/" + collection + "/requests", "{\"name\":\"X\",\"definition\":{\"method\":\"GET\"}}");
        call(DELETE, "/api/requests/" + id).andExpect(status().isNoContent());
        call(DELETE, "/api/requests/" + id).andExpect(status().isNotFound());
    }

    @Test
    void rejectsInvalidInput() throws Exception {
        String path = "/api/collections/" + collection + "/requests";
        call(POST, path, "{\"name\":\"\",\"definition\":{\"method\":\"GET\"}}").andExpect(status().isBadRequest());
        call(POST, path, "{\"name\":\"A\"}").andExpect(status().isBadRequest());
        call(POST, path, "{\"name\":\"A\",\"definition\":{\"method\":\"TRACE\"}}").andExpect(status().isBadRequest());
        call(POST, "/api/collections/missing/requests", "{\"name\":\"A\",\"definition\":{\"method\":\"GET\"}}")
                .andExpect(status().isNotFound());
    }
}
