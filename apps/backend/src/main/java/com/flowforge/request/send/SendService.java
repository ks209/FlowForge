package com.flowforge.request.send;

import com.flowforge.common.security.SecretUnreadableException;
import com.flowforge.common.variables.CircularVariableException;
import com.flowforge.common.variables.VariableInterpolator;
import com.flowforge.environment.EnvironmentService;
import java.net.http.HttpRequest;
import java.util.function.Function;
import org.springframework.stereotype.Service;

/** Not transactional: a database lock must never be held while waiting for someone else's server. */
@Service
public class SendService {

    private final EnvironmentService environments;
    private final HttpSender sender;

    SendService(EnvironmentService environments, HttpSender sender) {
        this.environments = environments;
        this.sender = sender;
    }

    public SendResult send(SendInput input) {
        Function<String, String> lookup =
                input.environmentId() == null ? name -> null : environments.variableLookup(input.environmentId());
        HttpRequest request;
        try {
            request = assemble(input, lookup);
        } catch (SendException e) {
            return SendResult.failure(null, e);
        }
        String url = request.uri().toString();
        try {
            return new SendResult(url, sender.send(request), null);
        } catch (SendException e) {
            return SendResult.failure(url, e);
        }
    }

    private static HttpRequest assemble(SendInput input, Function<String, String> lookup) {
        try {
            return new RequestAssembler(new VariableInterpolator(lookup)).assemble(input.definition());
        } catch (CircularVariableException e) {
            throw new SendException("CIRCULAR_VARIABLE", e.getMessage());
        } catch (SecretUnreadableException e) {
            throw new SendException("SECRET_UNREADABLE",
                    "A secret variable in this environment cannot be read. Enter its value again.");
        }
    }
}
