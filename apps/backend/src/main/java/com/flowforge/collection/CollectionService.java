package com.flowforge.collection;

import com.flowforge.common.error.NotFoundException;
import com.flowforge.project.ProjectService;
import java.time.Clock;
import java.util.List;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@Transactional
public class CollectionService {

    private final ApiCollectionRepository collections;
    private final ProjectService projects;
    private final Clock clock;

    CollectionService(ApiCollectionRepository collections, ProjectService projects, Clock clock) {
        this.collections = collections;
        this.projects = projects;
        this.clock = clock;
    }

    public List<CollectionResponse> list(String projectId) {
        projects.get(projectId);
        return collections.findByProjectIdOrderByCreatedAtAscIdAsc(projectId).stream()
                .map(CollectionResponse::from).toList();
    }

    public CollectionResponse get(String id) {
        return CollectionResponse.from(find(id));
    }

    public CollectionResponse create(String projectId, CollectionInput input) {
        projects.get(projectId);
        return CollectionResponse.from(
                collections.save(new ApiCollection(projectId, input.name(), clock.instant())));
    }

    public CollectionResponse rename(String id, CollectionInput input) {
        ApiCollection collection = find(id);
        collection.rename(input.name(), clock.instant());
        return CollectionResponse.from(collection);
    }

    /** Also deletes the requests inside, through the foreign key. */
    public void delete(String id) {
        collections.delete(find(id));
    }

    private ApiCollection find(String id) {
        return collections.findById(id).orElseThrow(() -> new NotFoundException("Collection", id));
    }
}
