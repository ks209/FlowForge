package com.reqo.request.send;

import com.reqo.common.security.SecretUnreadableException;
import com.reqo.common.variables.CircularVariableException;
import com.reqo.common.variables.VariableInterpolator;
import com.reqo.environment.EnvironmentService;
import com.reqo.request.RequestDefinition;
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
        return send(input.definition(), lookup(input.environmentId()));
    }

    /** The variables of an environment, or none when the id is null. */
    public Function<String, String> lookup(String environmentId) {
        return environmentId == null ? name -> null : environments.variableLookup(environmentId);
    }

    /** Sends a request with the given variables, as a workflow does with its own. */
    public SendResult send(RequestDefinition definition, Function<String, String> lookup) {
        HttpRequest request;
        try {
            request = assemble(definition, lookup);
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

    private static HttpRequest assemble(RequestDefinition definition, Function<String, String> lookup) {
        try {
            return new RequestAssembler(new VariableInterpolator(lookup)).assemble(definition);
        } catch (CircularVariableException e) {
            throw new SendException("CIRCULAR_VARIABLE", e.getMessage());
        } catch (SecretUnreadableException e) {
            throw new SendException("SECRET_UNREADABLE",
                    "A secret variable in this environment cannot be read. Enter its value again.");
        }
    }
}
