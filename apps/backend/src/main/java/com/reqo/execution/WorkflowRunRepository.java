package com.reqo.execution;

import java.time.Instant;
import java.util.List;
import java.util.Optional;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.Repository;

interface WorkflowRunRepository extends Repository<WorkflowRun, String> {

    WorkflowRun save(WorkflowRun run);

    Optional<WorkflowRun> findById(String id);

    @Query("""
            select new com.reqo.execution.RunSummary(r.id, r.workflowId, r.workflowName, r.environmentId, r.status,
                r.message, r.stepsTotal, r.stepsPassed, r.stepsFailed, r.createdAt, r.finishedAt)
            from WorkflowRun r where r.projectId = :projectId order by r.createdAt desc, r.id desc""")
    List<RunSummary> findSummaries(String projectId);

    /** The start times, newest first: the one at a page's start is the oldest of those before it. */
    @Query("select r.createdAt from WorkflowRun r order by r.createdAt desc, r.id desc")
    List<Instant> findTimes(Pageable page);

    @Modifying
    @Query("delete from WorkflowRun r where r.createdAt < :time and r.status <> com.reqo.execution.RunStatus.RUNNING")
    void deleteStartedBefore(Instant time);

    @Modifying
    @Query("""
            delete from WorkflowRun r
            where r.projectId = :projectId and r.status <> com.reqo.execution.RunStatus.RUNNING""")
    void deleteFinished(String projectId);

    @Modifying
    @Query("""
            update WorkflowRun r set r.status = com.reqo.execution.RunStatus.INTERRUPTED,
                r.message = :message, r.finishedAt = :now
            where r.status = com.reqo.execution.RunStatus.RUNNING""")
    int interruptRunning(String message, Instant now);

    void delete(WorkflowRun run);
}
