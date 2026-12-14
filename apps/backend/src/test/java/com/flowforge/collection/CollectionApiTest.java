package com.flowforge.collection;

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

class CollectionApiTest extends ApiTest {

    @Test
    void managesCollectionsWithinOneProject() throws Exception {
        String project = newProject();
        String other = newProject();
        String first = createdId("/api/projects/" + project + "/collections", "{\"name\":\"Orders\"}");
        createdId("/api/projects/" + project + "/collections", "{\"name\":\"Auth\"}");

        call(PUT, "/api/collections/" + first, "{\"name\":\"Orders v2\"}").andExpect(status().isOk());

        call(GET, "/api/projects/" + project + "/collections")
                .andExpect(jsonPath("$[*].name", contains("Orders v2", "Auth")));
        call(GET, "/api/projects/" + other + "/collections").andExpect(jsonPath("$", hasSize(0)));
    }

    @Test
    void deletingACollectionDeletesItsRequests() throws Exception {
        String project = newProject();
        String collection = createdId("/api/projects/" + project + "/collections", "{\"name\":\"Orders\"}");
        String request = createdId("/api/collections/" + collection + "/requests",
                "{\"name\":\"List\",\"definition\":{\"method\":\"GET\"}}");

        call(DELETE, "/api/collections/" + collection).andExpect(status().isNoContent());

        call(GET, "/api/requests/" + request).andExpect(status().isNotFound());
        call(GET, "/api/projects/" + project + "/requests").andExpect(jsonPath("$", hasSize(0)));
    }

    @Test
    void refusesUnknownProjectsAndBlankNames() throws Exception {
        call(POST, "/api/projects/missing/collections", "{\"name\":\"A\"}").andExpect(status().isNotFound());
        call(POST, "/api/projects/" + newProject() + "/collections", "{\"name\":\" \"}")
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.errors.name").value("Enter a collection name."));
    }
}
