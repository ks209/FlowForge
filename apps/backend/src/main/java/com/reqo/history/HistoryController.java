package com.reqo.history;

import java.util.List;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

@RestController
class HistoryController {

    private final HistoryService service;

    HistoryController(HistoryService service) {
        this.service = service;
    }

    /** The newest first. */
    @GetMapping("/api/history")
    List<HistorySummary> list() {
        return service.list();
    }

    @GetMapping("/api/history/{id}")
    HistoryResponse get(@PathVariable String id) {
        return service.get(id);
    }

    @DeleteMapping("/api/history/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    void delete(@PathVariable String id) {
        service.delete(id);
    }

    @DeleteMapping("/api/history")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    void clear() {
        service.clear();
    }
}
