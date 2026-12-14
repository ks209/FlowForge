package com.flowforge.environment;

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
class EnvironmentController {

    private final EnvironmentService service;

    EnvironmentController(EnvironmentService service) {
        this.service = service;
    }

    @GetMapping("/api/projects/{projectId}/environments")
    List<EnvironmentResponse> list(@PathVariable String projectId) {
        return service.list(projectId);
    }

    @PostMapping("/api/projects/{projectId}/environments")
    @ResponseStatus(HttpStatus.CREATED)
    EnvironmentResponse create(@PathVariable String projectId, @Valid @RequestBody EnvironmentInput input) {
        return service.create(projectId, input);
    }

    @PutMapping("/api/environments/{id}")
    EnvironmentResponse update(@PathVariable String id, @Valid @RequestBody EnvironmentInput input) {
        return service.update(id, input);
    }

    @DeleteMapping("/api/environments/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    void delete(@PathVariable String id) {
        service.delete(id);
    }
}
