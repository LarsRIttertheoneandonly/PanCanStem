import org.jetbrains.kotlin.gradle.dsl.JvmTarget

plugins {
    id("com.android.application")
    id("org.jetbrains.kotlin.android")
}

// Optional fixed key, so that every build can be installed over the previous one.
// When the file is missing, Gradle falls back to this computer's own debug key.
val sideloadKey = file("folddraw.keystore")

android {
    namespace = "com.folddraw.ai"
    compileSdk = 36

    defaultConfig {
        applicationId = "com.folddraw.ai"
        minSdk = 26
        targetSdk = 36
        versionCode = 2
        versionName = "2.0"
    }

    if (sideloadKey.exists()) {
        signingConfigs.getByName("debug") {
            storeFile = sideloadKey
            storePassword = "android"
            keyAlias = "folddraw"
            keyPassword = "android"
        }
    }

    compileOptions {
        sourceCompatibility = JavaVersion.VERSION_17
        targetCompatibility = JavaVersion.VERSION_17
    }
}

kotlin {
    compilerOptions { jvmTarget.set(JvmTarget.JVM_17) }
}

dependencies {
    implementation("androidx.activity:activity-ktx:1.12.4")
    implementation("androidx.core:core-ktx:1.17.0")
    implementation("androidx.webkit:webkit:1.14.0")
}
