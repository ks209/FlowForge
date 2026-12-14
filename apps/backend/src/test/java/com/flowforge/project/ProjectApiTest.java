package com.flowforge.project;

import static org.hamcrest.Matchers.hasItem;
import static org.hamcrest.Matchers.startsWith;
import static org.springframework.http.HttpMethod.GET;
import static org.springframework.http.HttpMethod.POST;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.flowforge.common.security.StartupTokenFilter;
import com.flowforge.support.ApiTest;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.ValueSource;

class ProjectApiTest extends ApiTest {

    @Test
    void healthReportsDatabase() throws Exception {
        call(GET, "/api/health")
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("UP"))
                .andExpect(jsonPath("$.database").value("UP"));
    }

    @Test
    void createsAndListsProject() throws Exception {
        call(POST, "/api/projects", "{\"name\":\" Checkout \",\"description\":\"Order flow\"}")
                .andExpect(status().isCreated())
                .andExpect(header().string("Location", startsWith("/api/projects/")))
                .andExpect(jsonPath("$.name").value("Checkout"));

        call(GET, "/api/projects")
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[*].name", hasItem("Checkout")));
    }

    @Test
    void rejectsInvalidProjectWithFieldErrors() throws Exception {
        call(POST, "/api/projects", "{\"name\":\"   \"}")
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value("VALIDATION_FAILED"))
                .andExpect(jsonPath("$.errors.name").value("Enter a project name."));
    }

    @Test
    void rejectsMalformedJson() throws Exception {
        call(POST, "/api/projects", "{").andExpect(status().isBadRequest());
    }

    @Test
    void unknownProjectIsNotFound() throws Exception {
        call(GET, "/api/projects/missing")
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.code").value("NOT_FOUND"));
    }

    @ParameterizedTest
    @ValueSource(strings = {"/api/health", "/api/projects", "/api/requests/x"})
    void rejectsRequestsWithoutValidToken(String path) throws Exception {
        mvc.perform(get(path)).andExpect(status().isUnauthorized());
        mvc.perform(get(path).header(StartupTokenFilter.HEADER, "wrong")).andExpect(status().isUnauthorized());
    }
}
