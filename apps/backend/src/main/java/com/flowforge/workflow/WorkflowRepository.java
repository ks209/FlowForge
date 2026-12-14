package com.flowforge.workflow;

import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.Repository;

interface WorkflowRepository extends Repository<Workflow, String> {

    Workflow save(Workflow workflow);

    Optional<Workflow> findById(String id);

    @Query("""
            select new com.flowforge.workflow.WorkflowSummary(w.id, w.name)
            from Workflow w where w.projectId = :projectId order by w.createdAt, w.id""")
    List<WorkflowSummary> findSummaries(String projectId);

    void delete(Workflow workflow);
}
