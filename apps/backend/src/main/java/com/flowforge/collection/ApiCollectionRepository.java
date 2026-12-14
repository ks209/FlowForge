package com.flowforge.collection;

import java.util.List;
import java.util.Optional;
import org.springframework.data.repository.Repository;

interface ApiCollectionRepository extends Repository<ApiCollection, String> {

    ApiCollection save(ApiCollection collection);

    Optional<ApiCollection> findById(String id);

    List<ApiCollection> findByProjectIdOrderByCreatedAtAscIdAsc(String projectId);

    void delete(ApiCollection collection);
}
