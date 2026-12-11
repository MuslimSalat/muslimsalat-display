import java.util.Properties

plugins {
    id("com.android.application")
}

// The upload key stays outside the repository. If ../../keystore.properties or ~/.muslimsalat/display-keystore.properties
// exists (storeFile as a full path, storePassword, keyAlias, keyPassword), release builds are signed with it.
val keyProps = Properties().apply {
    listOf(rootProject.file("../keystore.properties"), File(System.getProperty("user.home"), ".muslimsalat/display-keystore.properties"))
        .firstOrNull { it.exists() }?.inputStream()?.use { load(it) }
}

android {
    namespace = "com.muslimsalat.display"
    compileSdk = 36

    defaultConfig {
        applicationId = "com.muslimsalat.display"
        minSdk = 22          // Fire TV (Fire OS 5 and later) and Android TV 5.1+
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
