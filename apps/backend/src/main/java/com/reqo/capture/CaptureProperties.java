package com.reqo.capture;

import org.springframework.boot.context.properties.ConfigurationProperties;
import org.springframework.boot.context.properties.bind.DefaultValue;

/** @param port fixed, unlike the API's port, because it is part of the pairing code that apps contain */
@ConfigurationProperties("reqo.capture")
record CaptureProperties(@DefaultValue("47321") int port) {}
