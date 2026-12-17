package com.reqo.common.lifecycle;

import com.reqo.common.ReqoProperties;
import org.springframework.boot.context.event.ApplicationReadyEvent;
import org.springframework.context.event.EventListener;
import org.springframework.core.env.Environment;
import org.springframework.stereotype.Component;

/** Tells the parent process which port was assigned, as one machine-readable line on stdout. */
@Component
class ReadyAnnouncer {

    static final String PREFIX = "REQO_READY port=";

    private final ReqoProperties properties;
    private final Environment environment;

    ReadyAnnouncer(ReqoProperties properties, Environment environment) {
        this.properties = properties;
        this.environment = environment;
    }

    @EventListener(ApplicationReadyEvent.class)
    void announce() {
        if (properties.desktopManaged()) {
            System.out.println(PREFIX + environment.getProperty("local.server.port"));
        }
    }
}
