package com.flowforge.request;

import com.flowforge.request.send.SendInput;
import com.flowforge.request.send.SendResult;
import com.flowforge.request.send.SendService;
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
class RequestController {

    private final RequestService requests;
    private final SendService sender;

    RequestController(RequestService requests, SendService sender) {
        this.requests = requests;
        this.sender = sender;
    }

    @GetMapping("/api/projects/{projectId}/requests")
    List<RequestSummary> list(@PathVariable String projectId) {
        return requests.listByProject(projectId);
    }

    @PostMapping("/api/collections/{collectionId}/requests")
    @ResponseStatus(HttpStatus.CREATED)
    RequestResponse create(@PathVariable String collectionId, @Valid @RequestBody RequestInput input) {
        return requests.create(collectionId, input);
    }

    @GetMapping("/api/requests/{id}")
    RequestResponse get(@PathVariable String id) {
        return requests.get(id);
    }

    @PutMapping("/api/requests/{id}")
    RequestResponse update(@PathVariable String id, @Valid @RequestBody RequestInput input) {
        return requests.update(id, input);
    }

    @DeleteMapping("/api/requests/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    void delete(@PathVariable String id) {
        requests.delete(id);
    }

    /** Sends a request as edited, saved or not. A failed send is a normal result, not an HTTP error. */
    @PostMapping("/api/requests/send")
    SendResult send(@Valid @RequestBody SendInput input) {
        return sender.send(input);
    }
}
