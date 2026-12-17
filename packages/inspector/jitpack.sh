#!/usr/bin/env bash
# Run by JitPack (see jitpack.yml). GROUP, ARTIFACT and VERSION are set by JitPack, such as com.github.ks209,
# Reqo and v0.2.1. The library has no dependencies of its own (the app brings OkHttp), so a plain POM is enough.
# It uses the backend's Maven wrapper, because JitPack's own Maven is older than the build needs.
set -euo pipefail
inspector=$(cd "$(dirname "$0")" && pwd)
cd "$inspector/../../apps/backend"
pom="$inspector/pom.xml"
target="$inspector/okhttp/target"
version=$(sed -n "s|^  <version>\(.*\)</version>|\1|p" "$pom" | head -1)
./mvnw -B -ntp -f "$pom" -pl okhttp -am clean package -DskipTests
# An Android library, so that apps get the pairing screen in their manifest.
aar="$target/inspector-okhttp-$version.aar"
sources="$target/inspector-okhttp-$version-sources.jar"
./mvnw -B -ntp -f "$pom" -N install:install-file -Dfile="$aar" -Dsources="$sources" -Dpackaging=aar -DgeneratePom=true \
  -DgroupId="$GROUP" -DartifactId="$ARTIFACT" -Dversion="$VERSION"
