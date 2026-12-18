package com.reqo.request.send;

import com.reqo.request.RequestDefinition;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

/**
 * @param environmentId the environment supplying variables, or null for none
 * @param projectId     the project shown while sending, kept with the request in the history, or null
 * @param requestId     the saved request that was sent, or null when it is not saved
 * @param name          the name of the request, or empty
 */
public record SendInput(
        String environmentId,
        @NotNull @Valid RequestDefinition definition,
        String projectId,
        String requestId,
        @Size(max = 120, message = "Use 120 characters or fewer.") String name) {

    public SendInput {
        name = name == null ? "" : name.strip();
    }

    public SendInput(String environmentId, RequestDefinition definition) {
        this(environmentId, definition, null, null, "");
    }
}
