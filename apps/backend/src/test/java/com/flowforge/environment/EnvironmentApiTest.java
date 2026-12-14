package com.flowforge.environment;

import static org.assertj.core.api.Assertions.assertThat;
import static org.hamcrest.Matchers.contains;
import static org.hamcrest.Matchers.hasSize;
import static org.springframework.http.HttpMethod.DELETE;
import static org.springframework.http.HttpMethod.GET;
import static org.springframework.http.HttpMethod.POST;
import static org.springframework.http.HttpMethod.PUT;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.flowforge.support.ApiTest;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.jdbc.core.JdbcTemplate;

class EnvironmentApiTest extends ApiTest {

    @Autowired
    JdbcTemplate jdbc;

    @Test
    void replacesVariablesAndEncryptsSecrets() throws Exception {
        String project = newProject();
        String id = createdId("/api/projects/" + project + "/environments", """
                {"name":"Local","variables":[
                  {"name":"baseUrl","value":"http://localhost","secret":false},
                  {"name":"token","value":"s3cret-value","secret":true}]}""");

        call(PUT, "/api/environments/" + id, """
                {"name":"Local","variables":[
                  {"name":"token","value":"s3cret-value","secret":true},
                  {"name":"orderId","value":"7","secret":false}]}""").andExpect(status().isOk());

        call(GET, "/api/projects/" + project + "/environments")
                .andExpect(jsonPath("$[0].variables[*].name", contains("token", "orderId")))
                .andExpect(jsonPath("$[0].variables[0].value").value("s3cret-value"));
        assertThat(jdbc.queryForObject(
                "SELECT value FROM environment_variables WHERE environment_id = ? AND name = 'token'",
                String.class, id)).startsWith("v1:").doesNotContain("s3cret-value");
    }

    @Test
    void showsAnUnreadableSecretAsMissingInsteadOfFailing() throws Exception {
        String project = newProject();
        String id = createdId("/api/projects/" + project + "/environments",
                "{\"name\":\"Local\",\"variables\":[{\"name\":\"token\",\"value\":\"x\",\"secret\":true}]}");
        jdbc.update("UPDATE environment_variables SET value = 'v1:damaged' WHERE environment_id = ?", id);

        call(GET, "/api/projects/" + project + "/environments")
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].variables[0].value").isEmpty());
    }

    @Test
    void rejectsBadAndRepeatedNames() throws Exception {
        String path = "/api/projects/" + newProject() + "/environments";
        call(POST, path, "{\"name\":\"A\",\"variables\":[{\"name\":\"two words\",\"value\":\"\",\"secret\":false}]}")
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.errors['variables[0].name']").exists());
        call(POST, path, "{\"name\":\"A\",\"variables\":[{\"name\":\"a\",\"value\":\"\",\"secret\":false},{\"name\":\"a\",\"value\":\"\",\"secret\":false}]}")
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.errors.variableNamesUnique").exists());
    }

    @Test
    void deletesEnvironment() throws Exception {
        String project = newProject();
        String id = createdId("/api/projects/" + project + "/environments",
                "{\"name\":\"Old\",\"variables\":[{\"name\":\"a\",\"value\":\"1\",\"secret\":false}]}");

        call(DELETE, "/api/environments/" + id).andExpect(status().isNoContent());

        call(GET, "/api/projects/" + project + "/environments").andExpect(jsonPath("$", hasSize(0)));
    }
}
