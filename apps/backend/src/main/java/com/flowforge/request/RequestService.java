package com.flowforge.request;

import com.flowforge.collection.CollectionResponse;
import com.flowforge.collection.CollectionService;
import com.flowforge.common.error.NotFoundException;
import java.time.Clock;
import java.util.List;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@Transactional
public class RequestService {

    private final ApiRequestRepository requests;
    private final CollectionService collections;
    private final RequestConfigCodec codec;
    private final Clock clock;

    RequestService(ApiRequestRepository requests, CollectionService collections, RequestConfigCodec codec,
            Clock clock) {
        this.requests = requests;
        this.collections = collections;
        this.codec = codec;
        this.clock = clock;
    }

    public List<RequestSummary> listByProject(String projectId) {
        return requests.findSummaries(collections.list(projectId).stream().map(CollectionResponse::id).toList());
    }

    public RequestResponse get(String id) {
        return toResponse(find(id));
    }

    public RequestResponse create(String collectionId, RequestInput input) {
        collections.get(collectionId);
        RequestDefinition definition = input.definition();
        return toResponse(requests.save(new ApiRequest(collectionId, input.name(), definition.method(),
                definition.url(), codec.write(definition), clock.instant())));
    }

    public RequestResponse update(String id, RequestInput input) {
        ApiRequest request = find(id);
        RequestDefinition definition = input.definition();
        request.update(input.name(), definition.method(), definition.url(), codec.write(definition),
                clock.instant());
        return toResponse(request);
    }

    public void delete(String id) {
        requests.delete(find(id));
    }

    private ApiRequest find(String id) {
        return requests.findById(id).orElseThrow(() -> new NotFoundException("Request", id));
    }

    private RequestResponse toResponse(ApiRequest request) {
        return new RequestResponse(
                request.getId(), request.getCollectionId(), request.getName(), codec.read(request));
    }
}
