package com.flowforge.workflow;

import com.flowforge.common.error.NotFoundException;
import com.flowforge.project.ProjectService;
import com.flowforge.request.RequestService;
import com.flowforge.request.RequestSummary;
import java.time.Clock;
import java.util.List;
import java.util.Set;
import java.util.stream.Collectors;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import tools.jackson.databind.json.JsonMapper;

@Service
@Transactional
public class WorkflowService {

    private final WorkflowRepository workflows;
    private final ProjectService projects;
    private final RequestService requests;
    private final JsonMapper json;
    private final Clock clock;

    WorkflowService(WorkflowRepository workflows, ProjectService projects, RequestService requests, JsonMapper json,
            Clock clock) {
        this.workflows = workflows;
        this.projects = projects;
        this.requests = requests;
        this.json = json;
        this.clock = clock;
    }

    public List<WorkflowSummary> list(String projectId) {
        projects.get(projectId);
        return workflows.findSummaries(projectId);
    }

    public WorkflowResponse get(String id) {
        return toResponse(find(id));
    }

    public WorkflowResponse create(String projectId, WorkflowInput input) {
        projects.get(projectId);
        return toResponse(workflows.save(new Workflow(projectId, input.name(), toStoredNodes(input.nodes()),
                toStoredEdges(input.edges()), clock.instant())));
    }

    public WorkflowResponse update(String id, WorkflowInput input) {
        Workflow workflow = find(id);
        workflow.update(input.name(), toStoredNodes(input.nodes()), toStoredEdges(input.edges()), clock.instant());
        return toResponse(workflow);
    }

    public void delete(String id) {
        workflows.delete(find(id));
    }

    private Workflow find(String id) {
        return workflows.findById(id).orElseThrow(() -> new NotFoundException("Workflow", id));
    }

    private List<WorkflowNode> toStoredNodes(List<NodeDto> nodes) {
        return nodes.stream().map(node -> {
            // As the interface, because that is what says to write the type.
            String config = json.writerFor(NodeConfig.class).writeValueAsString(node.config());
            String type = json.readTree(config).get("type").asString();
            return new WorkflowNode(node.id(), type, node.name(), node.x(), node.y(), config);
        }).toList();
    }

    private static List<WorkflowEdge> toStoredEdges(List<EdgeDto> edges) {
        return edges.stream().map(edge -> new WorkflowEdge(edge.source(), edge.target(), edge.branch())).toList();
    }

    private WorkflowResponse toResponse(Workflow workflow) {
        List<NodeDto> nodes = workflow.getNodes().stream()
                .map(node -> new NodeDto(node.nodeId(), node.name(), node.x(), node.y(),
                        json.readValue(node.config(), NodeConfig.class)))
                .toList();
        List<EdgeDto> edges = workflow.getEdges().stream()
                .map(edge -> new EdgeDto(edge.sourceId(), edge.targetId(), edge.branch())).toList();
        Set<String> requestIds = requests.listByProject(workflow.getProjectId()).stream()
                .map(RequestSummary::id).collect(Collectors.toSet());
        return new WorkflowResponse(workflow.getId(), workflow.getProjectId(), workflow.getName(), nodes, edges,
                new WorkflowChecker(nodes, edges, requestIds).problems());
    }
}
