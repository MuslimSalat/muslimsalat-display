import java.util.Properties

plugins {
    id("com.android.application")
}

// The upload key stays outside the repository: the same upload key as the MuslimSalat and Global Quran apps
// (Play App Signing allows one upload key for several apps). The first of these files that exists describes it
// (storeFile as a full path, storePassword, keyAlias, keyPassword); without any, release builds are unsigned.
val keyProps = Properties().apply {
    listOf(".muslimsalat-signing", ".globalquran-signing")
        .map { File(System.getProperty("user.home"), "$it/keystore.properties") }
        .firstOrNull { it.exists() }?.inputStream()?.use { load(it) }
}

android {
    namespace = "com.muslimsalat.display"
    compileSdk = 36

    defaultConfig {
        applicationId = "com.muslimsalat.display"
        minSdk = 24          // Android TV 7+ and Fire TV (Fire OS 6+); Play automatic protection needs 24
        targetSdk = 36
        versionCode = 1
        versionName = "1.0.0"
    }

    signingConfigs {
        if (keyProps.getProperty("storeFile") != null) {
            create("upload") {
                storeFile = file(keyProps.getProperty("storeFile"))
                storePassword = keyProps.getProperty("storePassword")
                keyAlias = keyProps.getProperty("keyAlias")
                keyPassword = keyProps.getProperty("keyPassword")
            }
        }
    }

    buildTypes {
        release {
            isMinifyEnabled = false
            signingConfigs.findByName("upload")?.let { signingConfig = it }
        }
    }

    // The web app itself (../web) is packed into the APK, so the screen starts with no internet at all.
    sourceSets {
        getByName("main").assets.srcDir(rootProject.file("../web"))
    }
    androidResources {
        ignoreAssetsPattern = "!.*:!*.txt:!sw.js:!package.json"
    }

    buildFeatures {
        buildConfig = true
    }

    compileOptions {
        sourceCompatibility = JavaVersion.VERSION_17
        targetCompatibility = JavaVersion.VERSION_17
    }
}

dependencies {
    implementation("androidx.webkit:webkit:1.14.0")
}
