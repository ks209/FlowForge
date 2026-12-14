package com.flowforge.collection;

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
class CollectionController {

    private final CollectionService service;

    CollectionController(CollectionService service) {
        this.service = service;
    }

    @GetMapping("/api/projects/{projectId}/collections")
    List<CollectionResponse> list(@PathVariable String projectId) {
        return service.list(projectId);
    }

    @PostMapping("/api/projects/{projectId}/collections")
    @ResponseStatus(HttpStatus.CREATED)
    CollectionResponse create(@PathVariable String projectId, @Valid @RequestBody CollectionInput input) {
        return service.create(projectId, input);
    }

    @PutMapping("/api/collections/{id}")
    CollectionResponse rename(@PathVariable String id, @Valid @RequestBody CollectionInput input) {
        return service.rename(id, input);
    }

    @DeleteMapping("/api/collections/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    void delete(@PathVariable String id) {
        service.delete(id);
    }
}
