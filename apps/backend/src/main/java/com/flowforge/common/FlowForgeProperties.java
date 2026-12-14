package com.flowforge.common;

import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import java.nio.file.Path;
import org.springframework.boot.context.properties.ConfigurationProperties;
import org.springframework.validation.annotation.Validated;

/**
 * @param dataDir        directory holding the database and logs
 * @param authToken      per-launch secret every request must present
 * @param encryptionKey  Base64 of the 256-bit key that protects stored credentials
 * @param desktopManaged true when Electron owns this process through its stdin pipe
 */
@Validated
@ConfigurationProperties("flowforge")
public record FlowForgeProperties(
        @NotNull Path dataDir,
        @NotNull @Size(min = 32) String authToken,
        @NotNull String encryptionKey,
        boolean desktopManaged) {

    /** Keeps the token and key out of logs and error messages. */
    @Override
    public String toString() {
        return "FlowForgeProperties[dataDir=" + dataDir + ", desktopManaged=" + desktopManaged + "]";
    }
}
