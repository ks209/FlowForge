package com.flowforge.environment;

import java.util.List;

public record EnvironmentResponse(String id, String projectId, String name, List<VariableDto> variables) {}
