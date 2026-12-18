package com.reqo.history;

import java.time.Instant;
import java.util.List;
import java.util.Optional;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.Repository;

interface HistoryRepository extends Repository<HistoryEntry, String> {

    HistoryEntry save(HistoryEntry entry);

    Optional<HistoryEntry> findById(String id);

    @Query("""
            select new com.reqo.history.HistorySummary(h.id, h.projectId, h.requestId, h.name, h.method, h.url, h.status,
                h.errorCode, h.errorMessage, h.durationMs, h.sizeBytes, h.createdAt)
            from HistoryEntry h order by h.createdAt desc, h.id desc""")
    List<HistorySummary> findSummaries();

    /** The send times, newest first: the one at a page's start is the oldest of those before it. */
    @Query("select h.createdAt from HistoryEntry h order by h.createdAt desc, h.id desc")
    List<Instant> findTimes(Pageable page);

    @Modifying
    @Query("delete from HistoryEntry h where h.createdAt < :time")
    void deleteSentBefore(Instant time);

    @Modifying
    @Query("delete from HistoryEntry h")
    void deleteAll();

    void delete(HistoryEntry entry);
}
