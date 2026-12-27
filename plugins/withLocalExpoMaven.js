const { withProjectBuildGradle } = require('expo/config-plugins');

// Expo's prebuilt Android modules ship inside their npm packages (`local-maven-repo`) and are not
// on Maven Central. Gradle still asks Central, and when Central rate-limits the build (HTTP 429)
// instead of answering 404, Gradle gives up before reaching the local copy. Keeping these groups
// away from every Maven Central repository (ours and the ones plugins add) makes them resolve
// from node_modules only.
const MARKER = '// withLocalExpoMaven';
const FILTER = `
${MARKER}
allprojects {
  repositories.configureEach { repo ->
    if (repo instanceof org.gradle.api.artifacts.repositories.MavenArtifactRepository &&
        repo.url.toString().startsWith("https://repo.maven.apache.org")) {
      repo.content {
        excludeGroupByRegex "expo\\\\.modules\\\\..*"
        excludeGroup "host.exp.exponent"
      }
    }
  }
}
`;

function filterMavenCentral(buildGradle) {
  return buildGradle.includes(MARKER) ? buildGradle : buildGradle + FILTER;
}

module.exports = function withLocalExpoMaven(config) {
  return withProjectBuildGradle(config, (mod) => {
    mod.modResults.contents = filterMavenCentral(mod.modResults.contents);
    return mod;
  });
};

module.exports.filterMavenCentral = filterMavenCentral;
