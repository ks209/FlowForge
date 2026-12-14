package com.flowforge.common.lifecycle;

import com.flowforge.common.FlowForgeProperties;
import java.io.IOException;
import java.io.InputStream;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.SpringApplication;
import org.springframework.boot.context.event.ApplicationReadyEvent;
import org.springframework.context.ConfigurableApplicationContext;
import org.springframework.context.event.EventListener;
import org.springframework.stereotype.Component;

/**
 * Shuts the backend down gracefully when the stdin pipe from Electron closes. Electron closes it to
 * request shutdown, and the OS closes it if Electron dies, so no orphan process is left behind.
 */
@Component
class ParentProcessMonitor {

    private static final Logger log = LoggerFactory.getLogger(ParentProcessMonitor.class);

    private final FlowForgeProperties properties;
    private final ConfigurableApplicationContext context;

    ParentProcessMonitor(FlowForgeProperties properties, ConfigurableApplicationContext context) {
        this.properties = properties;
        this.context = context;
    }

    @EventListener(ApplicationReadyEvent.class)
    void start() {
        if (properties.desktopManaged()) {
            Thread.ofPlatform().daemon().name("parent-monitor").start(() -> {
                awaitEndOfStream(System.in);
                log.info("Desktop app closed the control pipe, shutting down");
                System.exit(SpringApplication.exit(context));
            });
        }
    }

    static void awaitEndOfStream(InputStream in) {
        byte[] buffer = new byte[256];
        try {
            while (in.read(buffer) != -1) {
                // Content is ignored: only the end of the stream is a signal.
            }
        } catch (IOException e) {
            log.debug("Control pipe broke", e);
        }
    }
}
