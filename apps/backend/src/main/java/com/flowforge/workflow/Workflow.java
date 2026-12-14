package com.flowforge.workflow;

import com.flowforge.storage.BaseEntity;
import jakarta.persistence.CollectionTable;
import jakarta.persistence.Column;
import jakarta.persistence.ElementCollection;
import jakarta.persistence.Entity;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.OrderColumn;
import jakarta.persistence.Table;
import java.time.Instant;
import java.util.ArrayList;
import java.util.List;

@Entity
@Table(name = "workflows")
class Workflow extends BaseEntity {

    @Column(name = "project_id", nullable = false, updatable = false, length = 36)
    private String projectId;

    @Column(nullable = false, length = 120)
    private String name;

    @ElementCollection
    @CollectionTable(name = "workflow_nodes", joinColumns = @JoinColumn(name = "workflow_id"))
    @OrderColumn(name = "position")
    private List<WorkflowNode> nodes = new ArrayList<>();

    @ElementCollection
    @CollectionTable(name = "workflow_edges", joinColumns = @JoinColumn(name = "workflow_id"))
    @OrderColumn(name = "position")
    private List<WorkflowEdge> edges = new ArrayList<>();

    protected Workflow() {}

    Workflow(String projectId, String name, List<WorkflowNode> nodes, List<WorkflowEdge> edges, Instant now) {
        super(now);
        this.projectId = projectId;
        set(name, nodes, edges);
    }

    void update(String name, List<WorkflowNode> nodes, List<WorkflowEdge> edges, Instant now) {
        set(name, nodes, edges);
        touch(now);
    }

    private void set(String name, List<WorkflowNode> nodes, List<WorkflowEdge> edges) {
        this.name = name;
        this.nodes.clear();
        this.nodes.addAll(nodes);
        this.edges.clear();
        this.edges.addAll(edges);
    }

    String getProjectId() {
        return projectId;
    }

    String getName() {
        return name;
    }

    List<WorkflowNode> getNodes() {
        return nodes;
    }

    List<WorkflowEdge> getEdges() {
        return edges;
    }
}
