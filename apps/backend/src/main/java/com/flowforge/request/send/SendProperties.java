package com.flowforge.request.send;

import java.time.Duration;
import org.springframework.boot.context.properties.ConfigurationProperties;
import org.springframework.boot.context.properties.bind.DefaultValue;

/** @param timeout the limit for a whole exchange. Keep SEND_TIMEOUT_MS in the desktop app's ipc.js above it. */
@ConfigurationProperties("flowforge.send")
record SendProperties(@DefaultValue("30s") Duration timeout) {}
