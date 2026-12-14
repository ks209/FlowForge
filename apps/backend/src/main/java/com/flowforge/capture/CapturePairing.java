package com.flowforge.capture;

import com.flowforge.storage.BaseEntity;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Table;
import java.time.Instant;

@Entity
@Table(name = "capture_pairing")
class CapturePairing extends BaseEntity {

    @Column(nullable = false)
    private String token;

    @Column(nullable = false)
    private String keystore;

    protected CapturePairing() {}

    CapturePairing(String token, String keystore, Instant now) {
        super(now);
        this.token = token;
        this.keystore = keystore;
    }

    String getToken() {
        return token;
    }

    String getKeystore() {
        return keystore;
    }
}
