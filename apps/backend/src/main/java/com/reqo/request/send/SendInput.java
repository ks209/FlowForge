package com.reqo.request.send;

import com.reqo.request.RequestDefinition;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotNull;

/** @param environmentId the environment supplying variables, or null for none */
public record SendInput(String environmentId, @NotNull @Valid RequestDefinition definition) {}
