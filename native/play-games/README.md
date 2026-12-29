# Optional Android Play Games integration

For an Android Capacitor 8 host, build this repository with npm and sync dist into a fresh Android project. The browser version does not start Play Games. The settings button appears when the native plugin is present. Scores count distinct completed road segments. Restoring a campaign uses the game’s existing parser and preserves the local rewarded-ad allowance.

1. Set up your own Android app, signing certificate and Play Games configuration. Enable Saved Games, one leaderboard and three standard achievements. This module uses play-services-games-v2 22.1.0, Google Maven and a minimum API level of 24.
2. Copy config.example.json outside this checkout. Fill in the application ID, numeric Play Games project number (as a string), leaderboard ID and three achievement IDs in order of increasing score. The thresholds are 1, 3, 9. Never place keys or account tokens in this file.
3. From this directory, run `python install.py <Android-application-module> <config.json>`. The module directory must contain build.gradle and src/main/AndroidManifest.xml. Run this after Capacitor sync because the web assets and plugin registry are generated.
4. Build and sign with your own identity. Test sign-in, cancellation, offline play, account changes and restore on a second device. Player progress stays local until the player confirms a cloud backup.

The source is covered by the repository license. Google SDK binaries and developer credentials are not distributed here.
