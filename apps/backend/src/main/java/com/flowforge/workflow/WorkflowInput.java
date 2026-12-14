package com.flowforge.workflow;

import com.flowforge.workflow.NodeConfig.Condition;
import jakarta.validation.Valid;
import jakarta.validation.constraints.AssertFalse;
import jakarta.validation.constraints.AssertTrue;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import java.util.HashMap;
import java.util.HashSet;
import java.util.List;
import java.util.Map;

/** A whole workflow. Its settings may be unfinished, but its graph must always be one that could run. */
public record WorkflowInput(
        @NotBlank(message = "Enter a workflow name.")
        @Size(max = 120, message = "Use 120 characters or fewer.")
        String name,
        @Size(max = 500, message = "Use 500 steps or fewer.")
        List<@Valid NodeDto> nodes,
        @Size(max = 2000, message = "Use 2000 connections or fewer.")
        List<@Valid EdgeDto> edges) {

    public WorkflowInput {
        name = name == null ? null : name.strip();
        nodes = nodes == null ? List.of() : List.copyOf(nodes);
        edges = edges == null ? List.of() : List.copyOf(edges);
    }

    @AssertTrue(message = "Two steps have the same id.")
    boolean isNodeIdsUnique() {
        return nodes.stream().map(NodeDto::id).distinct().count() == nodes.size();
    }

    @AssertTrue(message = "A connection is repeated, or does not fit the steps it connects.")
    boolean isEdgesValid() {
        Map<String, Boolean> isCondition = new HashMap<>();
        nodes.forEach(node -> isCondition.put(node.id(), node.config() instanceof Condition));
        return new HashSet<>(edges).size() == edges.size() && edges.stream().allMatch(edge ->
                isCondition.containsKey(edge.target())
                        && isCondition.containsKey(edge.source())
                        && isCondition.get(edge.source()) == (edge.branch() != null));
    }

    @AssertFalse(message = "The steps form a loop. Remove a connection.")
    boolean isCyclic() {
        return new WorkflowGraph(nodes, edges).hasCycle();
    }
}
