package com.reqo.history;

import com.reqo.request.RequestDefinition;
import com.reqo.request.send.SendResult;
import java.time.Instant;

/**
 * A sent request in full.
 *
 * @param definition the request as it was sent, variables not replaced
 * @param result     what came back, as when it was sent; a long body is cut short
 */
public record HistoryResponse(String id, String projectId, String requestId, String environmentId, String name,
        RequestDefinition definition, SendResult result, Instant sentAt) {}
