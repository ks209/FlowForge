package com.flowforge.workflow;

import static org.hamcrest.Matchers.contains;
import static org.hamcrest.Matchers.hasSize;
import static org.hamcrest.Matchers.startsWith;
import static org.springframework.http.HttpMethod.DELETE;
import static org.springframework.http.HttpMethod.GET;
import static org.springframework.http.HttpMethod.POST;
import static org.springframework.http.HttpMethod.PUT;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.flowforge.support.ApiTest;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.test.web.servlet.ResultActions;

class WorkflowApiTest extends ApiTest {

    private String project;
    private String request;
    private String workflow;

    @BeforeEach
    void setUp() throws Exception {
        project = newProject();
        String collection = createdId("/api/projects/" + project + "/collections", "{\"name\":\"Orders\"}");
        request = createdId("/api/collections/" + collection + "/requests",
                "{\"name\":\"Login\",\"definition\":{\"method\":\"POST\"}}");
        workflow = createdId("/api/projects/" + project + "/workflows", "{\"name\":\"Order flow\"}");
    }

    private static String node(String id, String config) {
        return "{\"id\":\"%s\",\"name\":\"\",\"x\":10,\"y\":-20,\"config\":%s}".formatted(id, config);
    }

    private static String edge(String source, String target) {
        return "{\"source\":\"%s\",\"target\":\"%s\"}".formatted(source, target);
    }

    private String login() {
        return node("login", "{\"type\":\"HTTP_REQUEST\",\"requestId\":\"" + request + "\"}");
    }

    private ResultActions save(String nodes, String edges) throws Exception {
        return call(PUT, "/api/workflows/" + workflow,
                "{\"name\":\"Order flow\",\"nodes\":[" + nodes + "],\"edges\":[" + edges + "]}");
    }

    @Test
    void savesAndReadsBackEveryKindOfStep() throws Exception {
        String nodes = String.join(",", login(),
                node("token", """
                        {"type":"EXTRACT_VARIABLE","from":"login",
                         "variables":[{"name":"token","source":"BODY","path":"$.data['token']"}]}"""),
                node("check", """
                        {"type":"ASSERTION","checks":[
                          {"source":"STATUS","operator":"EQUALS","expected":"200"},
                          {"source":"HEADER","path":"Content-Type","operator":"CONTAINS","expected":"json"}]}"""),
                node("if", "{\"type\":\"CONDITION\",\"left\":\"{{token}}\",\"operator\":\"EXISTS\"}"),
                node("wait", "{\"type\":\"DELAY\",\"milliseconds\":500}"),
                node("set", "{\"type\":\"TRANSFORM\",\"variables\":[{\"name\":\"auth\",\"value\":\"Bearer {{token}}\"}]}"),
                node("mock", "{\"type\":\"MOCK_REQUEST\",\"status\":201,\"body\":\"{}\",\"milliseconds\":0}"));
        String edges = String.join(",", edge("login", "token"), edge("token", "check"), edge("check", "if"),
                "{\"source\":\"if\",\"target\":\"wait\",\"branch\":\"TRUE\"}",
                "{\"source\":\"if\",\"target\":\"mock\",\"branch\":\"FALSE\"}", edge("wait", "set"));

        save(nodes, edges).andExpect(status().isOk());

        call(GET, "/api/workflows/" + workflow)
                .andExpect(jsonPath("$.nodes[*].id",
                        contains("login", "token", "check", "if", "wait", "set", "mock")))
                .andExpect(jsonPath("$.nodes[0].y").value(-20))
                .andExpect(jsonPath("$.nodes[0].config.requestId").value(request))
                .andExpect(jsonPath("$.nodes[1].config.type").value("EXTRACT_VARIABLE"))
                .andExpect(jsonPath("$.nodes[1].config.variables[0].path").value("$.data['token']"))
                .andExpect(jsonPath("$.nodes[2].config.checks[1].operator").value("CONTAINS"))
                .andExpect(jsonPath("$.nodes[6].config.status").value(201))
                .andExpect(jsonPath("$.edges", hasSize(6)))
                .andExpect(jsonPath("$.edges[4].branch").value("FALSE"))
                .andExpect(jsonPath("$.problems", hasSize(0)));

        // A shorter list must not leave old rows behind.
        save(node("wait", "{\"type\":\"DELAY\",\"milliseconds\":500}"), "").andExpect(status().isOk());
        call(GET, "/api/workflows/" + workflow)
                .andExpect(jsonPath("$.nodes[*].id", contains("wait")))
                .andExpect(jsonPath("$.edges", hasSize(0)));
    }

    @Test
    void rejectsLoopsAndWrongConnections() throws Exception {
        String three = String.join(",", login(), node("a", "{\"type\":\"DELAY\",\"milliseconds\":1}"),
                node("if", "{\"type\":\"CONDITION\",\"left\":\"x\"}"));

        save(three, edge("login", "a") + "," + edge("a", "login"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.errors.cyclic").value("The steps form a loop. Remove a connection."));
        save(three, edge("a", "a")).andExpect(jsonPath("$.errors.cyclic").exists());
        for (String wrong : new String[] {
            edge("login", "missing"),
            edge("login", "a") + "," + edge("login", "a"),
            edge("if", "a"), // needs a branch
            "{\"source\":\"login\",\"target\":\"a\",\"branch\":\"TRUE\"}"}) {
            save(three, wrong).andExpect(status().isBadRequest()).andExpect(jsonPath("$.errors.edgesValid").exists());
        }
        save(login() + "," + login(), "").andExpect(jsonPath("$.errors.nodeIdsUnique").exists());
        // Nothing of a rejected workflow is kept.
        call(GET, "/api/workflows/" + workflow).andExpect(jsonPath("$.nodes", hasSize(0)));
    }

    @Test
    void rejectsUnknownKindsOfSteps() throws Exception {
        save(node("a", "{\"type\":\"SHELL\",\"command\":\"dir\"}"), "").andExpect(status().isBadRequest());
        save("{\"id\":\"a\",\"x\":0,\"y\":0}", "").andExpect(status().isBadRequest());
        save("null", "").andExpect(status().isBadRequest());
        save(node("../a", "{\"type\":\"DELAY\",\"milliseconds\":1}"), "").andExpect(status().isBadRequest());
    }

    @Test
    void savesUnfinishedStepsAndSaysWhatIsMissing() throws Exception {
        String extract =
                "{\"type\":\"EXTRACT_VARIABLE\",\"from\":\"%s\",\"variables\":[{\"name\":\"%s\",\"path\":\"%s\"}]}";
        String nodes = String.join(",", login(),
                node("a", "{\"type\":\"HTTP_REQUEST\"}"),
                node("b", "{\"type\":\"HTTP_REQUEST\",\"requestId\":\"gone\"}"),
                node("c", extract.formatted("", "x", "$.id")),
                node("d", extract.formatted("a", "x", "$.id")),
                node("e", extract.formatted("login", "two words", "$.id")),
                node("f", extract.formatted("login", "x", "$.[")),
                node("g", extract.formatted("login", "x", "id")),
                node("h", "{\"type\":\"DELAY\",\"milliseconds\":0}"));
        String edges = String.join(",",
                edge("login", "d"), edge("login", "e"), edge("login", "f"), edge("login", "g"));

        save(nodes, edges)
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.problems[*].nodeId", contains("a", "b", "c", "d", "e", "f", "g", "h")))
                .andExpect(jsonPath("$.problems[*].message", contains(
                        startsWith("Choose a request"), startsWith("The request was deleted"),
                        startsWith("Connect it after"), startsWith("The chosen request does not run"),
                        startsWith("“two words”"), startsWith("“$.[”"), startsWith("Start the path"),
                        startsWith("Wait between"))));
    }

    @Test
    void noticesThatItsRequestWasDeleted() throws Exception {
        save(login(), "").andExpect(jsonPath("$.problems", hasSize(0)));
        call(DELETE, "/api/requests/" + request);
        call(GET, "/api/workflows/" + workflow)
                .andExpect(jsonPath("$.problems[0].message").value("The request was deleted. Choose another one."));
    }

    @Test
    void listsAndDeletes() throws Exception {
        save(login(), "");
        String path = "/api/projects/" + project + "/workflows";
        call(GET, path).andExpect(jsonPath("$[*].name", contains("Order flow")));
        call(POST, path, "{\"name\":\" \"}").andExpect(jsonPath("$.errors.name").exists());

        call(DELETE, "/api/workflows/" + workflow).andExpect(status().isNoContent());

        call(GET, "/api/workflows/" + workflow).andExpect(status().isNotFound());
        call(GET, path).andExpect(jsonPath("$", hasSize(0)));
        call(GET, "/api/projects/missing/workflows").andExpect(status().isNotFound());
    }
}
