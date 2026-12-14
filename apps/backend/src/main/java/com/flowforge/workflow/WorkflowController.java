package com.flowforge.workflow;

import jakarta.validation.Valid;
import java.util.List;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

@RestController
class WorkflowController {

    private final WorkflowService service;

    WorkflowController(WorkflowService service) {
        this.service = service;
    }

    @GetMapping("/api/projects/{projectId}/workflows")
    List<WorkflowSummary> list(@PathVariable String projectId) {
        return service.list(projectId);
    }

    @PostMapping("/api/projects/{projectId}/workflows")
    @ResponseStatus(HttpStatus.CREATED)
    WorkflowResponse create(@PathVariable String projectId, @Valid @RequestBody WorkflowInput input) {
        return service.create(projectId, input);
    }

    @GetMapping("/api/workflows/{id}")
    WorkflowResponse get(@PathVariable String id) {
        return service.get(id);
    }

    @PutMapping("/api/workflows/{id}")
    WorkflowResponse update(@PathVariable String id, @Valid @RequestBody WorkflowInput input) {
        return service.update(id, input);
    }

    @DeleteMapping("/api/workflows/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    void delete(@PathVariable String id) {
        service.delete(id);
    }
}
