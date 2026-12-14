package com.flowforge.request;

import java.util.Collection;
import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.Repository;

interface ApiRequestRepository extends Repository<ApiRequest, String> {

    ApiRequest save(ApiRequest request);

    Optional<ApiRequest> findById(String id);

    @Query("""
            select new com.flowforge.request.RequestSummary(r.id, r.collectionId, r.name, r.method)
            from ApiRequest r where r.collectionId in :collectionIds order by r.createdAt, r.id""")
    List<RequestSummary> findSummaries(Collection<String> collectionIds);

    void delete(ApiRequest request);
}
