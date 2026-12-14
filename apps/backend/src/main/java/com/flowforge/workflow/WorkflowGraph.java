package com.flowforge.workflow;

import java.util.ArrayDeque;
import java.util.Deque;
import java.util.HashMap;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;

/** The order in which the steps of a workflow depend on each other. */
public class WorkflowGraph {

    private final Map<String, Set<String>> before = new HashMap<>();
    private final Map<String, Set<String>> after = new HashMap<>();

    /** Edges between steps that do not exist are ignored. */
    public WorkflowGraph(List<NodeDto> nodes, List<EdgeDto> edges) {
        for (NodeDto node : nodes) {
            before.put(node.id(), new HashSet<>());
            after.put(node.id(), new HashSet<>());
        }
        for (EdgeDto edge : edges) {
            if (before.containsKey(edge.source()) && before.containsKey(edge.target())) {
                after.get(edge.source()).add(edge.target());
                before.get(edge.target()).add(edge.source());
            }
        }
    }

    /** Takes away steps that wait for nothing until none are left. In a loop, every step waits for another. */
    public boolean hasCycle() {
        Map<String, Integer> waitingFor = new HashMap<>();
        before.forEach((id, sources) -> waitingFor.put(id, sources.size()));
        Deque<String> ready = new ArrayDeque<>();
        waitingFor.forEach((id, count) -> {
            if (count == 0) {
                ready.add(id);
            }
        });
        int done = 0;
        while (!ready.isEmpty()) {
            done++;
            for (String next : after.get(ready.remove())) {
                if (waitingFor.merge(next, -1, Integer::sum) == 0) {
                    ready.add(next);
                }
            }
        }
        return done < before.size();
    }

    /** Every step that always or sometimes runs before the given one. */
    public Set<String> upstream(String id) {
        Set<String> found = new HashSet<>();
        Deque<String> open = new ArrayDeque<>(before.get(id));
        while (!open.isEmpty()) {
            String next = open.remove();
            if (found.add(next)) {
                open.addAll(before.get(next));
            }
        }
        return found;
    }
}
