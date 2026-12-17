# Reqo Inspector

Shows the HTTP and HTTPS calls of your own Android app in Reqo. It is an OkHttp interceptor, so it also covers
Retrofit, and it sees plain data even when the app pins certificates. Android 5 and newer, OkHttp 4 and 5.

| Folder | What it is |
|---|---|
| `okhttp` | The library. One dependency for every build type: it captures only in debug builds |
| `sample` | A small app for this computer, to try the inspector without a phone |

## Use it in an app

The library is served by [JitPack](https://jitpack.io/#ks209/Reqo), built from this repository's tags.

1. In the app's `settings.gradle.kts`, add JitPack to the repositories:

   ```kotlin
   dependencyResolutionManagement {
       repositories {
           google()
           mavenCentral()
           maven("https://jitpack.io")
       }
   }
   ```

2. In the app module's `build.gradle.kts`, add the one dependency. No separate release version is needed:

   ```kotlin
   dependencies {
       implementation("com.github.ks209:Reqo:v0.2.1")
   }
   ```

3. In Reqo, open **Inspector** and press **Start capture**. It shows the interceptor line to copy, with your pairing
   code:

   ```kotlin
   OkHttpClient.Builder()
       .addInterceptor(Reqo.interceptor("My app", BuildConfig.REQO_CODE, BuildConfig.DEBUG))
       .build()
   ```

When the last argument is false, as in release builds, the interceptor passes every call on untouched and opens no
connection. Android Gradle Plugin 8 generates `BuildConfig` only with `buildFeatures { buildConfig = true }`. Without
it, leave the argument out: the library then captures only when the app is debuggable, which it checks once the app has
started, so build the client in `Application.onCreate` or later.

To try a change to the library before it is released, run `npm run build:inspector` in the Reqo folder, add
`mavenLocal()` to the repositories, and use `implementation("com.reqo:inspector-okhttp:0.2.1")` instead.

Add the interceptor after any others, so that it sees what they add. The code works like a password: read it from
`local.properties` rather than committing it. It stays valid until you make a new one in Reqo.

## Give it to testers

Build the **debug** APK once, and give testers that APK and the code. A release APK captures nothing. Each tester:

1. Opens **Inspector** in Reqo, ticks **Wi-Fi** and presses **Start capture**.
2. Pastes the code under **App code**, once.
3. Opens the app on a phone in the same network, and presses **Connect** beside it or types the phone's IP address.

A phone sends its calls to one computer at a time. It moves to another one when a tester there presses **Connect**. Anyone
with the code can do that, so make a new code, and a new APK, when someone should no longer have access.

## Try it without a phone

Start capture, copy the interceptor line, and pass the code in it to the sample app:

```
npm run inspector:sample -- "reqo:1:…"
```

## Wi-Fi

- Some guest and office networks keep devices apart. Use USB there. If only broadcasts are blocked, the phone is not listed,
  but its IP address works.
- The phone connects to port 47321 of the computer.
- Windows must treat the network as private, and allow Java through its firewall.
- An app that targets Android 17 (API 37) or newer needs the local network permission. Declare it in the debug manifest and
  ask for it at runtime. Apps that target an older version must not ask for it:

```xml
<uses-permission android:name="android.permission.ACCESS_LOCAL_NETWORK" />
```

## How it behaves

- Bodies are copied while the app sends and reads them, never ahead of it. Streaming and large downloads work as before.
- A call appears once the app has read or closed its response.
- Only the first 256 KB of a body are shown. Binary and compressed bodies are not shown.
- Without Reqo the app works as usual. The library keeps the latest calls, up to 4 million characters, and tries to
  connect again, at most every 10 seconds.
- It uses only classes that Android 5 has. The build checks that.

Not captured: traffic that does not use OkHttp, such as WebView, and the messages of WebSockets.

## Release a new version

1. Change the version in the three `pom.xml` files and in `VERSION` in
   `apps/desktop/renderer/src/features/inspector/ConnectPanel.jsx`.
2. Commit, then tag and push: `git tag v0.3.0 && git push origin v0.3.0`.
3. Open `https://jitpack.io/#ks209/Reqo` and press **Get it** beside the tag. JitPack builds it with
   `jitpack.yml`, and the build log is linked there. The first app that asks for the tag also starts the build.
