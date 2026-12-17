#!/usr/bin/env bash
# Run by JitPack (see jitpack.yml). GROUP, ARTIFACT and VERSION are set by JitPack, such as com.github.ks209,
# Reqo and v0.2.0. The library has no dependencies of its own (the app brings OkHttp), so a plain POM is enough.
set -euo pipefail
cd "$(dirname "$0")"
mvn -B -ntp -pl okhttp -am package -DskipTests
jar=$(ls okhttp/target/inspector-okhttp-*.jar | grep -v sources)
sources=$(ls okhttp/target/inspector-okhttp-*-sources.jar)
mvn -B -ntp install:install-file -Dfile="$jar" -Dsources="$sources" -Dpackaging=jar -DgeneratePom=true \
  -DgroupId="$GROUP" -DartifactId="$ARTIFACT" -Dversion="$VERSION"
