package com.flowforge.workflow;

import java.util.List;

/** @param problems what still has to be filled in or corrected before the workflow can run */
public record WorkflowResponse(
        String id, String projectId, String name, List<NodeDto> nodes, List<EdgeDto> edges, List<Problem> problems) {

    public record Problem(String nodeId, String message) {}
}
